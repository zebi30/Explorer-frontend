import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { StakeholdersService } from '../../stakeholders.service';
import { UserDto } from '../../user-model';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model';

@Component({
  selector: 'xp-authors-recent-tours',
  templateUrl: './authors-recent-tours.component.html',
  styleUrls: ['./authors-recent-tours.component.css']
})
export class AuthorsRecentToursComponent implements OnInit {
  @Input() userId!: number | null;
  @Output() tourClicked = new EventEmitter<number>();

  loading = false;
  tours: Array<{ id?: number; name: string; distance?: number; duration?: number; difficulty?: string; description?: string; image_url?: string }> = [];
  username: string | null = null;

  constructor(private stakeholders: StakeholdersService) {}

  ngOnInit(): void {
    if (!this.userId) return;
    this.loading = true;
    this.stakeholders.getUser(this.userId).subscribe({
      next: (u: UserDto) => {
        this.username = u.username;
        this.loadToursForAuthorByApi(this.userId!);
      },
      error: () => {
        this.loading = false;
      }
    });
  }
  private loadToursForAuthorByApi(userId: number): void {
    this.stakeholders.getAuthorsRecentTours(userId).subscribe({
      next: (apiTours: Tour[]) => {
        this.tours = (apiTours || []).slice(0, 6).map(t => {
          const rawImg = (t as any).image_url ?? (t.keyPoints && t.keyPoints.length > 0 ? t.keyPoints[0].imagePath : '');
          let image = '/assets/avionTrip.jfif';
          if (rawImg) {
            let s = String(rawImg).trim();
            try {
              const parsed = JSON.parse(s);
              if (parsed && (parsed.url || parsed.image_url)) {
                s = parsed.url || parsed.image_url;
              }
            } catch (_) {
            }
            s = s.replace(/^\{"url":\"?/,'').replace(/\"?\}$/,'').replace(/^\"|\"$/g, '');
            s = s.trim();
            if (s) image = s;
          }

          return {
            id: t.id,
            name: t.name,
            distance: Math.round(((t.distanceInKm ?? 0) as number) * 100) / 100,
            duration: Array.isArray(t.durations) && t.durations.length > 0 ? (t.durations[0].minutes ?? 0) : 0,
            difficulty: typeof t.difficulty === 'number' ? ['Easy','Medium','Hard'][t.difficulty] : (t.difficulty as unknown as string) || 'Unknown',
            description: t.description || '',
            image_url: image
          };
        });
      },
      error: () => {},
      complete: () => this.loading = false
    });
  }
}

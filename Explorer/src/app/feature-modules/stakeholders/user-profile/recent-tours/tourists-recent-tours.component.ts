import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { StakeholdersService } from '../../stakeholders.service';
import { RecentTourExecution } from 'src/app/feature-modules/tour-execution/model/tour-execution.model';
import { resolveImageUrl } from 'src/app/shared/utils/image-utils';

@Component({
  selector: 'xp-tourists-recent-tours',
  templateUrl: './tourists-recent-tours.component.html',
  styleUrls: ['./tourists-recent-tours.component.css']
})
export class TouristsRecentToursComponent implements OnInit {
  @Input() userId!: number | null;

  @Output() tourClicked = new EventEmitter<number>();

  loading = false;
  tours: Array<{ id?: number; name: string; description?: string; imageUrl?: string; progressPercentage?: number; lastActivity?: string }> = [];

  constructor(private stakeholders: StakeholdersService) {}

  ngOnInit(): void {
    if (!this.userId) return;
    this.loading = true;
    this.stakeholders.getTouristsRecentTours(this.userId).subscribe({
      next: (apiTours: RecentTourExecution[]) => {
        this.tours = (apiTours || []).slice(0, 6).map(t => {
          const image = resolveImageUrl(t.imageUrl, '/assets/avionTrip.jfif');

          return {
            id: t.tourId,
            name: t.tourName,
            description: t.tourDescription || '',
            imageUrl: image,
            progressPercentage: t.progressPercentage ?? 0,
            lastActivity: t.lastActivity
          };
        });
      },
      error: () => {
        this.loading = false;
      },
      complete: () => this.loading = false
    });
  }
}

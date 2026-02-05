import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { Achievement } from '../model/achievement.model';
import { environment } from 'src/env/environment';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'xp-achievements',
  templateUrl: './achievements.component.html',
  styleUrls: ['./achievements.component.css']
})
export class AchievementsComponent implements OnInit {
  userId: number | null = null;
  allAchievements: Achievement[] = [];
  wonAchievements: Achievement[] = [];
  // grouped holds view copies that may include UI-only props (imageUrl, won)
  grouped: { [category: string]: (Achievement & { imageUrl?: string; won?: boolean })[] } = {};
  loading = false;
  objectKeys = Object.keys;

  constructor(private route: ActivatedRoute, private stakeholdersService: StakeholdersService) {}

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('userId');
    this.userId = q ? Number(q) : null;
    if (!this.userId) return;

    this.loading = true;

    this.stakeholdersService.getUser(this.userId).subscribe({
      next: (u) => {
        // fetch canonical list of all achievements and the user's won achievements
        const all$ = this.stakeholdersService.getAllAchievements();
        const won$ = this.stakeholdersService.getUsersAchievements(this.userId!);

        forkJoin([all$, won$]).subscribe({
          next: ([all, won]) => {
            this.allAchievements = all || [];
            this.wonAchievements = won || [];

            // Use string keys to avoid numeric/string id mismatches from the API
            const map = new Map<string, Achievement & { imageUrl?: string; won?: boolean }>();

            const process = (a: Achievement, won = false) => {
              const copy = Object.assign({}, a) as Achievement & { imageUrl?: string; won?: boolean };
              let icon = (copy.iconUrl || '').toString();
              if (icon && icon.startsWith('/')) icon = environment.apiRoot + icon;
              else if (icon && !icon.startsWith('http')) icon = environment.apiRoot + '/' + icon;
              copy.imageUrl = icon || 'assets/avatar-placeholder.png';
              copy.won = !!won;
              const key = String(copy.id);
              const existing = map.get(key);
              if (existing) {
                existing.won = !!(existing.won || copy.won);
                existing.imageUrl = existing.imageUrl || copy.imageUrl;
                map.set(key, existing);
              } else {
                map.set(key, copy);
              }
            };

            // Start from the full list so all achievements are present
            this.allAchievements.forEach(a => process(a, false));
            // Then mark/add any won achievements
            this.wonAchievements.forEach(a => process(a, true));

            const merged = Array.from(map.values());

            this.grouped = {};
            merged.forEach(a => {
              const cat = (a.category || 'Other');
              if (!this.grouped[cat]) this.grouped[cat] = [];
              this.grouped[cat].push(a as Achievement & { imageUrl?: string; won?: boolean });
            });

            this.loading = false;
          },
          error: (err) => {
            console.error('Failed to load achievements', err);
            this.loading = false;
          }
        });
      },
      error: (err) => {
        console.error('Failed to load user', err);
        this.loading = false;
      }
    });
  }

  isWon(a: Achievement): boolean {
    return (this.wonAchievements || []).some(w => w.id === a.id);
  }
}

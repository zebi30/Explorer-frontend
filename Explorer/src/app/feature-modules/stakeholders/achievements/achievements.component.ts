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
  grouped: { [category: string]: Achievement[] } = {};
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
        const role = (u.role || '').toLowerCase();
        const all$ = role === 'author' ? this.stakeholdersService.getAuthorAchievements() : this.stakeholdersService.getTouristAchievements();
        const won$ = this.stakeholdersService.getUsersAchievements(this.userId!);

        forkJoin([all$, won$]).subscribe({
          next: ([all, won]) => {
            this.allAchievements = all || [];
            this.wonAchievements = won || [];

            const map = new Map<number, Achievement>();

            const process = (a: Achievement) => {
              const copy = Object.assign({}, a) as Achievement & { imageUrl?: string };
              let icon = (copy.iconUrl || '').toString();
              if (icon && icon.startsWith('/')) icon = environment.apiRoot + icon;
              else if (icon && !icon.startsWith('http')) icon = environment.apiRoot + '/' + icon;
              copy['imageUrl'] = icon || 'assets/avatar-placeholder.png';
              map.set(copy.id, copy);
            };

            this.allAchievements.forEach(process);
            this.wonAchievements.forEach(process);

            const merged = Array.from(map.values());

            this.grouped = {};
            merged.forEach(a => {
              const cat = (a.category || 'Other');
              if (!this.grouped[cat]) this.grouped[cat] = [];
              this.grouped[cat].push(a);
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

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
        const role = (u && (u.role || '')).toString().toLowerCase();

        const all$ = this.stakeholdersService.getAllAchievements();
        const won$ = this.stakeholdersService.getUsersAchievements(this.userId!);

        forkJoin([all$, won$]).subscribe({
          next: ([all, won]) => {
            let allArr: Achievement[] = (all || []).slice();
            const wonArr: Achievement[] = (won || []).slice();

            try {
              const r = (role || '').toString();
              if (r === 'author' || r === '1' || r.includes('author')) {
                allArr = (allArr || []).filter(a => {
                  const roles = (a as any).userRole ?? (a as any).role ?? [];
                  if (!Array.isArray(roles)) return false;
                  const rs = roles.map((x: any) => String(x).toLowerCase());
                  return rs.includes('author') || rs.includes('1');
                });
              } else if (r === 'tourist' || r === '2' || r.includes('tourist')) {
                allArr = (allArr || []).filter(a => {
                  const roles = (a as any).userRole ?? (a as any).role ?? [];
                  if (!Array.isArray(roles)) return false;
                  const rs = roles.map((x: any) => String(x).toLowerCase());
                  return rs.includes('tourist') || rs.includes('2');
                });
              }
            } catch (e) {
              console.warn('Failed to filter achievements by role, showing all canonical items', e);
            }

            this.processAchievements(allArr, wonArr);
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

  private processAchievements(all: Achievement[], won: Achievement[]): void {
    this.allAchievements = all || [];
    this.wonAchievements = won || [];

    const map = new Map<string, Achievement & { imageUrl?: string; won?: boolean }>();

    const process = (a: Achievement, wonFlag = false) => {
      const copy = Object.assign({}, a) as Achievement & { imageUrl?: string; won?: boolean };
      let icon = (copy.iconUrl || '').toString();
      if (icon && icon.startsWith('/')) icon = environment.apiRoot.replace(/\/$/, '') + icon;
      else if (icon && !icon.startsWith('http')) icon = environment.apiRoot.replace(/\/$/, '') + '/' + icon;
      copy.imageUrl = icon || 'assets/avatar-placeholder.png';
      copy.won = !!wonFlag;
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

    this.allAchievements.forEach(a => process(a, false));
    this.wonAchievements.forEach(a => process(a, true));

    const merged = Array.from(map.values());

    this.grouped = {};
    merged.forEach(a => {
      const cat = (a.category || 'Other');
      if (!this.grouped[cat]) this.grouped[cat] = [];
      this.grouped[cat].push(a as Achievement & { imageUrl?: string; won?: boolean });
    });

    this.loading = false;
  }

  isWon(a: Achievement): boolean {
    return (this.wonAchievements || []).some(w => w.id === a.id);
  }
}

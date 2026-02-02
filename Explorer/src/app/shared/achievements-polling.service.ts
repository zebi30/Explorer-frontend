import { Injectable, OnDestroy } from '@angular/core';
import { Subject, Subscription, interval } from 'rxjs';
import { startWith, switchMap } from 'rxjs/operators';
import { StakeholdersService } from 'src/app/feature-modules/stakeholders/stakeholders.service';
import { Achievement } from 'src/app/feature-modules/stakeholders/model/achievement.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class AchievementsPollingService implements OnDestroy {
  private pollingSub: Subscription | null = null;
  private lastSeenIds = new Set<number>();
  private initialized = false;
  newAchievements$ = new Subject<Achievement[]>();

  constructor(private stakeholdersService: StakeholdersService) {}

  start(userId: number, periodMs = 3000): void {
    if (!userId || this.pollingSub) return;

    this.pollingSub = interval(periodMs).pipe(
      startWith(0),
      switchMap(() => this.stakeholdersService.getUsersAchievements(userId))
    ).subscribe({
      next: (list: Achievement[]) => {
        const items = (list || []).map(a => {
          const copy: any = Object.assign({}, a);
          let icon = (copy.iconUrl || '').toString();
          if (icon && icon.startsWith('/')) icon = environment.apiRoot + icon;
          else if (icon && !icon.startsWith('http')) icon = environment.apiRoot + '/' + icon;
          copy['imageUrl'] = icon || 'assets/avatar-placeholder.png';
          return copy as Achievement & { imageUrl?: string };
        });

        const ids = items.map(i => i.id);
        // On the very first successful fetch after start(), just initialize known ids
        // and do NOT emit notifications. Subsequent polls will emit new achievements.
        if (!this.initialized) {
          this.lastSeenIds = new Set(ids);
          this.initialized = true;
          return;
        }

        const newOnes = items.filter(i => !this.lastSeenIds.has(i.id));
        if (newOnes.length > 0) {
          this.newAchievements$.next(newOnes);
        }
        this.lastSeenIds = new Set(ids);
      },
      error: () => {
      }
    });
  }

  stop(): void {
    if (this.pollingSub) {
      this.pollingSub.unsubscribe();
      this.pollingSub = null;
    }
    this.lastSeenIds.clear();
    this.initialized = false;
  }

  ngOnDestroy(): void {
    this.stop();
  }
}

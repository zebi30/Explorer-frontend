import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AchievementsPollingService } from '../achievements-polling.service';
import { Achievement } from 'src/app/feature-modules/stakeholders/model/achievement.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

interface VisibleItem {
  achievement: Achievement & { imageUrl?: string };
  dismissed: boolean;
  uid: string;
  fading?: boolean;
  _fadeTimer?: any;
  _removeTimer?: any;
}

@Component({
  selector: 'xp-pop-up',
  templateUrl: './pop-up.component.html',
  styleUrls: ['./pop-up.component.css']
})
export class PopUpComponent implements OnInit, OnDestroy {
  visible: VisibleItem[] = [];
  private sub: Subscription | null = null;
  private userId: number | null = null;

  constructor(
    private achievementsPolling: AchievementsPollingService,
    private router: Router,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.auth.user$.subscribe(u => this.userId = u?.id || null);
    this.sub = this.achievementsPolling.newAchievements$.subscribe(items => {
      items.forEach(i => {
        const uid = `${i.id}_${Date.now()}`;
        const vi: VisibleItem = { achievement: i as any, dismissed: false, uid };
        this.visible.unshift(vi);

        vi._fadeTimer = setTimeout(() => {
          vi.fading = true;
          vi._removeTimer = setTimeout(() => this.removeItemByUid(uid), 800);
        }, 30000);
      });
    });
  }

  openAchievements(item: VisibleItem): void {
    if (!this.userId) return;
    this.router.navigate(['/stakeholders', 'achievements'], { queryParams: { userId: this.userId } });

    if (item._fadeTimer) { clearTimeout(item._fadeTimer); item._fadeTimer = null; }
    if (item._removeTimer) { clearTimeout(item._removeTimer); item._removeTimer = null; }
    this.removeItemByUid(item.uid);
  }

  dismiss(item: VisibleItem, event: MouseEvent): void {
    event.stopPropagation();
    item.dismissed = true;
    if (item._fadeTimer) { clearTimeout(item._fadeTimer); item._fadeTimer = null; }
    if (item._removeTimer) { clearTimeout(item._removeTimer); item._removeTimer = null; }
    setTimeout(() => this.removeItemByUid(item.uid), 200);
  }

  private removeItemByUid(uid: string) {
    const idx = this.visible.findIndex(v => v.uid === uid);
    if (idx !== -1) this.visible.splice(idx, 1);
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}

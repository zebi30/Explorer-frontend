import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TourAuthoringService } from '../../tour-authoring.service';
import { Tour, TourStatus, TravelType, TourDifficulty } from '../model/tour.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from 'src/env/environment';

@Component({
  selector: 'xp-author-tour-details',
  templateUrl: './author-tour-details.component.html',
  styleUrls: ['./author-tour-details.component.css']
})
export class AuthorTourDetailsComponent implements OnInit {
  public TourStatus = TourStatus;
  tour: Tour | null = null;
  isLoading = true;
  currentUserId = 0;

  comments = [] as any[];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private service: TourAuthoringService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.authService.user$.subscribe(u => this.currentUserId = u?.id || 0);
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) this.loadTourDetails(id);
  }

  loadTourDetails(tourId: number): void {
    this.isLoading = true;
    this.service.getTour(tourId).subscribe({
      next: (t: Tour) => {
        this.tour = t;
        (this.tour as any).duration = this.getPrimaryDurationMinutes(this.tour);
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Failed to load tour', err);
        this.snackBar.open('Failed to load tour details.', 'Close', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  parseImagePath(raw: any): string {
    if (!raw) return '';
    let s: any = raw;
    if (typeof s === 'object') {
      if (s.url) return s.url;
      s = JSON.stringify(s);
    }
    s = (s || '').toString();
    try {
      const parsed = JSON.parse(s);
      if (parsed && parsed.url) return parsed.url;
    } catch (_) {}
    s = s.replace(/^{"url":"?/, '').replace(/"?}$/, '').replace(/^"|"$/g, '').trim();
    if (s && s.startsWith('/')) return environment.apiRoot + s;
    return s;
  }

  getHeroImage(): string {
    if (!this.tour) return '';
    const kp = (this.tour as any).keyPoints && (this.tour as any).keyPoints[0];
    const raw = kp && (kp.imagePath);
    const parsed = this.parseImagePath(raw);
    return parsed || ((this.tour as any).imageUrl || 'assets/Indija.jfif');
  }

  goBack(): void { this.router.navigate(['/author-tours']); }

  isAuthor(): boolean {
    return !!(this.tour && typeof (this.tour as any).authorId === 'number' && (this.tour as any).authorId === this.currentUserId);
  }

  onEditClicked(): void {
    if (!this.tour) return;
    this.router.navigate(['/author-tours', 'form', this.tour.id]);
  }

  deleteTour(): void {
    if (!this.tour) return;
    if (!confirm('Are you sure you want to delete this tour?')) return;
    this.service.deleteTour(this.tour.id!).subscribe({ next: () => this.goBack() });
  }

  confirmTour(): void {
    if (!this.tour) return;
    this.service.publishTour(this.tour).subscribe({
      next: () => {
        this.snackBar.open('Tour published', 'Close', { duration: 2000 });
        this.loadTourDetails(this.tour!.id!);
      },
      error: (err) => {
        console.error('Publish failed', err);
        this.snackBar.open('Failed to publish tour', 'Close', { duration: 3000 });
      }
    });
  }

  archiveTour(): void {
    if (!this.tour) return;
    this.service.archive(this.tour.id!).subscribe({ next: () => this.loadTourDetails(this.tour!.id!) });
  }

  activateTour(): void {
    if (!this.tour) return;
    this.service.activate(this.tour.id!).subscribe({ next: () => this.loadTourDetails(this.tour!.id!) });
  }

  repostTour(): void {
    if (!this.tour) return;
    this.router.navigate(['/stakeholders/profile'], { queryParams: { repostTourId: this.tour.id } });
  }

  goToAuthorProfile(authorId?: number): void {
    if (!authorId) return;
    this.router.navigate(['/user-profile', authorId]);
  }

  getDifficultyColor(difficulty: any): string {
    if (typeof difficulty === 'number') {
      if (difficulty === 0) return '#10b981';
      if (difficulty === 1) return '#f59e0b';
      if (difficulty === 2) return '#ef4444';
      return '#6b7280';
    }
    const s = String(difficulty || '').toLowerCase();
    switch (s) {
      case 'easy': return '#10b981';
      case 'medium':return '#f59e0b';
      case 'moderate': return '#f59e0b';
      case 'hard':return '#ef4444';
      case 'challenging': return '#ef4444';
      default: return '#6b7280';
    }
  }

  formatDuration(minutes: number): string {
    if (!minutes && minutes !== 0) return '';
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}min` : `${h}h`;
  }

  formatDurationFromDurations(durations: any[] | undefined): string {
    if (!durations || !Array.isArray(durations) || durations.length === 0) return '';
    const total = durations.reduce((acc: number, d: any) => acc + (Number(d?.minutes) || 0), 0);
    return this.formatDuration(total);
  }

  getStatusLabel(status: any): string {
    if (status == null) return 'Unknown';
    if (typeof status === 'number') {
      switch (status) {
        case TourStatus.Draft: return 'DRAFT';
        case TourStatus.Confirmed: return 'CONFIRMED';
        case TourStatus.Archived: return 'ARCHIVED';
        default: return String(status).toUpperCase();
      }
    }
    return String(status).toUpperCase();
  }

  formatDifficulty(d: TourDifficulty | number | undefined): string {
    if (d == null) return '';
    // numeric enum -> name
    if (typeof d === 'number') {
      return (TourDifficulty as any)[d] || String(d);
    }
    return String(d);
  }

  getStatusColor(status: any): string {
    if (status == null) return '#94a3b8';
    if (typeof status === 'number') {
      switch (status) {
        case TourStatus.Draft: return '#6b7280';
        case TourStatus.Confirmed: return 'var(--color-tertiary)';
        case TourStatus.Archived: return '#94a3b8';
        default: return '#94a3b8';
      }
    }
    const s = String(status).toLowerCase();
    if (s === 'draft') return '#6b7280';
    if (s === 'confirmed') return 'var(--color-tertiary)';
    if (s === 'archived') return '#94a3b8';
    return '#94a3b8';
  }

  getPrimaryDurationMinutes(t: Tour | null): number | null {
    if (!t) return null;
    const durs = (t as any).durations;
    if (Array.isArray(durs) && durs.length > 0) {
      const first = durs[0];
      const m = Number(first?.minutes);
      return Number.isFinite(m) ? m : null;
    }
    return null;
  }
}

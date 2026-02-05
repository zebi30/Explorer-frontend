import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { PreferencesService } from 'src/app/shared/preferences.service';
import { PublishedTour } from 'src/app/feature-modules/tour-authoring/model/published-tours.model';

@Component({
  selector: 'xp-recommended-tours-section',
  templateUrl: './recommended-tours-section.component.html',
  styleUrls: ['./recommended-tours-section.component.css']
})
export class RecommendedToursSectionComponent implements OnInit {
  @Input() eyebrow = 'Preporuke';
  @Input() title = 'Preporucene ture za tebe';
  @Input() subtitle = 'Na osnovu tvojih preferencija';
  @Input() showHeader = true;
  @Input() showCta = false;
  @Input() ctaLabel = 'Vidi sve';
  @Input() ctaRoute = '/preferences?tab=recommendations';
  @Input() emptyMessage = 'Jos nemamo preporuke — dopuni preference.';
  @Input() emptyCtaLabel = 'Popuni preference';
  @Input() emptyCtaRoute = '/preferences';

  recommendedTours: PublishedTour[] = [];
  newTourIds = new Set<number>();
  loading = false;
  hasError = false;

  constructor(
    private preferencesService: PreferencesService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadRecommendations();
  }

  get hasTours(): boolean {
    return this.recommendedTours.length > 0;
  }

  isNew(tourId: number): boolean {
    return this.newTourIds.has(tourId);
  }

  loadRecommendations(): void {
    this.loading = true;
    this.hasError = false;

    this.preferencesService.getRecommendedTours().subscribe(result => {
      this.recommendedTours = result.tours || [];
      this.newTourIds = new Set(result.newTourIds || []);
      this.hasError = Boolean(result.hasError);
      this.loading = false;
    });
  }

  retry(): void {
    this.loadRecommendations();
  }

  navigateToCta(): void {
    this.router.navigateByUrl(this.ctaRoute);
  }

  clearNewBadges(): void {
    this.newTourIds.clear();
  }

  acknowledgeRecommendations(): void {
    this.preferencesService.ackRecommendations().subscribe(() => {
      this.clearNewBadges();
    });
  }

  openTourDetails(tour: PublishedTour): void {
    if (tour?.id) {
      this.newTourIds.delete(tour.id);
      this.preferencesService.markRecommendationSeen(tour.id).subscribe();
      this.router.navigate(['/published-tours', tour.id]);
    }
  }

  formatDuration(minutes: number | undefined | null): string {
    if (!minutes && minutes !== 0) {
      return '';
    }
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}min` : `${h}h`;
  }
}

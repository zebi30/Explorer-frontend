import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { PreferencesService } from 'src/app/shared/preferences.service';
import { TouristPreferencesDto, UpsertTouristPreferencesDto } from 'src/app/shared/model/tourist-preferences.model';
import { RecommendedToursSectionComponent } from '../recommended-tours-section/recommended-tours-section.component';

@Component({
  selector: 'xp-preferences-page',
  templateUrl: './preferences-page.component.html',
  styleUrls: ['./preferences-page.component.css']
})
export class PreferencesPageComponent implements OnInit {
  @ViewChild(RecommendedToursSectionComponent) recommendedSection?: RecommendedToursSectionComponent;

  isLoading = false;
  isSaving = false;
  saveMessage: string | null = null;
  selectedTabIndex = 0;
  private hasAcked = false;

  preferences: TouristPreferencesDto | null = null;

  readonly tagOptions: string[] = [
    'Nature',
    'History',
    'Food',
    'Adventure',
    'City',
    'Culture',
    'Relax',
    'Photography'
  ];

  readonly ratingOptions = [0, 1, 2, 3];

  readonly form = this.fb.group({
    difficulty: [null as number | null, Validators.required],
    transportRatings: this.fb.group({
      walk: [0, [Validators.min(0), Validators.max(3)]],
      bike: [0, [Validators.min(0), Validators.max(3)]],
      car: [0, [Validators.min(0), Validators.max(3)]],
      boat: [0, [Validators.min(0), Validators.max(3)]]
    }),
    tags: [[] as string[]]
  });

  constructor(
    private fb: FormBuilder,
    private preferencesService: PreferencesService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    if (!this.ensureTouristAccess()) {
      return;
    }

    this.loadPreferences();

    this.route.queryParamMap.subscribe(params => {
      const tab = params.get('tab');
      this.selectedTabIndex = tab === 'recommendations' ? 1 : 0;
      if (this.selectedTabIndex === 1) {
        this.openRecommendationsTab();
      }
    });
  }

  get difficultyControl(): FormControl<number | null> {
    return this.form.get('difficulty') as FormControl<number | null>;
  }

  get transportRatingsControl(): FormGroup {
    return this.form.get('transportRatings') as FormGroup;
  }

  get difficultyLabel(): string {
    const value = this.preferences?.difficulty ?? this.form.value.difficulty ?? null;
    if (value === 0) return 'Easy';
    if (value === 1) return 'Medium';
    if (value === 2) return 'Hard';
    return 'Not set';
  }

  get currentTags(): string[] {
    if (this.preferences?.tags) {
      return this.preferences.tags;
    }
    return this.form.value.tags || [];
  }

  get currentTransport(): { walk: number; bike: number; car: number; boat: number } {
    if (this.preferences?.transportRatings) {
      return {
        walk: this.preferences.transportRatings.walk ?? 0,
        bike: this.preferences.transportRatings.bike ?? 0,
        car: this.preferences.transportRatings.car ?? 0,
        boat: this.preferences.transportRatings.boat ?? 0
      };
    }
    return {
      walk: this.form.value.transportRatings?.walk ?? 0,
      bike: this.form.value.transportRatings?.bike ?? 0,
      car: this.form.value.transportRatings?.car ?? 0,
      boat: this.form.value.transportRatings?.boat ?? 0
    };
  }

  onTabChange(index: number): void {
    this.selectedTabIndex = index;
    const queryParams = index === 1 ? { tab: 'recommendations' } : {};
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: ''
    });

    if (index === 1) {
      this.openRecommendationsTab();
    }
  }

  loadPreferences(): void {
    this.isLoading = true;
    this.preferencesService.getMyPreferences().subscribe(result => {
      this.isLoading = false;
      if (!result) {
        this.preferences = null;
        return;
      }
      this.preferences = result;
      this.form.patchValue({
        difficulty: result.difficulty ?? null,
        transportRatings: {
          walk: result.transportRatings?.walk ?? 0,
          bike: result.transportRatings?.bike ?? 0,
          car: result.transportRatings?.car ?? 0,
          boat: result.transportRatings?.boat ?? 0
        },
        tags: result.tags ?? []
      });
    });
  }

  savePreferences(): void {
    if (this.form.invalid) {
      this.saveMessage = 'Popunite obavezna polja pre cuvanja.';
      this.form.markAllAsTouched();
      return;
    }

    const payload: UpsertTouristPreferencesDto = {
      difficulty: this.form.value.difficulty ?? null,
      transportRatings: {
        walk: this.form.value.transportRatings?.walk ?? 0,
        bike: this.form.value.transportRatings?.bike ?? 0,
        car: this.form.value.transportRatings?.car ?? 0,
        boat: this.form.value.transportRatings?.boat ?? 0
      },
      tags: this.form.value.tags || []
    };

    this.isSaving = true;
    this.saveMessage = null;
    this.preferencesService.upsertMyPreferences(payload).subscribe(result => {
      this.isSaving = false;
      if (!result) {
        this.saveMessage = 'Ne mogu da sacuvam preference trenutno.';
        return;
      }
      this.preferences = result;
      this.saveMessage = 'Preference su sacuvane.';
      this.recommendedSection?.loadRecommendations();
    });
  }

  private openRecommendationsTab(): void {
    if (this.hasAcked) {
      return;
    }
    this.hasAcked = true;
    this.preferencesService.ackRecommendations().subscribe(() => {
      this.recommendedSection?.clearNewBadges();
      this.recommendedSection?.loadRecommendations();
    });
  }

  private ensureTouristAccess(): boolean {
    if (!this.authService.user$.getValue().username) {
      this.authService.checkIfUserExists();
    }
    const user = this.authService.user$.getValue();
    if (!user || (user.role || '').toLowerCase() !== 'tourist') {
      this.router.navigate(['/home']);
      return false;
    }
    return true;
  }
}

import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';
import { TouristPreferencesApiService } from 'src/app/shared/tourist-preferences-api.service';
import { UpsertTouristPreferencesDto } from 'src/app/shared/model/tourist-preferences.model';

@Component({
  selector: 'app-onboarding-preferences',
  templateUrl: './onboarding-preferences.component.html',
  styleUrls: ['./onboarding-preferences.component.css']
})
export class OnboardingPreferencesComponent {
  isSaving = false;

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
    private preferencesApi: TouristPreferencesApiService,
    private notifier: NotificationUiService,
    private router: Router
  ) {}

  savePreferences(): void {
    if (this.form.invalid) {
      this.notifier.info('Popunite obavezna polja pre nastavka.');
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
    this.preferencesApi.upsertMyPreferences(payload).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        return of(null);
      }),
      finalize(() => {
        this.isSaving = false;
      })
    ).subscribe(result => {
      if (!result) {
        return;
      }
      this.notifier.success('Sacuvano! Evo tura po tvom ukusu.');
      this.router.navigate(['/home']);
    });
  }

  get difficultyControl(): FormControl<number | null> {
    return this.form.get('difficulty') as FormControl<number | null>;
  }

  get transportRatingsControl(): FormGroup {
    return this.form.get('transportRatings') as FormGroup;
  }
}

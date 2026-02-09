import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';
import { UpsertTouristPreferencesDto } from 'src/app/shared/model/tourist-preferences.model';
import { TouristPreferencesApiService } from 'src/app/shared/tourist-preferences-api.service';

@Component({
  selector: 'app-preferences',
  templateUrl: './preferences.component.html',
  styleUrls: ['./preferences.component.css']
})
export class PreferencesComponent implements OnInit {
  isSaving = false;
  isLoading = false;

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
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.ensureTouristAccess()) {
      return;
    }

    this.isLoading = true;
    this.preferencesApi.getMyPreferences().pipe(
      catchError(error => {
        if (error?.status === 404) {
          return of(null);
        }
        this.notifier.handleHttpError(error);
        return of(null);
      }),
      finalize(() => {
        this.isLoading = false;
      })
    ).subscribe(preferences => {
      if (!preferences) {
        return;
      }
      this.form.patchValue({
        difficulty: preferences.difficulty ?? null,
        transportRatings: {
          walk: preferences.transportRatings?.walk ?? 0,
          bike: preferences.transportRatings?.bike ?? 0,
          car: preferences.transportRatings?.car ?? 0,
          boat: preferences.transportRatings?.boat ?? 0
        },
        tags: preferences.tags ?? []
      });
    });
  }

  savePreferences(): void {
    if (this.form.invalid) {
      this.notifier.info('Popunite obavezna polja pre cuvanja.');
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
      this.notifier.success('Preference su sacuvane.');
    });
  }

  get difficultyControl(): FormControl<number | null> {
    return this.form.get('difficulty') as FormControl<number | null>;
  }

  get transportRatingsControl(): FormGroup {
    return this.form.get('transportRatings') as FormGroup;
  }

  private ensureTouristAccess(): boolean {
    if (!this.authService.user$.getValue().username) {
      this.authService.checkIfUserExists();
    }
    const user = this.authService.user$.getValue();
    if (!user || (user.role || '').toLowerCase() !== 'tourist') {
      this.notifier.info('Stranica je dostupna samo turistima.');
      this.router.navigate(['/home']);
      return false;
    }
    return true;
  }
}

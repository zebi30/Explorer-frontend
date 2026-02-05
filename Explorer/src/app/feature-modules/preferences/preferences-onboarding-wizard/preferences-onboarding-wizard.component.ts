import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { animate, style, transition, trigger } from '@angular/animations';
import { PreferencesService } from 'src/app/shared/preferences.service';
import { TouristPreferencesDto, UpsertTouristPreferencesDto } from 'src/app/shared/model/tourist-preferences.model';

@Component({
  selector: 'xp-preferences-onboarding-wizard',
  templateUrl: './preferences-onboarding-wizard.component.html',
  styleUrls: ['./preferences-onboarding-wizard.component.css'],
  animations: [
    trigger('stepFade', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('220ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class PreferencesOnboardingWizardComponent implements OnInit {
  isSaving = false;
  saveError: string | null = null;
  savedPreferences: TouristPreferencesDto | null = null;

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
    private dialogRef: MatDialogRef<PreferencesOnboardingWizardComponent>
  ) {}

  ngOnInit(): void {
    this.preferencesService.getMyPreferences().subscribe(result => {
      if (!result) {
        this.savedPreferences = null;
        return;
      }
      this.savedPreferences = result;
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

  get difficultyControl(): FormControl<number | null> {
    return this.form.get('difficulty') as FormControl<number | null>;
  }

  get transportRatingsGroup(): FormGroup {
    return this.form.get('transportRatings') as FormGroup;
  }

  get difficultyLabel(): string {
    const value = this.form.value.difficulty;
    if (value === 0) return 'Easy';
    if (value === 1) return 'Medium';
    if (value === 2) return 'Hard';
    return 'Not set';
  }

  get savedDifficultyLabel(): string {
    const value = this.savedPreferences?.difficulty ?? null;
    if (value === 0) return 'Easy';
    if (value === 1) return 'Medium';
    if (value === 2) return 'Hard';
    return 'Not set';
  }

  get savedTags(): string[] {
    return this.savedPreferences?.tags ?? [];
  }

  get savedTransport(): { walk: number; bike: number; car: number; boat: number } {
    return {
      walk: this.savedPreferences?.transportRatings?.walk ?? 0,
      bike: this.savedPreferences?.transportRatings?.bike ?? 0,
      car: this.savedPreferences?.transportRatings?.car ?? 0,
      boat: this.savedPreferences?.transportRatings?.boat ?? 0
    };
  }

  savePreferences(): void {
    if (this.form.invalid) {
      this.saveError = 'Popunite obavezna polja pre cuvanja.';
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
    this.saveError = null;
    this.preferencesService.upsertMyPreferences(payload).subscribe(result => {
      this.isSaving = false;
      if (!result) {
        this.saveError = 'Ne mogu da sacuvam preference trenutno.';
        return;
      }
      this.savedPreferences = result;
      this.dialogRef.close(true);
    });
  }

  skip(): void {
    this.dialogRef.close(false);
  }
}

import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { SocialEncounterService } from '../social-encounter.service';
import { EncountersService } from '../../encounters.service';
import { SocialEncounterDto } from '../social-encounter.model';
import { ChallengeDto } from '../../challenge.model';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-social-encounter-form',
  templateUrl: './social-encounter-form.component.html',
  styleUrls: ['./social-encounter-form.component.css']
})
export class SocialEncounterFormComponent implements OnInit {
  form!: FormGroup;
  availableChallenges: ChallengeDto[] = [];
  errorMessage: string | null = null;
  successMessage: string | null = null;
  loading = false;
  
  editMode = false;
  encounterId?: number;
  currentEncounter?: SocialEncounterDto;

  constructor(
    private fb: FormBuilder,
    private socialEncounterService: SocialEncounterService,
    private encountersService: EncountersService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      challengeId: ['', Validators.required],
      requiredPeople: ['', [Validators.required, Validators.min(2), Validators.max(50)]],
      radiusMeters: ['', [Validators.required, Validators.min(5), Validators.max(1000)]]
    });

    this.route.params.subscribe(params => {
      if (params['id']) {
        this.editMode = true;
        this.encounterId = +params['id'];
        this.loadEncounterAndChallenges();
      } else {
        this.loadChallenges();
      }
    });
  }

  loadEncounterAndChallenges(): void {
    this.loading = true;
    
    forkJoin({
      encounter: this.socialEncounterService.getSocialEncounter(this.encounterId!),
      challenges: this.encountersService.getAllAdmin()
    }).subscribe({
      next: (result) => {
        this.currentEncounter = result.encounter;
        // Filter only Active Social challenges
        this.availableChallenges = result.challenges.filter(c => c.type === 'Social' && c.status === 'Active');
        
        this.form.patchValue({
          challengeId: result.encounter.challengeId,
          requiredPeople: result.encounter.requiredPeople,
          radiusMeters: result.encounter.radiusMeters
        });
        
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = 'Error loading data.';
        this.loading = false;
        console.error(err);
      }
    });
  }

  loadChallenges(): void {
    this.loading = true;
    this.encountersService.getAllAdmin().subscribe({
      next: (challenges) => {
        // Filter only Active Social challenges
        this.availableChallenges = challenges.filter(c => c.type === 'Social' && c.status === 'Active');
        this.loading = false;
        
        if (this.availableChallenges.length === 0) {
          this.errorMessage = 'No Social challenges found. Please create a Social challenge first.';
        }
      },
      error: (err) => {
        this.errorMessage = 'Error loading challenges.';
        this.loading = false;
        console.error(err);
      }
    });
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.errorMessage = null;
      this.successMessage = null;
      
      const data: SocialEncounterDto = {
        id: this.editMode ? this.encounterId : undefined,
        challengeId: this.form.value.challengeId,
        requiredPeople: this.form.value.requiredPeople,
        radiusMeters: this.form.value.radiusMeters
      };
      
      console.log('Submitting data:', data);
      
      if (this.editMode) {
        this.socialEncounterService.updateSocialEncounter(this.encounterId!, data).subscribe({
          next: (result) => {
            this.successMessage = 'Social Encounter updated successfully!';
            setTimeout(() => {
              this.router.navigate(['/manage-social-encounters']);
            }, 1500);
          },
          error: (err) => {
            this.errorMessage = err.error?.message || 'Error updating Social Encounter.';
            console.error('Update error:', err);
          }
        });
      } else {
        this.socialEncounterService.createSocialEncounter(data).subscribe({
          next: (result) => {
            this.successMessage = 'Social Encounter created successfully!';
            setTimeout(() => {
              this.router.navigate(['/manage-social-encounters']);
            }, 1500);
          },
          error: (err) => {
            this.errorMessage = err.error?.message || 'Error creating Social Encounter.';
            console.error('Create error:', err);
          }
        });
      }
    } else {
      this.errorMessage = 'Please fill all required fields correctly.';
      this.form.markAllAsTouched();
      console.log('Form invalid:', this.form.value, this.form.errors);
    }
  }

  onCancel(): void {
    this.router.navigate(['/manage-social-encounters']);
  }
}
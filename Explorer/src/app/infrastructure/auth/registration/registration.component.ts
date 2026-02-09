import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Registration } from '../model/registration.model';
import { AuthService } from '../auth.service';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';
import { MatDialog } from '@angular/material/dialog';
import { PreferencesOnboardingWizardComponent } from 'src/app/feature-modules/preferences/preferences-onboarding-wizard/preferences-onboarding-wizard.component';

@Component({
  selector: 'xp-registration',
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.css']
})
export class RegistrationComponent implements AfterViewInit {

  @ViewChild('registrationVideo') registrationVideo?: ElementRef<HTMLVideoElement>;

  constructor(
    private authService: AuthService,
    private router: Router,
    private notifier: NotificationUiService,
    private dialog: MatDialog
  ) {}

  registrationForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    surname: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required]),
    username: new FormControl('', [Validators.required]),
    password: new FormControl('', [Validators.required]),
  });

  ngAfterViewInit(): void {
    const video = this.registrationVideo?.nativeElement;
    if (!video) return;
    video.muted = true;
    video.playsInline = true;
    video.playbackRate = 0.5;
    video.play().catch(() => undefined);
  }

  register(): void {
    const registration: Registration = {
      name: this.registrationForm.value.name || "",
      surname: this.registrationForm.value.surname || "",
      email: this.registrationForm.value.email || "",
      username: this.registrationForm.value.username || "",
      password: this.registrationForm.value.password || "",
    };

    if (this.registrationForm.valid) {
      this.authService.register(registration).pipe(
        catchError(error => {
          this.notifier.handleHttpError(error);
          return of(null);
        })
      ).subscribe(result => {
        if (!result) {
          return;
        }
        const user = this.authService.user$.getValue();
        if ((user.role || '').toLowerCase() === 'tourist') {
          const dialogRef = this.dialog.open(PreferencesOnboardingWizardComponent, {
            width: '720px',
            maxWidth: '96vw',
            autoFocus: false
          });
          dialogRef.afterClosed().subscribe(() => {
            this.router.navigate(['/home']);
          });
          return;
        }
        this.router.navigate(['home']);
      });
    }
  }
}

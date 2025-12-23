import { Component, OnInit } from '@angular/core';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'xp-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  
  profile: UserProfileDto;
  isEditing: boolean = false;
  followersCount: number = 0;
  followingCount: number = 0;

  constructor(
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.getProfile();
  }

  getProfile(): void {
    this.stakeholdersService.getProfile().subscribe({
      next: (profile: UserProfileDto) => {
        this.profile = profile;
        this.loadStats(this.profile.userId);
      },
      error: (err) => {
        console.error('Failed to get profile', err);
      }
    });
  }

  onEdit(): void {
    this.isEditing = true;
  }

  onCancel(): void {
    this.isEditing = false;
    this.getProfile();
  }

  onSave(): void {
    this.stakeholdersService.updateProfile(this.profile).subscribe({
      next: (updatedProfile) => {
        this.profile = updatedProfile;
        this.isEditing = false;
        this.snackBar.open('Profile updated successfully!', 'Close', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Failed to update profile', err);
        this.snackBar.open('Failed to update profile.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    this.stakeholdersService.uploadImage(file).subscribe({
      next: (response) => {
        this.profile.profilePicture = response.url;
        this.snackBar.open('Image uploaded successfully!', 'Close', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Failed to upload image', err);
        this.snackBar.open('Failed to upload image.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  loadStats(userId: number): void {
    this.stakeholdersService.getFollowersCount(userId).subscribe(count => {
      this.followersCount = count;
    });

    this.stakeholdersService.getFollowingCount(userId).subscribe(count => {
      this.followingCount = count;
    });
  }
}
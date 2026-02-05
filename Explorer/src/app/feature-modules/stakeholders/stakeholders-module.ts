import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UsersListComponent } from './users-list/users-list.component';
import { ReviewAppComponent } from './review-app/review-app.component';
import { ReviewAppAdminComponent } from './review-app-admin/review-app-admin.component';
import { ProfileComponent } from './profile/profile.component';
import { FeedComponent } from './feed/feed.component';
import { StakeholdersRoutingModule } from './stakeholders-routing.module';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ClubComponent } from './club/club.component';
import { ClubFormComponent } from './club-form/club-form.component';
import { UserProfileComponent } from './user-profile/user-profile.component';
import { AchievementsComponent } from './achievements/achievements.component';
import { AuthorsRecentToursComponent } from './user-profile/recent-tours/authors-recent-tours.component';
import { TouristsRecentToursComponent } from './user-profile/recent-tours/tourists-recent-tours.component';
import { ClubDetailsComponent } from './club-details/club-details.component';
import { ClubPostListComponent } from './club-post-list/club-post-list.component';
import { ClubPostFormComponent } from './club-post-form/club-post-form.component';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { ImageUrlPipe } from 'src/app/shared/pipes/image-url.pipe';

@NgModule({
  declarations: [
    UsersListComponent,
    ReviewAppComponent,
    ReviewAppAdminComponent,
    ProfileComponent,
    FeedComponent,
    ClubComponent,
    ClubFormComponent,
    UserProfileComponent,
    AuthorsRecentToursComponent,
    TouristsRecentToursComponent,
    ClubDetailsComponent,
    ClubPostListComponent,
    ClubPostFormComponent,
    ImageUrlPipe
    ,AchievementsComponent
  ],
  imports: [
    CommonModule,
    StakeholdersRoutingModule,
    MaterialModule,
    ReactiveFormsModule,
    FormsModule,
    MatAutocompleteModule
    ],
  exports: [
    ClubComponent,
    ImageUrlPipe

  ]
})
export class StakeholdersModule { }

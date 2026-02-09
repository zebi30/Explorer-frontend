import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from '../../feature-modules/layout/home/home.component';
import { LoginComponent } from '../auth/login/login.component';
import { EquipmentComponent } from '../../feature-modules/administration/equipment/equipment.component';
import { AuthGuard } from '../auth/auth.guard';
import { RegistrationComponent } from '../auth/registration/registration.component';
import { FacilityComponent } from '../../feature-modules/administration/facility/facility.component';
import { ReviewAppComponent } from '../../feature-modules/stakeholders/review-app/review-app.component';
import { ReviewAppAdminComponent } from '../../feature-modules/stakeholders/review-app-admin/review-app-admin.component';
import { NotificationsComponent } from '../../feature-modules/layout/notifications/notifications.component';
import { PreferencesPageComponent } from '../../feature-modules/preferences/preferences-page/preferences-page.component';

import { AnnualAwardsComponent } from '../../feature-modules/administration/annual-awards/annual-awards.component';
import { ClubComponent } from '../../feature-modules/stakeholders/club/club.component';
import { BlogListComponent } from '../../feature-modules/blog/blog-list/blog-list.component';
import { BlogDetailsComponent } from '../../feature-modules/blog/blog-details/blog-details.component';
import { TourComponent } from '../../feature-modules/tour-authoring/authoring/tours/tour.component';
import { TourFormComponent } from '../../feature-modules/tour-authoring/authoring/tour-form/tour-form.component';
import { AuthorTourDetailsComponent } from '../../feature-modules/tour-authoring/authoring/tour-details/author-tour-details.component';
import { TouristEquipmentComponent } from '../../feature-modules/tour-execution/tourist-equipment/tourist-equipment.component';
import { MonumentsComponent } from '../../feature-modules/administration/monuments/monuments.component';
import { MonumentDetailsComponent } from '../../feature-modules/administration/monuments/monument-details/monument-details.component';
import { UsersListComponent } from '../../feature-modules/stakeholders/users-list/users-list.component';
import { ProblemListComponent } from '../../feature-modules/tour-execution/problem-list/problem-list.component';
import { MonumentsMapComponent } from '../../feature-modules/administration/monuments/monuments-map/monuments-map.component';
import { PositionSimulatorComponent } from '../../feature-modules/tour-execution/testing-page/position-simulator/position-simulator.component';
import { AdminMapComponent } from '../../feature-modules/administration/admin-map/admin-map.component';
import { TouristMapComponent } from '../../feature-modules/marketplace/tourist-map/tourist-map.component';
import { ManageChallengesComponent } from '../../feature-modules/encounters/manage-challenges/manage-challenges.component';
import { TouristProfileComponent } from '../../feature-modules/encounters/tourist-profile/tourist-profile.component';
import { TouristEncountersComponent } from '../../feature-modules/encounters/tourist-encounters/tourist-encounters.component';
import { TouristChallengeFormComponent } from '../../feature-modules/encounters/tourist-challenge-form/tourist-challenge-form.component';
import { AdminChallengeApprovalComponent } from '../../feature-modules/encounters/admin-challenge-approval/admin-challenge-approval.component';
import { HiddenLocationEncounterComponent } from '../../feature-modules/encounters/hidden-location-encounter/hidden-location-encounter.component';
import { AdminRequestListComponent } from '../..//feature-modules/administration/admin-request-list/admin-request-list.component';
import { AdminRequestDetailsComponent } from '../../feature-modules/administration/admin-request-details/admin-request-details.component';
import { ShoppingCartComponent } from '../../feature-modules/marketplace/shopping-cart/shopping-cart.component';
import { AdminProblemListComponent } from 'src/app/feature-modules/administration/admin-problem-list/admin-problem-list.component';
import { AuthorProblemListComponent } from 'src/app/feature-modules/tour-authoring/author-problem-list/author-problem-list.component';
import { BlogCreationComponent } from 'src/app/feature-modules/blog/blog-creation/blog-creation/blog-creation.component';
import { AvailableToursComponent } from 'src/app/feature-modules/marketplace/available-tours/available-tours.component';
import { TourReviewsComponent } from 'src/app/feature-modules/tour-execution/tour-reviews/tour-reviews.component';
import { TouristQuizListComponent } from 'src/app/feature-modules/tour-execution/quizzes/tourist-quiz-list.component';
import { TouristQuizSolveComponent } from 'src/app/feature-modules/tour-execution/quizzes/tourist-quiz-solve.component';
import { PublishedToursComponent } from 'src/app/feature-modules/tour-authoring/published-tours/published-tours.component';
import { TourDetailsComponent } from 'src/app/feature-modules/tour-authoring/published-tours/tour-details/tour-details.component';
import { WalletComponent } from 'src/app/feature-modules/marketplace/wallet/wallet.component';
import { AdminWalletComponent } from 'src/app/feature-modules/administration/admin-wallet/admin-wallet.component';
import { MyToursComponent } from '../../feature-modules/marketplace/my-tours/my-tours.component';
import { SearchComponent } from '../../shared/search/search.component';
import { AdminCommentReportsComponent } from 'src/app/feature-modules/blog/comment-report-admin/comment-report-admin.component';
import { ClubDetailsComponent } from '../../feature-modules/stakeholders/club-details/club-details.component';
import { TourDistanceSearchComponent } from '../../feature-modules/marketplace/tour-distance-search/tour-distance-search.component';
import { UserProfileComponent } from 'src/app/feature-modules/stakeholders/user-profile/user-profile.component';
import { UserFollowsComponent } from 'src/app/feature-modules/stakeholders/user-follows/user-follows.component';
import { TourPlannerComponent } from '../../feature-modules/tour-authoring/tour-planner/tour-planner.component';
import { SocialEncounterMapComponent } from '../../feature-modules/encounters/social-encounter/social-encounter-map/social-encounter-map.component';
import { ActiveSocialEncounterComponent } from '../../feature-modules//encounters/social-encounter/active-social-encounter/active-social-encounter.component';
import { SocialEncounterFormComponent } from 'src/app/feature-modules/encounters/social-encounter/social-encounter-form/social-encounter-form.component';
import { ManageSocialEncountersComponent } from 'src/app/feature-modules/encounters/manage-social-encounters/manage-social-encounters.component';
import { TouristChallengeCreateComponent } from 'src/app/feature-modules/encounters/social-encounter/tourist-challenge-create/tourist-challenge-create.component';
import { LeaderboardComponent } from '../../feature-modules/encounters/leaderboard/leaderboard.component';
import { ClubFormComponent } from 'src/app/feature-modules/stakeholders/club-form/club-form.component';
import { BlogBookmarkedComponent } from '../../feature-modules/blog/blog-bookmarked/blog-bookmarked.component';
import { SavedToursComponent } from 'src/app/feature-modules/tour-authoring/published-tours/saved-tours/saved-tours.component';

const routes: Routes = [
  {path: '', redirectTo: '/home', pathMatch: 'full'},
  {path: 'home', component: HomeComponent},
  {path: 'login', component: LoginComponent},
  {path: 'register', component: RegistrationComponent},
  {path: 'preferences', component: PreferencesPageComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] }},
  {path: 'onboarding/preferences', redirectTo: '/preferences', pathMatch: 'full'},
  {path: 'notifications', component: NotificationsComponent, canActivate: [AuthGuard]},
  {path: 'facility', component: FacilityComponent, canActivate: [AuthGuard],},
  {
    path: 'tour-authoring',
    loadChildren: () => import('../../feature-modules/tour-authoring/tour-authoring.module').then(m => m.TourAuthoringModule),
    canActivate: [AuthGuard],
    data: { roles: ['author', 'tourist'] }
  },
  { path: 'stakeholders', loadChildren: () => import('../../feature-modules/stakeholders/stakeholders-module').then(m => m.StakeholdersModule) },
  { path: 'equipment', component: EquipmentComponent, canActivate: [AuthGuard] },
  { path: 'annual-awards', component: AnnualAwardsComponent, canActivate: [AuthGuard] },
  { path: 'clubs', component: ClubComponent, canActivate: [AuthGuard] },
  { path: 'club-form', component: ClubFormComponent, canActivate: [AuthGuard] }, 
  { path: 'club-form/:id', component: ClubFormComponent, canActivate: [AuthGuard] }, 
  { path: 'clubs/:id', component: ClubDetailsComponent, canActivate: [AuthGuard] },
  { path: 'blog', component: BlogListComponent, canActivate: [AuthGuard], },
  { path: 'blog/create', component: BlogCreationComponent, canActivate: [AuthGuard]},
  { path: 'blog/bookmarked', component: BlogBookmarkedComponent, canActivate: [AuthGuard],},
  { path: 'blog/:id', component: BlogDetailsComponent, canActivate: [AuthGuard], },
  { path: 'author-tours', component: TourComponent, canActivate: [AuthGuard] },
  { path: 'author-tours/form', component: TourFormComponent, canActivate: [AuthGuard] },
  { path: 'author-tours/form/:id', component: TourFormComponent, canActivate: [AuthGuard] },
  { path: 'author-tours/:id', component: AuthorTourDetailsComponent, canActivate: [AuthGuard] },
  { path: 'author-tours/problems/:tourId', component: AuthorProblemListComponent, canActivate: [AuthGuard] },
  { path: 'tour-planner', component: TourPlannerComponent, canActivate: [AuthGuard] },
  { path: 'tour-execution', loadChildren: () => import('../../feature-modules/tour-execution/tour-execution.module').then(m => m.TourExecutionModule) },
  { path: 'my-equipment', component: TouristEquipmentComponent, canActivate: [AuthGuard] },
  { path: 'monuments', component: MonumentsComponent, canActivate: [AuthGuard] },
  { path: 'monuments/:id', component: MonumentDetailsComponent, canActivate: [AuthGuard] },
  { path: 'manage-accounts', component: UsersListComponent, canActivate: [AuthGuard] },
  { path: 'monuments-map', component: MonumentsMapComponent, canActivate: [AuthGuard] },
  { path: 'tourist-map', component: TouristMapComponent, canActivate: [AuthGuard] },
  { path: 'problems', component: ProblemListComponent, canActivate: [AuthGuard] },
  { path: 'app-review', component: ReviewAppComponent, canActivate: [AuthGuard] },
  { path: 'app-review/admin', component: ReviewAppAdminComponent, canActivate: [AuthGuard] },
  { path: 'problems', component: ProblemListComponent, canActivate: [AuthGuard]},
  { path: 'admin-map', component: AdminMapComponent, canActivate: [AuthGuard] },
  { path: 'admin/problems', component: AdminProblemListComponent, canActivate: [AuthGuard] },
  { path: 'admin/requests', component: AdminRequestListComponent, canActivate: [AuthGuard] },
  { path: 'admin/requests/:id', component: AdminRequestDetailsComponent, canActivate: [AuthGuard] },
  { path: 'manage-challenges', component: ManageChallengesComponent, canActivate: [AuthGuard], data: { roles: ['administrator'] } },
  
  // Tourist Encounter Routes
  { path: 'encounters/profile', component: TouristProfileComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'encounters/available', component: TouristEncountersComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'encounters/create', component: TouristChallengeFormComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'encounters/hidden/:id', component: HiddenLocationEncounterComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'leaderboard', component: LeaderboardComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  // Admin Encounter Routes
  { path: 'admin/encounters/approvals', component: AdminChallengeApprovalComponent, canActivate: [AuthGuard], data: { roles: ['administrator'] } },
  
  { path: 'position-simulator', component: PositionSimulatorComponent, canActivate: [AuthGuard] },
  { path: 'position-simulator', component: PositionSimulatorComponent, canActivate: [AuthGuard] },
  { path: 'search', component: SearchComponent, canActivate: [AuthGuard] },
  { path: 'shopping-cart', component: ShoppingCartComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'wallet', component: WalletComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'available-tours', component: AvailableToursComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'my-tours', component: MyToursComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'tour-reviews', component: TourReviewsComponent, canActivate: [AuthGuard], data: { roles: ['tourist'] } },
  { path: 'quizzes', component: TouristQuizListComponent, canActivate: [AuthGuard] },
  { path: 'quizzes/:id/solve', component: TouristQuizSolveComponent, canActivate: [AuthGuard] },
  { path: 'position-simulator', component: PositionSimulatorComponent, canActivate: [AuthGuard] },
  { path: 'search-distance', component: TourDistanceSearchComponent, canActivate: [AuthGuard] },
  { path: 'published-tours', component: PublishedToursComponent },
  { path: 'published-tours/:id', component: TourDetailsComponent, canActivate: [AuthGuard] },
  { path: 'admin/problems', component: AdminProblemListComponent, canActivate: [AuthGuard] },
  { path: 'admin/wallet', component: AdminWalletComponent, canActivate: [AuthGuard] },
  { path: 'all-encounters',component: SocialEncounterMapComponent},
  { path: 'social-encounter/:id', component: ActiveSocialEncounterComponent },
  { path: 'administrator/social-encounters', component: SocialEncounterFormComponent, canActivate: [AuthGuard], data: { roles: ['administrator'] } },
  { path: 'admin/comment-reports', component: AdminCommentReportsComponent, canActivate: [AuthGuard]},
  { path: 'user-profile/:id', component: UserProfileComponent, canActivate: [AuthGuard] },
  { path: 'user-profile/:id/follows', component: UserFollowsComponent },
  { path: 'saved-tours', component: SavedToursComponent, canActivate: [AuthGuard] },
  { path: 'administrator/social-encounters/:id', component: SocialEncounterFormComponent, canActivate: [AuthGuard], data: { roles: ['administrator'] }},
  { path: 'tourist/create-challenge', component: TouristChallengeCreateComponent,canActivate: [AuthGuard], data: { role: 'tourist' } }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }

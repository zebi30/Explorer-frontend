import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './infrastructure/routing/app-routing.module';
import { AppComponent } from './app.component';
import { LayoutModule } from './feature-modules/layout/layout.module';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MaterialModule } from './infrastructure/material/material.module';
import { AdministrationModule } from './feature-modules/administration/administration.module';
import { BlogModule } from './feature-modules/blog/blog.module';
import { MarketplaceModule } from './feature-modules/marketplace/marketplace.module';
import { TourAuthoringModule } from './feature-modules/tour-authoring/tour-authoring.module';
import { TourExecutionModule } from './feature-modules/tour-execution/tour-execution.module';
import { StakeholdersModule } from './feature-modules/stakeholders/stakeholders-module';
import { AuthModule } from './infrastructure/auth/auth.module';
import { HTTP_INTERCEPTORS, HttpClientModule, HttpClient } from '@angular/common/http';
import { MarkdownModule } from 'ngx-markdown';
import { ProblemMessagingModule } from './feature-modules/problem-messaging/problem-messaging.module';
import { AdminCommentReportsComponent } from './feature-modules/blog/comment-report-admin/comment-report-admin.component';
import { EncountersModule } from './feature-modules/encounters/encounters.module';
import { UserMessagingModule } from './feature-modules/user-messaging/user-messaging.module';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { UserFollowsComponent } from './feature-modules/stakeholders/user-follows/user-follows.component';
import { JwtInterceptor } from './infrastructure/auth/jwt/jwt.interceptor';
import { SharedModule } from './shared/shared.module';
import { OnboardingModule } from './feature-modules/onboarding/onboarding.module';
import { PreferencesModule } from './feature-modules/preferences/preferences.module';

@NgModule({
  declarations: [
    AppComponent,
    UserFollowsComponent,
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    MaterialModule,
    AdministrationModule,
    BlogModule,
    MarketplaceModule,
    TourAuthoringModule,
    TourExecutionModule,
    StakeholdersModule,
    AuthModule,
    HttpClientModule,
    ProblemMessagingModule,
    EncountersModule,
    LayoutModule,
    MarkdownModule.forRoot({ loader: HttpClient }),
    UserMessagingModule,
    DragDropModule,
    SharedModule,
    AppRoutingModule,
    OnboardingModule,
    PreferencesModule,
    MarkdownModule.forRoot({ loader: HttpClient })
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: JwtInterceptor,
      multi: true,
    },],
  bootstrap: [AppComponent]
})
export class AppModule { }

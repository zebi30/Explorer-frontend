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
import { ApiInterceptor } from './infrastructure/http/api.interceptor';
import { MarkdownModule } from 'ngx-markdown';
import { ProblemMessagingModule } from './feature-modules/problem-messaging/problem-messaging.module';
import { AdminCommentReportsComponent } from './feature-modules/blog/comment-report-admin/comment-report-admin.component';
import { EncountersModule } from './feature-modules/encounters/encounters.module';
import { OnboardingModule } from './feature-modules/onboarding/onboarding.module';
import { PreferencesModule } from './feature-modules/preferences/preferences.module';

@NgModule({
  declarations: [
    AppComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    LayoutModule,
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
    OnboardingModule,
    PreferencesModule,
    MarkdownModule.forRoot({ loader: HttpClient })
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ApiInterceptor,
      multi: true,
    },
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }

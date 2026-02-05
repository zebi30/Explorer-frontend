import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EquipmentFormComponent } from './equipment-form/equipment-form.component';
import { EquipmentComponent } from './equipment/equipment.component';
import { MaterialModule } from '../../infrastructure/material/material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { FacilityComponent } from './facility/facility.component';
import { FacilityFormComponent } from './facility-form/facility-form.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { AnnualAwardsComponent } from './annual-awards/annual-awards.component';
import { AnnualAwardsFormComponent } from './annual-awards-form/annual-awards-form.component';
import { MatSelectModule } from '@angular/material/select';
import { MatNativeDateModule, MatOptionModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { FormsModule} from '@angular/forms';
import { MonumentsComponent } from './monuments/monuments.component';
import { MonumentDetailsComponent } from './monuments/monument-details/monument-details.component';
import { EditMonumentComponent } from './edit-monuments/edit-monument.component';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule } from '@angular/material/dialog';
import { MonumentsMapComponent } from './monuments/monuments-map/monuments-map.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { AdminMapComponent } from './admin-map/admin-map.component';
import { AdminProblemListComponent } from './admin-problem-list/admin-problem-list.component';
import { AdminWalletComponent } from './admin-wallet/admin-wallet.component';
import { AdminRequestListComponent } from './admin-request-list/admin-request-list.component';
import { AdminRequestDetailsComponent } from './admin-request-details/admin-request-details.component';
import { RejectDialogComponent } from './admin-request-details/reject-dialog/reject-dialog.component';

@NgModule({
  declarations: [
    EquipmentFormComponent,
    EquipmentComponent,
    FacilityComponent,
    FacilityFormComponent,
    ConfirmDialogComponent,
    AnnualAwardsComponent,
    AnnualAwardsFormComponent,
    MonumentsComponent,
    MonumentDetailsComponent,
    EditMonumentComponent,
    MonumentsMapComponent,
    AdminMapComponent,
    AdminProblemListComponent,
    AdminWalletComponent,
    AdminRequestListComponent,
    AdminRequestDetailsComponent,
    RejectDialogComponent
  ],
  imports: [
    CommonModule,
    MaterialModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatOptionModule,
    MatDatepickerModule,
    MatNativeDateModule,
    FormsModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    MatSelectModule,
    MatOptionModule,
    MatCardModule,
    MatDialogModule,
    SharedModule
  ],
  exports: [
    EquipmentComponent,
    EquipmentFormComponent,
    AnnualAwardsComponent,
    AdminMapComponent,
    AdminProblemListComponent,
    AdminRequestListComponent,
    AdminRequestDetailsComponent
  ]
})
export class AdministrationModule { }

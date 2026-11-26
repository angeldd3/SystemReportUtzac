import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';
import { SharedModule } from '../shared/shared/shared-module';

import { AdminReportsPageRoutingModule } from './admin-reports-routing.module';

import { AdminReportsPage } from './admin-reports.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    SharedModule,
    AdminReportsPageRoutingModule
  ],
  declarations: [AdminReportsPage]
})
export class AdminReportsPageModule {}

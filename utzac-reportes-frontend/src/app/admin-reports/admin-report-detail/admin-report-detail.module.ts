import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared/shared-module';

import { IonicModule } from '@ionic/angular';

import { AdminReportDetailPageRoutingModule } from './admin-report-detail-routing.module';

import { AdminReportDetailPage } from './admin-report-detail.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    SharedModule,
    AdminReportDetailPageRoutingModule
  ],
  declarations: [AdminReportDetailPage]
})
export class AdminReportDetailPageModule {}

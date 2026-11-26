import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';
import { SharedModule } from '../../shared/shared/shared-module';

import { TechnicianReportDetailPageRoutingModule } from './technician-report-detail-routing.module';

import { TechnicianReportDetailPage } from './technician-report-detail.page';

@NgModule({
  imports: [
    SharedModule,
    CommonModule,
    FormsModule,
    IonicModule,
    TechnicianReportDetailPageRoutingModule
  ],
  declarations: [TechnicianReportDetailPage]
})
export class TechnicianReportDetailPageModule {}

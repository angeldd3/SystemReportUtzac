import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { TechnicianReportsPageRoutingModule } from './technician-reports-routing.module';

import { TechnicianReportsPage } from './technician-reports.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TechnicianReportsPageRoutingModule
  ],
  declarations: [TechnicianReportsPage]
})
export class TechnicianReportsPageModule {}

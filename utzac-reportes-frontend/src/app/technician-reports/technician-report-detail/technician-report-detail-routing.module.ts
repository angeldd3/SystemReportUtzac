import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { TechnicianReportDetailPage } from './technician-report-detail.page';

const routes: Routes = [
  {
    path: '',
    component: TechnicianReportDetailPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TechnicianReportDetailPageRoutingModule {}

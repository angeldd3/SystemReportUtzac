import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AdminReportDetailPage } from './admin-report-detail.page';

const routes: Routes = [
  {
    path: '',
    component: AdminReportDetailPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminReportDetailPageRoutingModule {}

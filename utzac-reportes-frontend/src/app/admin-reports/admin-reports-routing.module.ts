import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AdminReportsPage } from './admin-reports.page';

const routes: Routes = [
  {
    path: '',
    component: AdminReportsPage
  },  {
    path: 'admin-report-detail',
    loadChildren: () => import('./admin-report-detail/admin-report-detail.module').then( m => m.AdminReportDetailPageModule)
  }

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminReportsPageRoutingModule {}

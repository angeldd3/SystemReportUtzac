import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { TechnicianReportsPage } from './technician-reports.page';

const routes: Routes = [
  {
    path: '',
    component: TechnicianReportsPage
  },  {
    path: 'technician-report-detail',
    loadChildren: () => import('./technician-report-detail/technician-report-detail.module').then( m => m.TechnicianReportDetailPageModule)
  },
  {
    path: 'technician-report-detail',
    loadChildren: () => import('./technician-report-detail/technician-report-detail.module').then( m => m.TechnicianReportDetailPageModule)
  }

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TechnicianReportsPageRoutingModule {}

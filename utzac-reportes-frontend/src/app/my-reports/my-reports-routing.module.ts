import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { MyReportsPage } from './my-reports.page';
import { FormsModule } from '@angular/forms';

const routes: Routes = [
  {
    path: '',
    component: MyReportsPage
  },
  {
    path: 'report-detail/:documentId',
    loadChildren: () => import('./report-detail/report-detail.module').then( m => m.ReportDetailPageModule)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes), FormsModule,],
  exports: [RouterModule],
})
export class MyReportsPageRoutingModule {}
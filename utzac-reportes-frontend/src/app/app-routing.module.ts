import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadChildren: () => import('./login/login.module').then(m => m.LoginPageModule),
  },
  {
    path: 'tabs',
    loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule),
    canActivate: [AuthGuard],
  },
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.module').then( m => m.AdminPageModule)
  },
  {
    path: 'admin-reports',
    loadChildren: () => import('./admin-reports/admin-reports.module').then( m => m.AdminReportsPageModule)
  },
  {
    path: 'tecnico',
    loadChildren: () => import('./tecnico/tecnico.module').then( m => m.TecnicoPageModule)
  },
  {
    path: 'technician-reports',
    loadChildren: () => import('./technician-reports/technician-reports.module').then( m => m.TechnicianReportsPageModule)
  },
  {
    path: 'technician-report-detail',
    loadChildren: () => import('./technician-reports/technician-report-detail/technician-report-detail.module').then( m => m.TechnicianReportDetailPageModule)
  },



];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
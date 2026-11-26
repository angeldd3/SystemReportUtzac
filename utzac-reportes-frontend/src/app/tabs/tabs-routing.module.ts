import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: '',
    component: TabsPage
  },
  {
    path: 'dashboard',
    loadChildren: () =>
      import('../dashboard/dashboard.module').then(m => m.DashboardPageModule),
  },
  {
    path: 'admin',
    loadChildren: () =>
      import('../admin/admin.module').then(m => m.AdminPageModule),
  },
  {
    path: 'new-report',
    loadChildren: () =>
      import('../new-report/new-report.module').then(m => m.NewReportPageModule),
  },
  {
    path: 'profile',
    loadChildren: () =>
      import('../profile/profile.module').then(
        m => m.ProfilePageModule
      ),
  },
  {
    path: 'my-reports',
    children: [
      {
        path: '',
        loadChildren: () =>
          import('../my-reports/my-reports.module').then(m => m.MyReportsPageModule),
      },
      {
        path: 'report-detail/:documentId',
        loadChildren: () =>
          import('../my-reports/report-detail/report-detail.module').then(
            m => m.ReportDetailPageModule
          ),
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('../profile/profile.module').then(m => m.ProfilePageModule),
      },
      {
        path: '',
        redirectTo: '/tabs/dashboard',
        pathMatch: 'full',
      },
    ],
  },

  {
    path: 'admin-reports',
    children: [
      {
        path: '',
        loadChildren: () =>
          import('../admin-reports/admin-reports.module').then(m => m.AdminReportsPageModule),
      },
      {
        path: 'admin-report-detail/:documentId',
        loadChildren: () =>
          import('../admin-reports/admin-report-detail/admin-report-detail.module').then(
            m => m.AdminReportDetailPageModule
          ),
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('../profile/profile.module').then(m => m.ProfilePageModule),
      },
      {
        path: '',
        redirectTo: '/tabs/admin',
        pathMatch: 'full',
      },
    ],
  },

  {
    path: 'tecnico',
    loadChildren: () => import('../tecnico/tecnico.module').then(m => m.TecnicoPageModule)
  },

  {
    path: 'technician-reports',
    children: [
      {
        path: '',
        loadChildren: () =>
          import('../technician-reports/technician-reports.module').then(m => m.TechnicianReportsPageModule),
      },
      {
        path: 'technician-report-detail/:documentId',
        loadChildren: () =>
          import('../technician-reports/technician-report-detail/technician-report-detail.module').then(
            m => m.TechnicianReportDetailPageModule
          ),
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('../profile/profile.module').then(m => m.ProfilePageModule),
      },
      {
        path: '',
        redirectTo: '/tabs/tecnico',
        pathMatch: 'full',
      },
    ],
  },

  // Apartados de Soporte Técnico (Técnico y Administrador)
  {
    path: 'inspeccion',
    loadChildren: () =>
      import('../soporte/inspeccion/inspeccion.module').then(m => m.InspeccionPageModule),
  },

  {
    path: 'manage-departments',
    loadChildren: () =>
      import(
        '../admin/manage-departments/manage-departments.module'
      ).then(
        m => m.ManageDepartmentsPageModule
      ),
  },
  {
    path: 'manage-buildings',
    loadChildren: () =>
      import(
        '../admin/manage-buildings/manage-buildings.module'
      ).then(
        m => m.ManageBuildingsPageModule
      ),
  },
  {
    path: 'manage-request-types',
    loadChildren: () =>
      import(
        '../admin/manage-request-types/manage-request-types.module'
      ).then(
        m => m.ManageRequestTypesPageModule
      ),
  },
  {
    path: 'manage-users',
    loadChildren: () =>
      import(
        '../admin/manage-users/manage-users.module'
      ).then(
        m => m.ManageUsersPageModule
      ),
  },

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TabsPageRoutingModule { }
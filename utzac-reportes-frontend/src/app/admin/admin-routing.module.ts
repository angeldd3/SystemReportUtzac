import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AdminPage } from './admin.page';

const routes: Routes = [
  {
    path: '',
    component: AdminPage
  },  {
    path: 'manage-departments',
    loadChildren: () => import('./manage-departments/manage-departments.module').then( m => m.ManageDepartmentsPageModule)
  },
  {
    path: 'manage-buildings',
    loadChildren: () => import('./manage-buildings/manage-buildings.module').then( m => m.ManageBuildingsPageModule)
  },
  {
    path: 'manage-request-types',
    loadChildren: () => import('./manage-request-types/manage-request-types.module').then( m => m.ManageRequestTypesPageModule)
  },
  {
    path: 'manage-users',
    loadChildren: () => import('./manage-users/manage-users.module').then( m => m.ManageUsersPageModule)
  }

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminPageRoutingModule {}

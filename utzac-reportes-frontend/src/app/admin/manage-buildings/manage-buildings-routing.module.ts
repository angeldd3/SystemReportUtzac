import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ManageBuildingsPage } from './manage-buildings.page';

const routes: Routes = [
  {
    path: '',
    component: ManageBuildingsPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ManageBuildingsPageRoutingModule {}

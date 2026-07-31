import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ManageBuildingsPageRoutingModule } from './manage-buildings-routing.module';

import { ManageBuildingsPage } from './manage-buildings.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ManageBuildingsPageRoutingModule
  ],
  declarations: [ManageBuildingsPage]
})
export class ManageBuildingsPageModule {}

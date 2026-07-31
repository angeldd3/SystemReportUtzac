import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ManageRequestTypesPageRoutingModule } from './manage-request-types-routing.module';

import { ManageRequestTypesPage } from './manage-request-types.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ManageRequestTypesPageRoutingModule
  ],
  declarations: [ManageRequestTypesPage]
})
export class ManageRequestTypesPageModule {}

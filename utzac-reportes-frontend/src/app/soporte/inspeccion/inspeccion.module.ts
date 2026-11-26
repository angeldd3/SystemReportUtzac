import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { SharedModule } from '../../shared/shared/shared-module';
import { RouterModule, Routes } from '@angular/router';

import { InspeccionListPage } from './inspeccion-list.page';
import { InspeccionFormPage } from './inspeccion-form.page';

const routes: Routes = [
  { path: '', component: InspeccionListPage },
  { path: 'nueva', component: InspeccionFormPage },
  { path: ':documentId', component: InspeccionFormPage },
];

@NgModule({
  imports: [
    SharedModule,CommonModule, FormsModule, IonicModule, RouterModule.forChild(routes)],
  declarations: [InspeccionListPage, InspeccionFormPage],
})
export class InspeccionPageModule {}

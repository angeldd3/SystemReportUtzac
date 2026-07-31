import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { TechnicianPickerComponent } from '../technician-picker/technician-picker.component';


import { LogoutButtonComponent } from '../logout-button/logout-button.component';

@NgModule({
  declarations: [LogoutButtonComponent, TechnicianPickerComponent],
  imports: [CommonModule, IonicModule],
  exports: [LogoutButtonComponent, TechnicianPickerComponent],
})
export class SharedModule {}
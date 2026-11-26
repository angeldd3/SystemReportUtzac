import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { TechnicianPickerComponent } from '../technician-picker/technician-picker.component';


import { LogoutButtonComponent } from '../logout-button/logout-button.component';
import { ThemeSwitchComponent } from '../theme-switch/theme-switch.component';
import { StatusChipComponent } from '../status-chip/status-chip.component';
import { SealRingComponent } from '../seal-ring/seal-ring.component';
import { ReportTrackComponent } from '../report-track/report-track.component';

@NgModule({
  declarations: [LogoutButtonComponent, TechnicianPickerComponent, ThemeSwitchComponent, StatusChipComponent, SealRingComponent, ReportTrackComponent],
  imports: [CommonModule, IonicModule],
  exports: [LogoutButtonComponent, TechnicianPickerComponent, ThemeSwitchComponent, StatusChipComponent, SealRingComponent, ReportTrackComponent],
})
export class SharedModule {}
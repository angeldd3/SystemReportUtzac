import { Component, Input } from '@angular/core';
import { ThemeMode, ThemeService } from '../../service/theme.service';

@Component({
  selector: 'app-theme-switch',
  templateUrl: './theme-switch.component.html',
  styleUrls: ['./theme-switch.component.scss'],
  standalone: false,
})
export class ThemeSwitchComponent {
  @Input() compact = false;
  /** Versión para el marco verde (barra lateral). */
  @Input() onFrame = false;

  readonly options: { value: ThemeMode; label: string; icon: string }[] = [
    { value: 'system', label: 'Sistema', icon: 'contrast-outline' },
    { value: 'light', label: 'Claro', icon: 'sunny-outline' },
    { value: 'dark', label: 'Oscuro', icon: 'moon-outline' },
  ];

  constructor(public theme: ThemeService) {}

  select(mode: ThemeMode, event: Event): void {
    event.stopPropagation();
    this.theme.setMode(mode);
  }
}

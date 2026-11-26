import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ReportStatus } from '../../models/failure-report.model';

const MAP: Record<ReportStatus, { label: string; tone: string }> = {
  Pendiente_Asignacion: { label: 'Sin asignar', tone: 'asig' },
  En_Proceso: { label: 'En proceso', tone: 'proc' },
  Pendiente: { label: 'Pendiente', tone: 'pend' },
  Resuelto: { label: 'Resuelto', tone: 'res' },
};

/** Etiqueta de estado de un reporte, con el color de su estado. */
@Component({
  selector: 'app-status-chip',
  template: `<span class="chip chip--{{ info.tone }}">{{ info.label }}</span>`,
  styleUrls: ['./status-chip.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class StatusChipComponent {
  @Input() estado: ReportStatus | string | null | undefined;

  get info() {
    return MAP[this.estado as ReportStatus] ?? { label: String(this.estado ?? ''), tone: 'asig' };
  }
}

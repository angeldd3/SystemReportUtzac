import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FailureReport } from '../../models/failure-report.model';

interface Step {
  label: string;
  detail: string;
  state: 'done' | 'current' | 'blocked' | 'todo';
}

/**
 * Trayecto del reporte: registro → asignación → atención →
 * resuelto → validado, con el paso actual resaltado.
 */
@Component({
  selector: 'app-report-track',
  templateUrl: './report-track.component.html',
  styleUrls: ['./report-track.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class ReportTrackComponent {
  @Input() report: FailureReport | null = null;

  get steps(): Step[] {
    const r = this.report;
    if (!r) return [];
    const e = r.estado;
    const asignado = !!r.tecnico_asignado || e !== 'Pendiente_Asignacion';
    // La atención se da por terminada al resolver (o al detenerse en Pendiente).
    const atendido = e === 'Pendiente' || e === 'Resuelto';
    const resuelto = e === 'Resuelto';
    const validado = !!r.validacion_usuario;

    const done = [true, asignado, atendido, resuelto, validado];
    const firstOpen = done.indexOf(false);

    const fmt = (iso?: string | null) =>
      iso ? new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '';

    const steps: Step[] = [
      { label: 'Registro', detail: fmt(r.fecha_hora), state: 'done' },
      { label: 'Asignado', detail: r.tecnico_asignado?.username ?? 'Sin técnico', state: 'todo' },
      { label: 'Atención', detail: e === 'Pendiente' ? 'En espera' : '', state: 'todo' },
      { label: 'Resuelto', detail: '', state: 'todo' },
      { label: 'Validado', detail: validado ? fmt(r.fecha_validacion) : '', state: 'todo' },
    ];

    steps.forEach((s, i) => {
      if (done[i]) s.state = 'done';
      else if (i === firstOpen) s.state = 'current';
    });
    // "Pendiente": la atención se detuvo (falta material o algo externo)
    if (e === 'Pendiente') steps[3].state = 'blocked';
    if (e === 'Pendiente') steps[2].state = 'done';
    return steps;
  }

  trackLabel(i: number): string {
    return this.steps[i]?.label ?? '';
  }
}

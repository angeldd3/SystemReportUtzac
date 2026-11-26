import { DIAS, DetalleServicio, EstadoDia } from '../../models/soporte.model';

// Lunes de la semana de una fecha (YYYY-MM-DD).
export function mondayOf(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();                 // 0 domingo … 6 sábado
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  return toIsoDate(d);
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function weekLabel(fecha: string): string {
  const start = parseIsoDate(fecha);
  const end = new Date(start);
  end.setDate(end.getDate() + 4);
  const mes = (d: Date) => d.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '');
  // "23–27 nov 2026", o "30 nov – 4 dic 2026" si la semana cruza de mes
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()}–${end.getDate()} ${mes(end)} ${end.getFullYear()}`
    : `${start.getDate()} ${mes(start)} – ${end.getDate()} ${mes(end)} ${end.getFullYear()}`;
}

export function countEstado(detalle: DetalleServicio[], estado: EstadoDia): number {
  return detalle.reduce(
    (total, row) => total + DIAS.filter(d => row[d.key] === estado).length,
    0
  );
}

import { AppUser } from './failure-report.model';

// ============================================
// SOPORTE.MODEL.TS
//
// Modelos de los formatos del Departamento de
// Soporte Técnico:
//
//   - Bitácora "SOPORTE TÉCNICO" (se genera con los
//     reportes de falla atendidos por el técnico)
//   - Inspección semanal (inspeccion-semanal)
// ============================================

export type MedioSolicitud = 'Reporte_Falla' | 'Telefonico' | 'Verbal';

export const MEDIOS_SOLICITUD: { value: MedioSolicitud; label: string }[] = [
  { value: 'Reporte_Falla', label: 'Reporte de falla' },
  { value: 'Telefonico', label: 'Telefónico' },
  { value: 'Verbal', label: 'Verbal' },
];

// Renglón del formato SOPORTE TÉCNICO. Se arma a partir
// de los reportes de falla atendidos por el técnico.
export interface BitacoraRow {
  numero: number;
  fecha: string;                 // ISO
  solicitante: string;
  departamento: string;
  servicio: string;
  medio: MedioSolicitud;
  conforme: boolean;
}

// --------------------------------------------
// Inspección semanal
// --------------------------------------------
export type EstadoDia = 'OK' | 'Falla' | 'No_aplica';

export const DIAS: { key: DiaKey; label: string; short: string }[] = [
  { key: 'lunes', label: 'Lunes', short: 'L' },
  { key: 'martes', label: 'Martes', short: 'M' },
  { key: 'miercoles', label: 'Miércoles', short: 'Mi' },
  { key: 'jueves', label: 'Jueves', short: 'J' },
  { key: 'viernes', label: 'Viernes', short: 'V' },
];

export type DiaKey = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes';

export interface DetalleServicio {
  id?: number;
  numero: number;
  actividad: string;
  lunes?: EstadoDia | null;
  martes?: EstadoDia | null;
  miercoles?: EstadoDia | null;
  jueves?: EstadoDia | null;
  viernes?: EstadoDia | null;
  observaciones?: string | null;
}

export interface InspeccionSemanal {
  id: number;
  documentId: string;
  fecha_inspeccion: string;            // lunes de la semana (YYYY-MM-DD)
  realizado_por?: AppUser | null;
  realizado_por_nombre?: string | null;
  cargo?: string | null;
  firmado?: boolean;
  detalle: DetalleServicio[];
  updatedAt?: string;
}

export interface InspeccionPayload {
  fecha_inspeccion: string;
  realizado_por_nombre?: string | null;
  cargo?: string | null;
  detalle: DetalleServicio[];
}

export interface ServicioCatalogo {
  id: number;
  documentId: string;
  numero: number;
  actividad: string;
  activo: boolean;
}

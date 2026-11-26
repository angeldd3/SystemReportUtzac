import { FailureReport } from '../models/failure-report.model';

// ============================================
// REPORT-LIST.UTILS.TS
//
// Funciones compartidas por las tres pantallas de
// "Mis reportes" (Usuario, Técnico y Administrador).
// ============================================

// Filtra por el texto del buscador (folio,
// descripción, edificio, departamento o técnico).
export function matchesSearch(report: FailureReport, term: string): boolean {
  const query = (term || '').trim().toLowerCase();
  if (!query) return true;

  return [
    report.folio,
    report.descripcion_falla,
    report.edificio?.nombre,
    report.edificio?.clave,
    report.departamento?.nombre,
    report.tecnico_asignado?.username,
    report.reportante?.username,
  ]
    .filter(Boolean)
    .some(value => String(value).toLowerCase().includes(query));
}

// Texto del filtro activo para el encabezado del PDF.
export function filterLabel(selectedFilter: string, searchTerm: string): string {
  const labels: Record<string, string> = {
    todos: 'Todos',
    pendientes_asignacion: 'Pendientes de asignación',
    pendientes: 'Pendientes',
    proceso: 'En proceso',
    resueltos: 'Resueltos',
  };

  const base = labels[selectedFilter] ?? 'Todos';
  const term = (searchTerm || '').trim();
  return term ? `${base} · búsqueda "${term}"` : base;
}

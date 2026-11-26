// ============================================
// FAILURE-REPORT.MODEL.TS
//
// Interfaces que reflejan el content-type
// "reporte-falla" de Strapi 5.
//
// Strapi 5 ya NO envuelve cada entidad en
// { id, attributes: {...} } como Strapi 4.
// Ahora los campos van directo en el objeto,
// junto con "id" (numérico, interno) y
// "documentId" (string, el que se usa en la URL
// para GET/PUT/DELETE de un registro específico).
// ============================================

// Mismos enums que el schema de Strapi
export type AssetType = 'Instalaciones' | 'Mobiliario' | 'Equipo';

export type ReportStatus =
  | 'Pendiente_Asignacion'
  | 'En_Proceso'
  | 'Pendiente'
  | 'Resuelto';

// --------------------------------------------
// Entidades relacionadas (versión resumida;
// Strapi las devuelve con sus propios campos,
// aquí solo defino lo mínimo que la app necesita
// mostrar en pantalla)
// --------------------------------------------
export interface Building {
  id: number;
  documentId: string;
  nombre?: string;
  clave?: string;
}

export interface Department {
  id: number;
  documentId: string;
  nombre?: string;
}

export interface RequestType {
  id: number;
  documentId: string;
  nombre?: string;
}

export interface AppUser {
  id: number;
  documentId: string;
  username?: string;
  email?: string;
}

// --------------------------------------------
// Entidad principal: Reporte de Falla
// Esto es lo que Strapi devuelve en GET
// (un registro ya "aplanado", con relaciones
// pobladas si se usó ?populate=*)
// --------------------------------------------
export interface FailureReport {
  id: number;
  documentId: string;
  folio: string;
  fecha_hora: string; // ISO datetime
  tipo_activo: AssetType;
  descripcion_activo?: string | null;   // qué es: "Computadora de escritorio", "Silla"...
  especificaciones_equipo?: string | null;
  descripcion_falla: string;
  diagnostico_tecnico?: string | null;
  material_requerido?: string | null;
  ciclo_pendiente_completado: boolean;
  validacion_usuario: boolean;
  fecha_validacion?: string | null;
  estado: ReportStatus;

  // Relaciones, pobladas solo si se pidió populate
  reportante?: AppUser;
  edificio?: Building;
  departamento?: Department;
  tipo_solicitud?: RequestType;
  tecnico_asignado?: AppUser;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
}

// --------------------------------------------
// Payload para CREAR (POST)
// Las relaciones se mandan con "connect" y un
// array de documentId, tal como en tus ejemplos
// --------------------------------------------
export interface CreateFailureReportPayload {
  folio: string;
  fecha_hora: string;
  tipo_activo: AssetType;
  descripcion_activo?: string;
  especificaciones_equipo?: string;
  descripcion_falla: string;
  diagnostico_tecnico?: string;
  material_requerido?: string;
  validacion_usuario?: boolean;
  fecha_validacion?: string | null;
  estado?: ReportStatus; // tiene default en Strapi, por eso es opcional aquí

  reportante?: { connect: string[] };
  edificio?: { connect: string[] };
  departamento?: { connect: string[] };
  tipo_solicitud: { connect: string[] }; // requerido según tu schema
  tecnico_asignado?: { connect: string[] };
}

// --------------------------------------------
// Payload para ACTUALIZAR (PUT)
// Todo opcional: en PUT solo se manda lo que
// cambia, tal como indicaste
// --------------------------------------------
export type UpdateFailureReportPayload = Partial<CreateFailureReportPayload>;

// --------------------------------------------
// Envoltura estándar de respuesta de Strapi
// para un solo registro: GET /:id, POST, PUT
// --------------------------------------------
export interface StrapiSingleResponse<T> {
  data: T;
  meta: Record<string, unknown>;
}

// --------------------------------------------
// Envoltura estándar de respuesta de Strapi
// para una colección: GET /reporte-fallas
// --------------------------------------------
export interface StrapiCollectionResponse<T> {
  data: T[];
  meta: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

// --------------------------------------------
// Parámetros opcionales de consulta para el
// listado (filtros, paginación, populate)
// --------------------------------------------
export interface FailureReportQueryParams {
  populate?: string; // ej. '*' o 'edificio,departamento,tipo_solicitud'
  filters?: {
    estado?: ReportStatus;
    reportante?: string; // documentId del usuario reportante
    [key: string]: unknown;
  };
  page?: number;
  pageSize?: number;
  sort?: string; // ej. 'fecha_hora:desc'
}
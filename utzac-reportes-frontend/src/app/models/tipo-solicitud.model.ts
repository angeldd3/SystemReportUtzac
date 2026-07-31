// ============================================
// TIPO-SOLICITUD.MODEL.TS
//
// Interfaces para el Collection Type
// "tipo-solicitud" de Strapi 5.
//
// Endpoints:
//
//   GET    /api/tipo-solicitudes
//   POST   /api/tipo-solicitudes
//   GET    /api/tipo-solicitudes/:documentId
//   PUT    /api/tipo-solicitudes/:documentId
//   DELETE /api/tipo-solicitudes/:documentId
//
// Importante:
// Las rutas individuales utilizan documentId,
// no el id numérico interno.
// ============================================

// --------------------------------------------
// Entidad TipoSolicitud
// --------------------------------------------
export interface TipoSolicitud {
  id: number;
  documentId: string;

  nombre: string;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
}

// --------------------------------------------
// Payload para crear un tipo de solicitud
//
// POST /api/tipo-solicitudes
//
// El campo nombre es obligatorio y único.
//
// El servicio envolverá el payload dentro de:
//
// {
//   data: payload
// }
// --------------------------------------------
export interface CreateTipoSolicitudPayload {
  nombre: string;
}

// --------------------------------------------
// Payload para actualizar un tipo de solicitud
//
// PUT /api/tipo-solicitudes/:documentId
//
// Todos los campos son opcionales porque Strapi
// permite realizar actualizaciones parciales.
// --------------------------------------------
export type UpdateTipoSolicitudPayload =
  Partial<CreateTipoSolicitudPayload>;

// --------------------------------------------
// Filtros disponibles
// --------------------------------------------
export interface TipoSolicitudFilters {

  // Coincidencia exacta:
  //
  // filters[nombre][$eq]=Mantenimiento
  nombre?: string;

  // Búsqueda parcial sin distinguir mayúsculas:
  //
  // filters[nombre][$containsi]=mante
  nombreContains?: string;
}

// --------------------------------------------
// Parámetros opcionales para obtener la lista
// --------------------------------------------
export interface TipoSolicitudQueryParams {
  filters?: TipoSolicitudFilters;

  page?: number;
  pageSize?: number;

  // Ejemplos:
  //
  // nombre:asc
  // nombre:desc
  // createdAt:desc
  sort?: string;
}

// --------------------------------------------
// Información de paginación de Strapi
// --------------------------------------------
export interface TipoSolicitudPagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

// --------------------------------------------
// Metadatos de respuesta de colección
// --------------------------------------------
export interface TipoSolicitudCollectionMeta {
  pagination: TipoSolicitudPagination;
}

// --------------------------------------------
// Respuesta de un solo documento
//
// {
//   data: TipoSolicitud,
//   meta: {}
// }
// --------------------------------------------
export interface TipoSolicitudSingleResponse {
  data: TipoSolicitud;
  meta?: Record<string, unknown>;
}

// --------------------------------------------
// Respuesta de una colección
//
// {
//   data: TipoSolicitud[],
//   meta: {
//     pagination: ...
//   }
// }
// --------------------------------------------
export interface TipoSolicitudCollectionResponse {
  data: TipoSolicitud[];
  meta: TipoSolicitudCollectionMeta;
}
// ============================================
// EDIFICIO.MODEL.TS
//
// Interfaces para el Collection Type
// "edificio" de Strapi 5.
//
// Endpoints:
//
//   GET    /api/edificios
//   POST   /api/edificios
//   GET    /api/edificios/:documentId
//   PUT    /api/edificios/:documentId
//   DELETE /api/edificios/:documentId
//
// Las rutas individuales utilizan documentId,
// no el id numérico interno.
// ============================================

// --------------------------------------------
// Entidad Edificio
// --------------------------------------------
export interface Edificio {
  id: number;
  documentId: string;

  clave: string;
  nombre: string;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
}

// --------------------------------------------
// Payload para crear un edificio
//
// POST /api/edificios
//
// Ambos campos son obligatorios.
// El servicio lo envolverá en:
//
// {
//   data: payload
// }
// --------------------------------------------
export interface CreateEdificioPayload {
  clave: string;
  nombre: string;
}

// --------------------------------------------
// Payload para actualizar un edificio
//
// PUT /api/edificios/:documentId
//
// Todos los campos son opcionales porque
// Strapi permite actualizaciones parciales.
// --------------------------------------------
export type UpdateEdificioPayload =
  Partial<CreateEdificioPayload>;

// --------------------------------------------
// Filtros disponibles
// --------------------------------------------
export interface EdificioFilters {
  // Coincidencia exacta
  clave?: string;
  nombre?: string;

  // Búsqueda parcial sin distinguir mayúsculas
  claveContains?: string;
  nombreContains?: string;
}

// --------------------------------------------
// Parámetros opcionales de consulta
// --------------------------------------------
export interface EdificioQueryParams {
  filters?: EdificioFilters;

  page?: number;
  pageSize?: number;

  // Ejemplos:
  // nombre:asc
  // nombre:desc
  // clave:asc
  // createdAt:desc
  sort?: string;
}

// --------------------------------------------
// Paginación de Strapi
// --------------------------------------------
export interface EdificioPagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export interface EdificioCollectionMeta {
  pagination: EdificioPagination;
}

// --------------------------------------------
// Respuesta de un solo edificio
//
// {
//   data: Edificio,
//   meta: {}
// }
// --------------------------------------------
export interface EdificioSingleResponse {
  data: Edificio;
  meta?: Record<string, unknown>;
}

// --------------------------------------------
// Respuesta de una colección
//
// {
//   data: Edificio[],
//   meta: {
//     pagination: ...
//   }
// }
// --------------------------------------------
export interface EdificioCollectionResponse {
  data: Edificio[];
  meta: EdificioCollectionMeta;
}
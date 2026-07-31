// ============================================
// DEPARTAMENTO.MODEL.TS
//
// Interfaces para el Collection Type
// "departamento" de Strapi 5.
//
// Endpoints:
//
//   GET    /api/departamentos
//   POST   /api/departamentos
//   GET    /api/departamentos/:documentId
//   PUT    /api/departamentos/:documentId
//   DELETE /api/departamentos/:documentId
//
// En Strapi 5, las rutas de documentos utilizan
// documentId en lugar del id numérico.
// ============================================

// --------------------------------------------
// Entidad Departamento
// --------------------------------------------
export interface Departamento {
  id: number;
  documentId: string;

  nombre: string;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
}

// --------------------------------------------
// Payload para crear un departamento
//
// POST /api/departamentos
//
// El servicio lo envolverá dentro de:
//
// {
//   data: payload
// }
// --------------------------------------------
export interface CreateDepartamentoPayload {
  nombre: string;
}

// --------------------------------------------
// Payload para actualizar un departamento
//
// PUT /api/departamentos/:documentId
//
// Partial permite enviar únicamente los campos
// que necesitan modificarse.
// --------------------------------------------
export type UpdateDepartamentoPayload =
  Partial<CreateDepartamentoPayload>;

// --------------------------------------------
// Filtros admitidos por el servicio
// --------------------------------------------
export interface DepartamentoFilters {
  nombre?: string;
  nombreContains?: string;
}

// --------------------------------------------
// Parámetros opcionales para consultar la lista
// --------------------------------------------
export interface DepartamentoQueryParams {
  filters?: DepartamentoFilters;

  page?: number;
  pageSize?: number;

  // Ejemplos:
  // nombre:asc
  // nombre:desc
  // createdAt:desc
  sort?: string;
}

// --------------------------------------------
// Metadatos de paginación de Strapi
// --------------------------------------------
export interface DepartamentoPagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export interface DepartamentoCollectionMeta {
  pagination: DepartamentoPagination;
}

// --------------------------------------------
// Respuesta de un solo documento
//
// {
//   data: Departamento,
//   meta: {}
// }
// --------------------------------------------
export interface DepartamentoSingleResponse {
  data: Departamento;
  meta?: Record<string, unknown>;
}

// --------------------------------------------
// Respuesta de colección
//
// {
//   data: Departamento[],
//   meta: {
//     pagination: ...
//   }
// }
// --------------------------------------------
export interface DepartamentoCollectionResponse {
  data: Departamento[];
  meta: DepartamentoCollectionMeta;
}
import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpParams,
} from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Departamento,
  CreateDepartamentoPayload,
  UpdateDepartamentoPayload,
  DepartamentoQueryParams,
  DepartamentoSingleResponse,
  DepartamentoCollectionResponse,
} from '../models/departamento.model';

// ============================================
// DEPARTAMENTO.SERVICE.TS
//
// Maneja los endpoints REST generados por
// Strapi para el Collection Type departamento:
//
//   GET    /api/departamentos
//   POST   /api/departamentos
//   GET    /api/departamentos/:documentId
//   PUT    /api/departamentos/:documentId
//   DELETE /api/departamentos/:documentId
//
// Importante:
// Las rutas individuales utilizan documentId,
// no el id numérico interno.
// ============================================

@Injectable({
  providedIn: 'root',
})
export class DepartamentoService {

  // Se asume que environment.url contiene:
  // http://localhost:1337/api
  private readonly endpoint =
    `${environment.url}/departamentos`;

  constructor(private http: HttpClient) {}

  // --------------------------------------------
  // GET /api/departamentos
  //
  // Obtiene la lista de departamentos.
  //
  // Admite filtros, ordenamiento y paginación.
  // --------------------------------------------
  getAll(
    params?: DepartamentoQueryParams
  ): Observable<DepartamentoCollectionResponse> {
    let httpParams = new HttpParams();

    // Filtro exacto:
    // filters[nombre][$eq]=Tecnología
    if (params?.filters?.nombre) {
      httpParams = httpParams.set(
        'filters[nombre][$eq]',
        params.filters.nombre
      );
    }

    // Búsqueda parcial sin distinguir mayúsculas:
    // filters[nombre][$containsi]=tec
    if (params?.filters?.nombreContains) {
      httpParams = httpParams.set(
        'filters[nombre][$containsi]',
        params.filters.nombreContains
      );
    }

    // Paginación
    if (params?.page !== undefined) {
      httpParams = httpParams.set(
        'pagination[page]',
        params.page.toString()
      );
    }

    if (params?.pageSize !== undefined) {
      httpParams = httpParams.set(
        'pagination[pageSize]',
        params.pageSize.toString()
      );
    }

    // Ordenamiento:
    // sort[0]=nombre:asc
    if (params?.sort) {
      httpParams = httpParams.set(
        'sort[0]',
        params.sort
      );
    }

    return this.http.get<DepartamentoCollectionResponse>(
      this.endpoint,
      {
        params: httpParams,
      }
    );
  }

  // --------------------------------------------
  // GET /api/departamentos/:documentId
  //
  // Obtiene un departamento por documentId.
  // --------------------------------------------
  getOne(
    documentId: string
  ): Observable<DepartamentoSingleResponse> {
    return this.http.get<DepartamentoSingleResponse>(
      `${this.endpoint}/${documentId}`
    );
  }

  // --------------------------------------------
  // POST /api/departamentos
  //
  // Crea un departamento.
  //
  // Body:
  //
  // {
  //   data: {
  //     nombre: "Recursos Humanos"
  //   }
  // }
  // --------------------------------------------
  create(
    payload: CreateDepartamentoPayload
  ): Observable<DepartamentoSingleResponse> {
    return this.http.post<DepartamentoSingleResponse>(
      this.endpoint,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // PUT /api/departamentos/:documentId
  //
  // Actualiza parcialmente un departamento.
  //
  // Body:
  //
  // {
  //   data: {
  //     nombre: "Tecnología"
  //   }
  // }
  // --------------------------------------------
  update(
    documentId: string,
    payload: UpdateDepartamentoPayload
  ): Observable<DepartamentoSingleResponse> {
    return this.http.put<DepartamentoSingleResponse>(
      `${this.endpoint}/${documentId}`,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // DELETE /api/departamentos/:documentId
  //
  // Elimina un departamento por documentId.
  // --------------------------------------------
  delete(
    documentId: string
  ): Observable<DepartamentoSingleResponse> {
    return this.http.delete<DepartamentoSingleResponse>(
      `${this.endpoint}/${documentId}`
    );
  }

  // --------------------------------------------
  // Método auxiliar
  //
  // Obtiene todos los departamentos ordenados
  // alfabéticamente para selectores o formularios.
  // --------------------------------------------
  getOptions(): Observable<DepartamentoCollectionResponse> {
    return this.getAll({
      sort: 'nombre:asc',
      pageSize: 100,
    });
  }
}
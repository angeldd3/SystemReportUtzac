import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpParams,
} from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Edificio,
  CreateEdificioPayload,
  UpdateEdificioPayload,
  EdificioQueryParams,
  EdificioSingleResponse,
  EdificioCollectionResponse,
} from '../models/edificio.model';

// ============================================
// EDIFICIO.SERVICE.TS
//
// Maneja los endpoints REST generados por
// Strapi para el Collection Type edificio:
//
//   GET    /api/edificios
//   POST   /api/edificios
//   GET    /api/edificios/:documentId
//   PUT    /api/edificios/:documentId
//   DELETE /api/edificios/:documentId
//
// Importante:
// Las rutas individuales utilizan documentId,
// no el id numérico interno.
//
// Se asume que environment.url contiene:
//
// http://localhost:1337/api
// ============================================

@Injectable({
  providedIn: 'root',
})
export class EdificioService {

  private readonly endpoint =
    `${environment.url}/edificios`;

  constructor(private http: HttpClient) {}

  // --------------------------------------------
  // GET /api/edificios
  //
  // Obtiene la lista de edificios.
  //
  // Admite filtros, ordenamiento y paginación.
  // --------------------------------------------
  getAll(
    params?: EdificioQueryParams
  ): Observable<EdificioCollectionResponse> {
    let httpParams = new HttpParams();

    // Filtro exacto por clave:
    //
    // filters[clave][$eq]=ED-01
    if (params?.filters?.clave) {
      httpParams = httpParams.set(
        'filters[clave][$eq]',
        params.filters.clave
      );
    }

    // Filtro exacto por nombre:
    //
    // filters[nombre][$eq]=Edificio Central
    if (params?.filters?.nombre) {
      httpParams = httpParams.set(
        'filters[nombre][$eq]',
        params.filters.nombre
      );
    }

    // Búsqueda parcial por clave:
    //
    // filters[clave][$containsi]=ED
    if (params?.filters?.claveContains) {
      httpParams = httpParams.set(
        'filters[clave][$containsi]',
        params.filters.claveContains
      );
    }

    // Búsqueda parcial por nombre:
    //
    // filters[nombre][$containsi]=central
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
    //
    // sort[0]=nombre:asc
    if (params?.sort) {
      httpParams = httpParams.set(
        'sort[0]',
        params.sort
      );
    }

    return this.http.get<EdificioCollectionResponse>(
      this.endpoint,
      {
        params: httpParams,
      }
    );
  }

  // --------------------------------------------
  // GET /api/edificios/:documentId
  //
  // Obtiene un edificio por documentId.
  // --------------------------------------------
  getOne(
    documentId: string
  ): Observable<EdificioSingleResponse> {
    return this.http.get<EdificioSingleResponse>(
      `${this.endpoint}/${documentId}`
    );
  }

  // --------------------------------------------
  // POST /api/edificios
  //
  // Body:
  //
  // {
  //   data: {
  //     clave: "ED-01",
  //     nombre: "Edificio Central"
  //   }
  // }
  // --------------------------------------------
  create(
    payload: CreateEdificioPayload
  ): Observable<EdificioSingleResponse> {
    return this.http.post<EdificioSingleResponse>(
      this.endpoint,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // PUT /api/edificios/:documentId
  //
  // Actualiza parcialmente un edificio.
  //
  // Body:
  //
  // {
  //   data: {
  //     clave: "ED-02",
  //     nombre: "Edificio Norte"
  //   }
  // }
  // --------------------------------------------
  update(
    documentId: string,
    payload: UpdateEdificioPayload
  ): Observable<EdificioSingleResponse> {
    return this.http.put<EdificioSingleResponse>(
      `${this.endpoint}/${documentId}`,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // DELETE /api/edificios/:documentId
  //
  // Elimina un edificio por documentId.
  // --------------------------------------------
  delete(
    documentId: string
  ): Observable<EdificioSingleResponse> {
    return this.http.delete<EdificioSingleResponse>(
      `${this.endpoint}/${documentId}`
    );
  }

  // --------------------------------------------
  // Método auxiliar para selectores
  //
  // Obtiene hasta 100 edificios ordenados
  // alfabéticamente por nombre.
  // --------------------------------------------
  getOptions(): Observable<EdificioCollectionResponse> {
    return this.getAll({
      sort: 'nombre:asc',
      pageSize: 100,
    });
  }
}
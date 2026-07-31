import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpParams,
} from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  CreateTipoSolicitudPayload,
  UpdateTipoSolicitudPayload,
  TipoSolicitudQueryParams,
  TipoSolicitudSingleResponse,
  TipoSolicitudCollectionResponse,
} from '../models/tipo-solicitud.model';

// ============================================
// TIPO-SOLICITUD.SERVICE.TS
//
// Maneja los endpoints REST generados por
// Strapi para el Collection Type:
//
// "tipo-solicitud"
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
//
// Se asume que environment.url contiene:
//
// http://localhost:1337/api
// ============================================

@Injectable({
  providedIn: 'root',
})
export class TipoSolicitudService {

  private readonly endpoint =
    `${environment.url}/tipo-solicitudes`;

  constructor(private http: HttpClient) {}

  // --------------------------------------------
  // GET /api/tipo-solicitudes
  //
  // Obtiene la lista de tipos de solicitud.
  //
  // Admite filtros, ordenamiento y paginación.
  // --------------------------------------------
  getAll(
    params?: TipoSolicitudQueryParams
  ): Observable<TipoSolicitudCollectionResponse> {
    let httpParams = new HttpParams();

    // Filtro exacto por nombre:
    //
    // filters[nombre][$eq]=Solicitud de Vacaciones
    if (params?.filters?.nombre) {
      httpParams = httpParams.set(
        'filters[nombre][$eq]',
        params.filters.nombre
      );
    }

    // Búsqueda parcial por nombre:
    //
    // filters[nombre][$containsi]=vacaciones
    if (params?.filters?.nombreContains) {
      httpParams = httpParams.set(
        'filters[nombre][$containsi]',
        params.filters.nombreContains
      );
    }

    // Paginación por página
    if (params?.page !== undefined) {
      httpParams = httpParams.set(
        'pagination[page]',
        params.page.toString()
      );
    }

    // Cantidad de registros por página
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

    return this.http.get<
      TipoSolicitudCollectionResponse
    >(
      this.endpoint,
      {
        params: httpParams,
      }
    );
  }

  // --------------------------------------------
  // GET /api/tipo-solicitudes/:documentId
  //
  // Obtiene un tipo de solicitud utilizando su
  // documentId.
  // --------------------------------------------
  getOne(
    documentId: string
  ): Observable<TipoSolicitudSingleResponse> {
    return this.http.get<
      TipoSolicitudSingleResponse
    >(
      `${this.endpoint}/${documentId}`
    );
  }

  // --------------------------------------------
  // POST /api/tipo-solicitudes
  //
  // Crea un nuevo tipo de solicitud.
  //
  // Body:
  //
  // {
  //   data: {
  //     nombre: "Solicitud de Vacaciones"
  //   }
  // }
  // --------------------------------------------
  create(
    payload: CreateTipoSolicitudPayload
  ): Observable<TipoSolicitudSingleResponse> {
    return this.http.post<
      TipoSolicitudSingleResponse
    >(
      this.endpoint,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // PUT /api/tipo-solicitudes/:documentId
  //
  // Actualiza parcialmente un tipo de solicitud.
  //
  // Body:
  //
  // {
  //   data: {
  //     nombre: "Solicitud de Permiso"
  //   }
  // }
  // --------------------------------------------
  update(
    documentId: string,
    payload: UpdateTipoSolicitudPayload
  ): Observable<TipoSolicitudSingleResponse> {
    return this.http.put<
      TipoSolicitudSingleResponse
    >(
      `${this.endpoint}/${documentId}`,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // DELETE /api/tipo-solicitudes/:documentId
  //
  // Elimina un tipo de solicitud utilizando su
  // documentId.
  // --------------------------------------------
  delete(
    documentId: string
  ): Observable<TipoSolicitudSingleResponse> {
    return this.http.delete<
      TipoSolicitudSingleResponse
    >(
      `${this.endpoint}/${documentId}`
    );
  }

  // --------------------------------------------
  // Método auxiliar para selectores
  //
  // Obtiene hasta 100 tipos de solicitud
  // ordenados alfabéticamente.
  // --------------------------------------------
  getOptions():
    Observable<TipoSolicitudCollectionResponse> {
    return this.getAll({
      sort: 'nombre:asc',
      pageSize: 100,
    });
  }
}
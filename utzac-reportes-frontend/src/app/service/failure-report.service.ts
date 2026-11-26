import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  FailureReport,
  CreateFailureReportPayload,
  UpdateFailureReportPayload,
  StrapiSingleResponse,
  StrapiCollectionResponse,
  FailureReportQueryParams,
} from '../models/failure-report.model';

// ============================================
// FAILURE-REPORT.SERVICE.TS
//
// Envuelve los 5 endpoints REST del
// content-type "reporte-falla" en Strapi:
//
//   GET    /api/reporte-fallas
//   GET    /api/reporte-fallas/:documentId
//   POST   /api/reporte-fallas
//   PUT    /api/reporte-fallas/:documentId
//   DELETE /api/reporte-fallas/:documentId
//
// Nota: en Strapi 5, el :id de la URL para un
// registro específico es el "documentId"
// (string), NO el "id" numérico interno.
// ============================================

@Injectable({
  providedIn: 'root',
})
export class FailureReportService {

  // Endpoint base de este recurso.
  private readonly endpoint = `${environment.url}/reporte-fallas`;

  constructor(private http: HttpClient) { }

  // --------------------------------------------
  // GET /api/reporte-fallas
  // Lista de reportes, con filtros/paginación
  // opcionales vía query params
  // --------------------------------------------
  getAll(params?: FailureReportQueryParams): Observable<StrapiCollectionResponse<FailureReport>> {
    let httpParams = new HttpParams();

    if (params?.populate) {
      // Strapi 5 NO acepta "campo1,campo2" en populate.
      // Hay que mandar cada campo como populate[0], populate[1], etc.
      const populateFields = params.populate.split(',').map(f => f.trim());
      populateFields.forEach((field, index) => {
        httpParams = httpParams.set(`populate[${index}]`, field);
      });
    }
    if (params?.page) {
      httpParams = httpParams.set('pagination[page]', params.page);
    }
    if (params?.pageSize) {
      httpParams = httpParams.set('pagination[pageSize]', params.pageSize);
    }
    if (params?.sort) {
      httpParams = httpParams.set('sort[0]', params.sort);
    }
    if (params?.filters?.estado) {
      httpParams = httpParams.set('filters[estado][$eq]', params.filters.estado);
    }
    if (params?.filters?.reportante) {
      httpParams = httpParams.set(
        'filters[reportante][documentId][$eq]',
        params.filters.reportante
      );
    }

    return this.http.get<StrapiCollectionResponse<FailureReport>>(this.endpoint, {
      params: httpParams,
    });
  }

  // --------------------------------------------
  // GET /api/reporte-fallas/:documentId
  // Un solo reporte por su documentId
  // --------------------------------------------
  getOne(documentId: string, populate: string = '*'): Observable<StrapiSingleResponse<FailureReport>> {
    let httpParams = new HttpParams();

    if (populate === '*') {
      httpParams = httpParams.set('populate', '*');
    } else {
      const relations = populate.split(',').map(f => f.trim());
      relations.forEach(rel => {
        httpParams = httpParams.set(`populate[${rel}]`, 'true');
      });
    }
    console.log("url", `${this.endpoint}/${documentId}`)
    return this.http.get<StrapiSingleResponse<FailureReport>>(

      `${this.endpoint}/${documentId}`,
      { params: httpParams }
    );
  }

  // --------------------------------------------
  // POST /api/reporte-fallas
  // Crear un nuevo reporte de falla
  // --------------------------------------------
  create(payload: CreateFailureReportPayload): Observable<StrapiSingleResponse<FailureReport>> {
    return this.http.post<StrapiSingleResponse<FailureReport>>(this.endpoint, {
      data: payload,
    });
  }

  // --------------------------------------------
  // PUT /api/reporte-fallas/:documentId
  // Actualizar un reporte existente (parcial)
  // --------------------------------------------
  update(
    documentId: string,
    payload: UpdateFailureReportPayload
  ): Observable<StrapiSingleResponse<FailureReport>> {
    return this.http.put<StrapiSingleResponse<FailureReport>>(
      `${this.endpoint}/${documentId}`,
      { data: payload }
    );
  }

  // --------------------------------------------
  // PUT /api/reporte-fallas/:documentId/assign
  // Asigna un técnico al reporte
  // --------------------------------------------
  assignTecnico(
    documentId: string,
    tecnicoDocumentId: string
  ): Observable<FailureReport> {
    return this.http.put<FailureReport>(
      `${this.endpoint}/${documentId}/assign`,
      {
        tecnico_documentId: tecnicoDocumentId,
      }
    );
  }

  // --------------------------------------------
  // PUT /api/reporte-fallas/:documentId/advance-status
  // Ejecuta la siguiente transición permitida.
  // En la primera transición también envía
  // diagnóstico y material.
  // --------------------------------------------
  advanceStatus(
    documentId: string,
    payload: {
      diagnostico_tecnico?: string;
      material_requerido?: string;
    } = {}
  ): Observable<StrapiSingleResponse<FailureReport>> {
    return this.http.put<
      StrapiSingleResponse<FailureReport>
    >(
      `${this.endpoint}/${documentId}/advance-status`,
      {
        data: payload,
      }
    );
  }

  // --------------------------------------------
  // PUT /api/reporte-fallas/:documentId/status
  //
  // El técnico asignado cambia el reporte al
  // estado elegido (En_Proceso, Pendiente o
  // Resuelto). Si el estado es el mismo, solo
  // guarda diagnóstico y material.
  // --------------------------------------------
  setStatus(
    documentId: string,
    estado: 'En_Proceso' | 'Pendiente' | 'Resuelto',
    payload: {
      diagnostico_tecnico?: string;
      material_requerido?: string;
    } = {}
  ): Observable<StrapiSingleResponse<FailureReport>> {
    return this.http.put<StrapiSingleResponse<FailureReport>>(
      `${this.endpoint}/${documentId}/status`,
      { data: { estado, ...payload } }
    );
  }

  // --------------------------------------------
  // DELETE /api/reporte-fallas/:documentId
  // --------------------------------------------
  delete(documentId: string): Observable<StrapiSingleResponse<FailureReport>> {
    return this.http.delete<StrapiSingleResponse<FailureReport>>(
      `${this.endpoint}/${documentId}`
    );
  }

  getEdificios(): Observable<StrapiCollectionResponse<any>> {
    return this.http.get<StrapiCollectionResponse<any>>(
      `${environment.url}/edificios?sort[0]=nombre:asc`
    );
  }

  getDepartamentos(): Observable<StrapiCollectionResponse<any>> {
    return this.http.get<StrapiCollectionResponse<any>>(
      `${environment.url}/departamentos?sort[0]=nombre:asc`
    );
  }

  getTiposSolicitud(): Observable<StrapiCollectionResponse<any>> {
    return this.http.get<StrapiCollectionResponse<any>>(
      `${environment.url}/tipo-solicitudes?sort[0]=nombre:asc`
    );
  }
}
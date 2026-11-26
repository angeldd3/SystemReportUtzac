import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../environments/environment';
import { StrapiCollectionResponse, StrapiSingleResponse } from '../models/failure-report.model';
import {
  InspeccionPayload,
  InspeccionSemanal,
  ServicioCatalogo,
} from '../models/soporte.model';

// ============================================
// SOPORTE.SERVICE.TS
//
//   /api/inspeccion-semanals               Inspección semanal
//   /api/catalogo-servicio-inspeccions     Actividades a revisar
//
// El servidor filtra por dueño: el técnico solo
// recibe sus registros; el Administrador, todos.
// ============================================

@Injectable({ providedIn: 'root' })
export class SoporteService {

  private readonly inspeccionUrl = `${environment.url}/inspeccion-semanals`;
  private readonly catalogoUrl = `${environment.url}/catalogo-servicio-inspeccions`;

  constructor(private http: HttpClient) {}

  // ── Inspección semanal ──────────────────────────────────────
  getInspecciones(): Observable<InspeccionSemanal[]> {
    const params = new HttpParams()
      .set('populate[0]', 'detalle')
      .set('populate[1]', 'realizado_por')
      .set('sort[0]', 'fecha_inspeccion:desc')
      .set('pagination[pageSize]', '200');

    return this.http
      .get<StrapiCollectionResponse<InspeccionSemanal>>(this.inspeccionUrl, { params })
      .pipe(map(r => r.data));
  }

  getInspeccion(documentId: string): Observable<InspeccionSemanal> {
    const params = new HttpParams()
      .set('populate[0]', 'detalle')
      .set('populate[1]', 'realizado_por');

    return this.http
      .get<StrapiSingleResponse<InspeccionSemanal>>(`${this.inspeccionUrl}/${documentId}`, { params })
      .pipe(map(r => r.data));
  }

  createInspeccion(data: InspeccionPayload): Observable<InspeccionSemanal> {
    return this.http
      .post<StrapiSingleResponse<InspeccionSemanal>>(this.inspeccionUrl, { data: this.inspeccionBody(data) })
      .pipe(map(r => r.data));
  }

  updateInspeccion(documentId: string, data: InspeccionPayload): Observable<InspeccionSemanal> {
    return this.http
      .put<StrapiSingleResponse<InspeccionSemanal>>(`${this.inspeccionUrl}/${documentId}`, {
        data: this.inspeccionBody(data),
      })
      .pipe(map(r => r.data));
  }

  deleteInspeccion(documentId: string): Observable<unknown> {
    return this.http.delete(`${this.inspeccionUrl}/${documentId}`);
  }

  // Strapi no acepta el "id" de los componentes al guardar.
  private inspeccionBody(data: InspeccionPayload) {
    return {
      ...data,
      detalle: data.detalle.map(({ id, ...row }) => row),
    };
  }

  getCatalogo(): Observable<ServicioCatalogo[]> {
    const params = new HttpParams()
      .set('filters[activo][$eq]', 'true')
      .set('sort[0]', 'numero:asc')
      .set('pagination[pageSize]', '100');

    return this.http
      .get<StrapiCollectionResponse<ServicioCatalogo>>(this.catalogoUrl, { params })
      .pipe(map(r => r.data));
  }
}

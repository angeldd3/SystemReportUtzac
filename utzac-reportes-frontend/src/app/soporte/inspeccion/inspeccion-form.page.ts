import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { finalize } from 'rxjs';

import { AuthService } from '../../service/auth.service';
import { SoporteService } from '../../service/soporte.service';
import { ReportPdfService } from '../../service/report-pdf.service';
import {
  DIAS,
  DetalleServicio,
  DiaKey,
  EstadoDia,
  InspeccionSemanal,
} from '../../models/soporte.model';
import { countEstado, mondayOf, weekLabel } from './inspeccion-utils';

// ============================================
// INSPECCION-FORM.PAGE.TS
//
// Captura del formato de inspección semanal:
// fecha, realizado por, cargo y, por cada servicio,
// el estado de lunes a viernes (OK / Falla / N/A)
// más observaciones o correcciones.
// ============================================

@Component({
  selector: 'app-inspeccion-form',
  templateUrl: './inspeccion-form.page.html',
  styleUrls: ['./inspeccion.page.scss'],
  standalone: false,
})
export class InspeccionFormPage implements OnInit {

  readonly dias = DIAS;
  readonly weekLabel = weekLabel;

  documentId: string | null = null;

  fecha = mondayOf();
  realizadoPor = '';
  cargo = '';
  detalle: DetalleServicio[] = [];

  isLoading = false;
  isSaving = false;
  isExportingPdf = false;
  dirty = false;
  errorMessage: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private soporteService: SoporteService,
    private reportPdfService: ReportPdfService,
    private authService: AuthService,
    private toastController: ToastController,
  ) {}

  ngOnInit() {
    this.documentId = this.route.snapshot.paramMap.get('documentId');
  }

  ionViewWillEnter() {
    // No pisa cambios sin guardar al volver de otra pantalla.
    if (!this.dirty) {
      this.load();
    }
  }

  get isNew(): boolean {
    return !this.documentId;
  }

  // Día de hoy (solo de lunes a viernes)
  get todayKey(): DiaKey | null {
    const day = new Date().getDay();
    return day >= 1 && day <= 5 ? DIAS[day - 1].key : null;
  }

  get todayLabel(): string {
    return DIAS.find(d => d.key === this.todayKey)?.label ?? '';
  }

  get okCount(): number { return countEstado(this.detalle, 'OK'); }
  get fallaCount(): number { return countEstado(this.detalle, 'Falla'); }

  load() {
    this.isLoading = true;
    this.errorMessage = null;

    if (this.documentId) {
      this.soporteService.getInspeccion(this.documentId).subscribe({
        next: (i) => {
          this.fecha = i.fecha_inspeccion;
          this.realizadoPor = i.realizado_por_nombre || i.realizado_por?.username || '';
          this.cargo = i.cargo || '';
          this.detalle = [...(i.detalle || [])].sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0));
          this.isLoading = false;
          this.dirty = false;
        },
        error: (err) => {
          console.error('Error al cargar la inspección:', err);
          this.errorMessage = 'No se pudo cargar la inspección.';
          this.isLoading = false;
        },
      });
      return;
    }

    // Nueva: si el técnico ya tiene la inspección de esta
    // semana, se abre esa en lugar de crear otra.
    if (this.authService.getRoleType() === 'tecnico') {
      this.soporteService.getInspecciones().subscribe({
        next: async (lista) => {
          const existente = lista.find(i => i.fecha_inspeccion === this.fecha);
          if (existente) {
            await this.toast('Ya tienes la inspección de esta semana; se abrió para continuarla.', 'medium');
            this.router.navigate(['/tabs/inspeccion', existente.documentId], { replaceUrl: true });
          } else {
            this.loadNew();
          }
        },
        error: () => this.loadNew(),
      });
      return;
    }

    this.loadNew();
  }

  private loadNew() {
    // Renglones a partir del catálogo de servicios.
    this.realizadoPor = this.authService.getUser()?.username ?? '';
    this.soporteService.getCatalogo().subscribe({
      next: (catalogo) => {
        this.detalle = catalogo.map(s => ({
          numero: s.numero,
          actividad: s.actividad,
          lunes: null, martes: null, miercoles: null, jueves: null, viernes: null,
          observaciones: '',
        }));
        this.isLoading = false;
        this.dirty = false;
      },
      error: (err) => {
        console.error('Error al cargar el catálogo:', err);
        this.errorMessage = err.status === 403
          ? 'Tu rol no tiene permiso para el catálogo de inspección. Reinicia Strapi para aplicar los permisos nuevos.'
          : 'No se pudo cargar el catálogo de servicios.';
        this.isLoading = false;
      },
    });
  }

  // Vacío → OK → Falla → N/A → vacío
  cycle(row: DetalleServicio, key: DiaKey) {
    const order: (EstadoDia | null)[] = [null, 'OK', 'Falla', 'No_aplica'];
    const current = row[key] ?? null;
    row[key] = order[(order.indexOf(current) + 1) % order.length];
    this.dirty = true;
  }

  cellLabel(value?: EstadoDia | null): string {
    switch (value) {
      case 'OK': return '✓';
      case 'Falla': return '✗';
      case 'No_aplica': return 'N/A';
      default: return '';
    }
  }

  markTodayOk() {
    const key = this.todayKey;
    if (!key) return;
    this.detalle.forEach(row => {
      if (!row[key]) row[key] = 'OK';
    });
    this.dirty = true;
  }

  markDirty() {
    this.dirty = true;
  }

  get canSave(): boolean {
    return !!this.fecha && this.detalle.length > 0 && !this.isSaving;
  }

  save() {
    if (!this.canSave) return;
    this.isSaving = true;

    const payload = {
      fecha_inspeccion: this.fecha,
      realizado_por_nombre: this.realizadoPor.trim() || null,
      cargo: this.cargo.trim() || null,
      detalle: this.detalle.map(r => ({ ...r, observaciones: r.observaciones?.trim() || null })),
    };

    const request = this.documentId
      ? this.soporteService.updateInspeccion(this.documentId, payload)
      : this.soporteService.createInspeccion(payload);

    request.pipe(finalize(() => (this.isSaving = false))).subscribe({
      next: async (saved) => {
        this.dirty = false;
        await this.toast('Inspección guardada.', 'success');
        if (!this.documentId) {
          // Reemplaza "nueva" en el historial por la inspección creada.
          this.documentId = saved.documentId;
          this.router.navigate(['/tabs/inspeccion', saved.documentId], { replaceUrl: true });
        }
      },
      error: async (err) => {
        console.error('Error al guardar la inspección:', err);
        await this.toast(err?.error?.error?.message ?? 'No se pudo guardar la inspección.', 'danger');
      },
    });
  }

  async downloadPdf() {
    if (this.isExportingPdf) return;
    this.isExportingPdf = true;
    try {
      const data: InspeccionSemanal = {
        id: 0,
        documentId: this.documentId ?? '',
        fecha_inspeccion: this.fecha,
        realizado_por_nombre: this.realizadoPor,
        cargo: this.cargo,
        detalle: this.detalle,
      };
      await this.reportPdfService.downloadInspeccion(data);
    } catch (error) {
      console.error('Error al generar el PDF:', error);
      await this.toast('No se pudo generar el PDF.', 'danger');
    } finally {
      this.isExportingPdf = false;
    }
  }

  private async toast(message: string, color: string) {
    const t = await this.toastController.create({ message, color, duration: 3000, position: 'top' });
    await t.present();
  }
}

import { Component, OnDestroy } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import { finalize } from 'rxjs';

import { AuthService } from '../../service/auth.service';
import { FailureReportService } from '../../service/failure-report.service';
import { SoporteService } from '../../service/soporte.service';
import { ReportPdfService } from '../../service/report-pdf.service';
import {
  BitacoraPayload,
  BitacoraSoporte,
  MEDIOS_SOLICITUD,
  MedioSolicitud,
} from '../../models/soporte.model';

// ============================================
// BITACORA.PAGE.TS
//
// Formato "SOPORTE TÉCNICO": el técnico registra cada
// servicio atendido (por reporte de falla, teléfono o
// de forma verbal). El Administrador ve los de todos.
// ============================================

interface DepartamentoOption {
  documentId: string;
  nombre: string;
}

@Component({
  selector: 'app-bitacora',
  templateUrl: './bitacora.page.html',
  styleUrls: ['./bitacora.page.scss'],
  standalone: false,
})
export class BitacoraPage implements OnDestroy {

  entries: BitacoraSoporte[] = [];
  departamentos: DepartamentoOption[] = [];
  readonly medios = MEDIOS_SOLICITUD;

  isLoading = false;
  errorMessage: string | null = null;
  isExportingPdf = false;

  // Filtros
  searchTerm = '';
  selectedMonth = 'todos';        // YYYY-MM o "todos"

  // Formulario (modal)
  isFormOpen = false;
  isSaving = false;
  editingId: string | null = null;
  form: BitacoraPayload = this.emptyForm();

  private refreshTimer?: ReturnType<typeof setInterval>;

  constructor(
    private soporteService: SoporteService,
    private failureReportService: FailureReportService,
    private reportPdfService: ReportPdfService,
    private authService: AuthService,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  get isAdmin(): boolean {
    return this.authService.getRoleType() === 'administrador';
  }

  get homeUrl(): string {
    return this.isAdmin ? '/tabs/admin' : '/tabs/tecnico';
  }

  // ── Ciclo de vida ───────────────────────────────────────────
  ionViewWillEnter() {
    this.load();
    this.loadDepartamentos();
  }

  ionViewDidEnter() {
    this.stopAutoRefresh();
    this.refreshTimer = setInterval(() => this.load(true), 30000);
  }

  ionViewWillLeave() {
    this.stopAutoRefresh();
  }

  ngOnDestroy() {
    this.stopAutoRefresh();
  }

  private stopAutoRefresh() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }
  }

  load(silent = false) {
    this.isLoading = !silent && this.entries.length === 0;
    if (!silent) this.errorMessage = null;

    this.soporteService.getBitacora().subscribe({
      next: (data) => {
        this.entries = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error al cargar la bitácora:', err);
        this.isLoading = false;
        if (!silent) {
          this.errorMessage = err.status === 403
            ? 'Tu rol no tiene permiso para la bitácora. Reinicia Strapi para aplicar los permisos nuevos.'
            : 'No se pudo cargar la bitácora. Intenta de nuevo.';
        }
      },
    });
  }

  private loadDepartamentos() {
    this.failureReportService.getDepartamentos().subscribe({
      next: (res) => {
        this.departamentos = res.data.map((d: any) => ({ documentId: d.documentId, nombre: d.nombre }));
      },
    });
  }

  // ── Filtros ─────────────────────────────────────────────────
  get months(): { value: string; label: string }[] {
    const set = new Set(this.entries.map(e => e.fecha?.slice(0, 7)).filter(Boolean));
    return Array.from(set)
      .sort()
      .reverse()
      .map(value => ({ value, label: this.monthLabel(value) }));
  }

  get filteredEntries(): BitacoraSoporte[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.entries.filter(e => {
      if (this.selectedMonth !== 'todos' && !e.fecha?.startsWith(this.selectedMonth)) return false;
      if (!q) return true;
      return [e.solicitante_nombre, e.servicio_realizado, this.departamentoDe(e), e.laboratorista?.username, String(e.consecutivo)]
        .filter(Boolean)
        .some(v => String(v).toLowerCase().includes(q));
    });
  }

  monthLabel(value: string): string {
    const [y, m] = value.split('-').map(Number);
    const name = new Date(y, m - 1, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  departamentoDe(e: BitacoraSoporte): string {
    return e.departamento?.nombre || e.direccion_departamento || '';
  }

  medioLabel(medio: MedioSolicitud): string {
    return this.medios.find(m => m.value === medio)?.label ?? medio;
  }

  // ── Formulario ──────────────────────────────────────────────
  private emptyForm(): BitacoraPayload {
    return {
      fecha: this.today(),
      solicitante_nombre: '',
      departamento: null,
      direccion_departamento: '',
      servicio_realizado: '',
      medio_solicitud: 'Verbal',
      firma_conformidad: false,
    };
  }

  private today(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  openCreate() {
    this.editingId = null;
    this.form = this.emptyForm();
    this.isFormOpen = true;
  }

  openEdit(e: BitacoraSoporte) {
    this.editingId = e.documentId;
    this.form = {
      fecha: e.fecha,
      solicitante_nombre: e.solicitante_nombre,
      departamento: e.departamento?.documentId ?? null,
      direccion_departamento: e.direccion_departamento ?? '',
      servicio_realizado: e.servicio_realizado,
      medio_solicitud: e.medio_solicitud,
      firma_conformidad: !!e.firma_conformidad,
    };
    this.isFormOpen = true;
  }

  closeForm() {
    if (this.isSaving) return;
    this.isFormOpen = false;
  }

  get canSave(): boolean {
    return (
      !!this.form.fecha &&
      this.form.solicitante_nombre.trim().length > 0 &&
      this.form.servicio_realizado.trim().length > 0 &&
      (!!this.form.departamento || !!this.form.direccion_departamento?.trim())
    );
  }

  save() {
    if (!this.canSave || this.isSaving) return;
    this.isSaving = true;

    const payload: BitacoraPayload = {
      ...this.form,
      solicitante_nombre: this.form.solicitante_nombre.trim(),
      servicio_realizado: this.form.servicio_realizado.trim(),
      direccion_departamento: this.form.departamento ? null : this.form.direccion_departamento?.trim() || null,
    };

    const request = this.editingId
      ? this.soporteService.updateBitacora(this.editingId, payload)
      : this.soporteService.createBitacora(payload);

    request.pipe(finalize(() => (this.isSaving = false))).subscribe({
      next: async () => {
        this.isFormOpen = false;
        this.load(true);
        await this.toast(this.editingId ? 'Servicio actualizado.' : 'Servicio registrado en la bitácora.', 'success');
      },
      error: async (err) => {
        console.error('Error al guardar en la bitácora:', err);
        await this.toast(err?.error?.error?.message ?? 'No se pudo guardar el servicio.', 'danger');
      },
    });
  }

  async confirmDelete(e: BitacoraSoporte) {
    const alert = await this.alertController.create({
      header: 'Eliminar servicio',
      message: `¿Eliminar el registro No. ${e.consecutivo} de ${e.solicitante_nombre}?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.soporteService.deleteBitacora(e.documentId).subscribe({
              next: async () => {
                this.entries = this.entries.filter(x => x.documentId !== e.documentId);
                await this.toast('Registro eliminado.', 'success');
              },
              error: async () => this.toast('No se pudo eliminar el registro.', 'danger'),
            });
          },
        },
      ],
    });
    await alert.present();
  }

  // ── PDF ─────────────────────────────────────────────────────
  async downloadPdf() {
    if (this.isExportingPdf) return;
    this.isExportingPdf = true;

    try {
      // El formato se llena en orden cronológico.
      const rows = [...this.filteredEntries].sort(
        (a, b) => a.fecha.localeCompare(b.fecha) || a.consecutivo - b.consecutivo
      );
      const nombres = Array.from(new Set(rows.map(r => r.laboratorista?.username).filter(Boolean))) as string[];
      const laboratorista = this.isAdmin
        ? nombres.join(', ')
        : this.authService.getUser()?.username ?? nombres.join(', ');

      await this.reportPdfService.downloadBitacora(rows, {
        laboratorista,
        nombreArchivo: this.selectedMonth === 'todos' ? 'bitacora_soporte' : `bitacora_soporte_${this.selectedMonth}`,
      });
    } catch (error) {
      console.error('Error al generar el PDF:', error);
      await this.toast('No se pudo generar el PDF.', 'danger');
    } finally {
      this.isExportingPdf = false;
    }
  }

  private async toast(message: string, color: string) {
    const t = await this.toastController.create({ message, color, duration: 3000, position: 'bottom' });
    await t.present();
  }
}

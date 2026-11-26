import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FailureReportService } from '../../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../../models/failure-report.model';
import { AlertController, ModalController, ToastController } from '@ionic/angular';
import { TechnicianPickerComponent } from '../../shared/technician-picker/technician-picker.component';
import { ReportPdfService } from '../../service/report-pdf.service';

export type TargetStatus = 'En_Proceso' | 'Pendiente' | 'Resuelto';

@Component({
  selector: 'app-technician-report-detail',
  templateUrl: './technician-report-detail.page.html',
  styleUrls: ['./technician-report-detail.page.scss'],
  standalone: false
})
export class TechnicianReportDetailPage implements OnInit {

  report: FailureReport | null = null;
  isLoading = false;
  isExportingPdf = false;
  errorMessage: string | null = null;

  // Estado del botón de validar (loading propio,
  // distinto al loading general de la carga inicial)
  isValidating = false;
  isChangingStatus = false;
  diagnosticoTecnico = '';
  materialRequerido = '';

  private documentId: string = '';

  // Botones de estado: todos visibles para poder
  // cambiar entre ellos en cualquier orden.
  readonly statusOptions: { estado: TargetStatus; label: string; icon: string; color: string }[] = [
    { estado: 'En_Proceso', label: 'En proceso', icon: 'construct-outline', color: 'warning' },
    { estado: 'Pendiente', label: 'Pendiente', icon: 'pause-circle-outline', color: 'danger' },
    { estado: 'Resuelto', label: 'Resuelto', icon: 'checkmark-done-outline', color: 'success' },
  ];

  changingTo: TargetStatus | null = null;
  isSavingNotes = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private failureReportService: FailureReportService,
    private alertController: AlertController,
    private modalController: ModalController,
    private toastController: ToastController,
    private reportPdfService: ReportPdfService
  ) { }

  ngOnInit() {
    this.documentId = this.route.snapshot.paramMap.get('documentId') || '';

    if (!this.documentId) {
      this.errorMessage = 'No se especificó un reporte válido.';
      return;
    }
  }

  // Se recarga cada vez que se entra a la pantalla,
  // incluso al regresar con el botón "atrás".
  ionViewWillEnter() {
    if (this.documentId) {
      this.loadReport();
    }
  }



  loadReport() {
    // Solo muestra el indicador en la primera carga.
    this.isLoading = !this.report;
    this.errorMessage = null;

    this.failureReportService
      .getOne(this.documentId, 'edificio,departamento,tipo_solicitud,tecnico_asignado,reportante')
      .subscribe({
        next: (response) => {
          console.log('getOne', response.data);

          this.report = response.data;

          this.diagnosticoTecnico =
            response.data.diagnostico_tecnico ?? '';

          this.materialRequerido =
            response.data.material_requerido ?? '';

          this.isLoading = false;
        },
        error: (err) => {
          console.error('Error al cargar el reporte:', err);
          this.errorMessage = 'No se pudo cargar el reporte. Intenta de nuevo.';
          this.isLoading = false;
        },
      });
  }

  // Solo se puede validar si el reporte está
  // Resuelto y todavía no ha sido validado
  get canValidate(): boolean {
    return !!this.report &&
      this.report.estado === 'Resuelto' &&
      !this.report.validacion_usuario;
  }



  goBack() {
    this.router.navigate(['/tabs/my-reports']);
  }

  // Descarga el reporte en PDF (formato FAF)
  async downloadPdf(): Promise<void> {
    if (!this.report || this.isExportingPdf) {
      return;
    }

    this.isExportingPdf = true;

    try {
      await this.reportPdfService.downloadReport(this.report);
    } catch (error) {
      console.error('Error al generar el PDF:', error);
      this.errorMessage = 'No se pudo generar el PDF.';
    } finally {
      this.isExportingPdf = false;
    }
  }

  getStatusColor(estado: ReportStatus): string {
    switch (estado) {
      case 'Resuelto':
        return 'success';
      case 'Pendiente':
        return 'critical';
      case 'En_Proceso':
      case 'Pendiente_Asignacion':
      default:
        return 'warning';
    }
  }

  getStatusLabel(estado: ReportStatus): string {
    switch (estado) {
      case 'Pendiente_Asignacion':
        return 'Pendiente de asignación';
      case 'En_Proceso':
        return 'En proceso';
      case 'Pendiente':
        return 'Pendiente';
      case 'Resuelto':
        return 'Resuelto';
      default:
        return estado;
    }
  }

  getAssetIcon(tipoActivo: AssetType): string {
    switch (tipoActivo) {
      case 'Equipo':
        return 'desktop-outline';
      case 'Mobiliario':
        return 'easel-outline';
      case 'Instalaciones':
        return 'flash-outline';
      default:
        return 'help-outline';
    }
  }

  // ------------------------------------------
  // Cambio de estado (botones directos)
  // ------------------------------------------

  // Un reporte resuelto que el usuario ya validó queda cerrado.
  get isClosed(): boolean {
    return !!this.report && this.report.estado === 'Resuelto' && !!this.report.validacion_usuario;
  }

  get canChangeStatus(): boolean {
    return !!this.report && this.report.estado !== 'Pendiente_Asignacion' && !this.isClosed;
  }

  get hasNotesChanges(): boolean {
    return (
      !!this.report &&
      (this.diagnosticoTecnico.trim() !== (this.report.diagnostico_tecnico ?? '').trim() ||
        this.materialRequerido.trim() !== (this.report.material_requerido ?? '').trim())
    );
  }

  // Texto que explica por qué un botón está deshabilitado.
  // El diagnóstico y el material son opcionales, así que
  // ningún estado queda bloqueado por datos faltantes.
  missingFor(_estado: TargetStatus): string | null {
    return null;
  }

  isCurrent(estado: TargetStatus): boolean {
    return this.report?.estado === estado;
  }

  async changeStatus(estado: TargetStatus): Promise<void> {
    if (!this.report || this.changingTo || this.isCurrent(estado) || !this.canChangeStatus) {
      return;
    }

    const missing = this.missingFor(estado);
    if (missing) {
      await this.presentToast(`${missing} para cambiar a ${this.getStatusLabel(estado)}.`, 'warning');
      return;
    }

    const extra =
      estado === 'Resuelto'
        ? ' Se avisará al usuario para que valide la conformidad.'
        : this.report.estado === 'Resuelto'
          ? ' El reporte dejará de estar resuelto.'
          : '';

    const alert = await this.alertController.create({
      header: `Cambiar a ${this.getStatusLabel(estado)}`,
      message: `El reporte ${this.report.folio} pasará a "${this.getStatusLabel(estado)}".${extra}`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Cambiar', handler: () => this.sendStatus(estado) },
      ],
    });
    await alert.present();
  }

  // Guarda diagnóstico y material sin cambiar el estado.
  saveNotes(): void {
    if (!this.report || this.isSavingNotes) return;
    this.isSavingNotes = true;
    this.sendStatus(this.report.estado as TargetStatus, true);
  }

  private sendStatus(estado: TargetStatus, onlyNotes = false): void {
    if (!onlyNotes) this.changingTo = estado;

    this.failureReportService
      .setStatus(this.documentId, estado, {
        diagnostico_tecnico: this.diagnosticoTecnico.trim(),
        material_requerido: this.materialRequerido.trim(),
      })
      .subscribe({
        next: async (response) => {
          this.report = response.data;
          this.diagnosticoTecnico = response.data.diagnostico_tecnico ?? '';
          this.materialRequerido = response.data.material_requerido ?? '';
          this.changingTo = null;
          this.isSavingNotes = false;

          await this.presentToast(
            onlyNotes
              ? 'Diagnóstico y material guardados.'
              : `El reporte cambió a ${this.getStatusLabel(response.data.estado)}.`,
            'success'
          );
        },
        error: async (err) => {
          console.error('Error al cambiar el estado:', err);
          this.changingTo = null;
          this.isSavingNotes = false;

          const apiMessage =
            err?.error?.error?.message ??
            err?.error?.message ??
            (err.status === 403
              ? 'No tienes permiso para modificar este reporte.'
              : 'No se pudo actualizar el reporte.');

          await this.presentToast(apiMessage, 'danger');
        },
      });
  }

  private async presentToast(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}

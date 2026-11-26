import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FailureReportService } from '../../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../../models/failure-report.model';
import { ModalController, ToastController } from '@ionic/angular';
import { TechnicianPickerComponent } from '../../shared/technician-picker/technician-picker.component';
import { ReportPdfService } from '../../service/report-pdf.service';

@Component({
  selector: 'app-admin-report-detail',
  templateUrl: './admin-report-detail.page.html',
  styleUrls: ['./admin-report-detail.page.scss'],
  standalone: false
})
export class AdminReportDetailPage implements OnInit {

  report: FailureReport | null = null;
  isLoading = false;
  errorMessage: string | null = null;

  // Estado del botón de validar (loading propio,
  // distinto al loading general de la carga inicial)
  isValidating = false;
  isExportingPdf = false;

  private documentId: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private failureReportService: FailureReportService,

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
          console.log("getOne", response.data)
          this.report = response.data;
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

  confirmValidation() {
    if (!this.report || this.isValidating) {
      return;
    }

    this.isValidating = true;

    this.failureReportService
      .update(this.documentId, {
        validacion_usuario: true,
        fecha_validacion: new Date().toISOString(),
      })
      .subscribe({
        next: (response) => {
          this.report = response.data;
          this.isValidating = false;
        },
        error: (err) => {
          console.error('Error al validar conformidad:', err);
          this.errorMessage = 'No se pudo registrar tu validación. Intenta de nuevo.';
          this.isValidating = false;
        },
      });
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

  async openTechnicianPicker() {
    const modal = await this.modalController.create({
      component: TechnicianPickerComponent,
      componentProps: {
        currentTechnicianDocumentId: this.report?.tecnico_asignado?.documentId ?? null,
      },
      cssClass: 'technician-picker-modal',

    });

    await modal.present();

    const { data } = await modal.onDidDismiss();

    if (data?.technicianDocumentId) {
      this.assignTechnician(data.technicianDocumentId);
    }
  }

  private async assignTechnician(technicianDocumentId: string) {
    this.isLoading = true;

    this.failureReportService
      .assignTecnico(this.documentId, technicianDocumentId)
      .subscribe({
        next: async () => {
          // Recargar el reporte para reflejar el nuevo técnico y estado
          this.loadReport();

          const toast = await this.toastController.create({
            message: 'Técnico asignado correctamente',
            duration: 3000,
            color: 'success',
            position: 'bottom',
            icon: 'checkmark-circle-outline',
          });
          await toast.present();
        },
        error: async (err) => {
          console.error('Error al asignar técnico:', err);
          this.isLoading = false;

          const toast = await this.toastController.create({
            message: 'No se pudo asignar el técnico. Intenta de nuevo.',
            duration: 3000,
            color: 'danger',
            position: 'bottom',
            icon: 'alert-circle-outline',
          });
          await toast.present();
        },
      });
  }
}

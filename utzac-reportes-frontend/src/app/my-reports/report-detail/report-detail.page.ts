import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FailureReportService } from '../../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../../models/failure-report.model';
import { ReportPdfService } from '../../service/report-pdf.service';

// ============================================
// REPORT-DETAIL.PAGE.TS
//
// Muestra el detalle completo de un reporte de
// falla, identificado por documentId en la URL:
//   /tabs/my-reports/report-detail/:documentId
//
// Si el reporte ya fue atendido por un técnico
// (estado = "Resuelto") y aún no ha sido validado
// por el usuario, se muestra el botón de
// "Validar conformidad", que hace un PUT real
// actualizando validacion_usuario y fecha_validacion.
// ============================================

@Component({
  selector: 'app-report-detail',
  templateUrl: './report-detail.page.html',
  styleUrls: ['./report-detail.page.scss'],
  standalone: false,
})
export class ReportDetailPage implements OnInit {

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
    private reportPdfService: ReportPdfService
  ) {}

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
}
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FailureReportService } from '../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../models/failure-report.model';

@Component({
  selector: 'app-tecnico',
  templateUrl: './tecnico.page.html',
  styleUrls: ['./tecnico.page.scss'],
  standalone: false
})
export class TecnicoPage implements OnInit {

  reports: FailureReport[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  constructor(
    private failureReportService: FailureReportService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadReports();
  }

  loadReports() {
    this.isLoading = true;
    this.errorMessage = null;

    this.failureReportService
      .getAll({
        populate: 'edificio,departamento,tipo_solicitud',
        sort: 'fecha_hora:desc',
      })
      .subscribe({
        next: (response) => {
          this.reports = response.data;
          this.isLoading = false;
        },
        error: (err) => {
          console.error('Error al cargar el resumen:', err);
          this.errorMessage = 'No se pudo cargar tu resumen. Intenta de nuevo.';
          this.isLoading = false;
        },
      });
  }

  // --------------------------------------------
  // Contadores para las tarjetas resumen
  // --------------------------------------------
  get totalReports(): number {
    return this.reports.length;
  }

  get pendingCount(): number {
    return this.reports.filter(
      r => r.estado === 'Pendiente' || r.estado === 'Pendiente_Asignacion'
    ).length;
  }

  get inProgressCount(): number {
    return this.reports.filter(r => r.estado === 'En_Proceso').length;
  }

  get resolvedCount(): number {
    return this.reports.filter(r => r.estado === 'Resuelto').length;
  }

  // Reportes resueltos que el usuario todavía no valida.
  // Esto es justo lo que el PDF marca como acción exclusiva
  // del usuario (sección 4.6), así que se destaca aparte.
  get reportsAwaitingValidation(): FailureReport[] {
    return this.reports.filter(
      r => r.estado === 'Resuelto' && !r.validacion_usuario
    );
  }

  get hasReportsAwaitingValidation(): boolean {
    return this.reportsAwaitingValidation.length > 0;
  }

  // Los 3 reportes más recientes (ya vienen ordenados
  // por fecha_hora:desc desde el backend)
  get recentReports(): FailureReport[] {
    return this.reports.slice(0, 3);
  }

  // --------------------------------------------
  // Navegación
  // --------------------------------------------
  goToNewReport() {
    this.router.navigate(['/tabs/new-report']);
  }

  goToMyReports() {
    this.router.navigate(['/tabs/technician-reports']);
  }

  goToDetail(documentId: string) {
    this.router.navigate(['/tabs/technician-reports/technician-report-detail', documentId]);
  }

  // --------------------------------------------
  // Helpers visuales (mismos que en my-reports)
  // --------------------------------------------
  getStatusCardClass(estado: ReportStatus): string {
    switch (estado) {
      case 'Resuelto':
        return 'report-card--normal';
      case 'Pendiente':
        return 'report-card--critical';
      case 'En_Proceso':
      case 'Pendiente_Asignacion':
      default:
        return 'report-card--warning';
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

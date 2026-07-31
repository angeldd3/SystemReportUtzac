import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FailureReportService } from '../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../models/failure-report.model';
@Component({
  selector: 'app-admin-reports',
  templateUrl: './admin-reports.page.html',
  styleUrls: ['./admin-reports.page.scss'],
  standalone: false
})
export class AdminReportsPage implements OnInit {

  reports: FailureReport[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  // Filtro activo del ion-segment ('todos' por defecto)
  selectedFilter: string = 'todos';

  constructor(
    private failureReportService: FailureReportService,
    public router: Router
  ) { }

  ngOnInit() {
    this.loadReports();
  }

  // Lista visible según el filtro seleccionado.
  // Se recalcula automáticamente cada vez que
  // selectedFilter o reports cambian.
  get filteredReports(): FailureReport[] {
    if (this.selectedFilter === 'todos') {
      return this.reports;
    }
    if (this.selectedFilter === 'pendientes') {
      return this.reports.filter(r => r.estado === 'Pendiente');
    }
    if (this.selectedFilter === 'pendientes_asignacion') {
      return this.reports.filter(r => r.estado === 'Pendiente_Asignacion');
    }
    if (this.selectedFilter === 'proceso') {
      return this.reports.filter(r => r.estado === 'En_Proceso');
    }
    if (this.selectedFilter === 'resueltos') {
      return this.reports.filter(r => r.estado === 'Resuelto');
    }
    return this.reports;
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
          console.error('Error al cargar reportes:', err);
          this.errorMessage = 'No se pudieron cargar tus reportes. Intenta de nuevo.';
          this.isLoading = false;
        },
      });
  }

  handleRefresh(event: CustomEvent) {
    this.failureReportService
      .getAll({
        populate: 'edificio,departamento,tipo_solicitud',
        sort: 'fecha_hora:desc',
      })
      .subscribe({
        next: (response) => {
          this.reports = response.data;
          (event.target as HTMLIonRefresherElement).complete();
        },
        error: () => {
          (event.target as HTMLIonRefresherElement).complete();
        },
      });
  }

  goToDetail(documentId: string) {
    this.router.navigate(['/tabs/admin-reports/admin-report-detail', documentId]);
  }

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

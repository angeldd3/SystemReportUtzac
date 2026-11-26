import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { FailureReportService } from '../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../models/failure-report.model';

// ============================================
// DASHBOARD.PAGE.TS
//
// Pantalla de inicio del Usuario Final.
// Muestra:
//   - Tarjetas resumen (contadores por estado)
//   - Aviso si hay reportes resueltos sin validar
//   - Acceso directo a "Nuevo reporte"
//   - Los 3 reportes más recientes
//
// Reutiliza el mismo FailureReportService que
// "Mis reportes"; no necesita un servicio propio.
// ============================================

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false,
})
export class DashboardPage implements OnInit, OnDestroy {

  reports: FailureReport[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  constructor(
    private failureReportService: FailureReportService,
    private router: Router,
    private auth: AuthService
  ) {}

  // --------------------------------------------
  // Encabezado y conteos por estado (diseño UTZAC)
  // --------------------------------------------
  readonly listUrl = '/tabs/my-reports';

  get userName(): string {
    return this.auth.getUser()?.username ?? '';
  }

  get greeting(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  countOf(estado: string): number {
    return this.reports.filter(r => r.estado === estado).length;
  }

  get resolvedTotal(): number {
    return this.countOf('Resuelto');
  }

  /** Abre la lista de reportes con un filtro ya aplicado. */
  openList(filtro: string) {
    this.router.navigate([this.listUrl], { queryParams: { filtro } });
  }

  ngOnInit() {}

  // Recarga al entrar a la pantalla (también al regresar
  // con "atrás") y cada 30 s mientras está visible.
  private refreshTimer?: ReturnType<typeof setInterval>;

  ionViewWillEnter() {
    this.loadReports();
  }

  ionViewDidEnter() {
    this.stopAutoRefresh();
    this.refreshTimer = setInterval(() => this.loadReports(true), 30000);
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

  loadReports(silent = false) {
    // El indicador solo aparece si todavía no hay datos.
    this.isLoading = !silent && this.reports.length === 0;
    if (!silent) {
      this.errorMessage = null;
    }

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
    this.router.navigate(['/tabs/my-reports']);
  }

  goToDetail(documentId: string) {
    this.router.navigate(['/tabs/my-reports/report-detail', documentId]);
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
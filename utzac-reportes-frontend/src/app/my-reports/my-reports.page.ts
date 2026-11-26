import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FailureReportService } from '../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../models/failure-report.model';
import { AlertController, ToastController } from '@ionic/angular';
import { ReportPdfService } from '../service/report-pdf.service';
import { AuthService } from '../service/auth.service';
import { matchesSearch, filterLabel } from '../shared/report-list.utils';
import { finalize } from 'rxjs';


@Component({
  selector: 'app-my-reports',
  templateUrl: './my-reports.page.html',
  styleUrls: ['./my-reports.page.scss'],
  standalone: false,
})
export class MyReportsPage implements OnInit, OnDestroy {

  reports: FailureReport[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  // Filtro activo del ion-segment ('todos' por defecto)
  selectedFilter: string = 'todos';

  // Texto del buscador
  searchTerm = '';

  // Estado de las acciones de cada tarjeta
  busyId: string | null = null;
  isExportingPdf = false;

  constructor(
    private failureReportService: FailureReportService,
    private reportPdfService: ReportPdfService,
    private authService: AuthService,
    private alertController: AlertController,
    private toastController: ToastController,
    public router: Router
  ) { }

  ngOnInit() {}

  // Recarga al entrar a la pantalla (también al regresar
  // con "atrás") y cada 30 s mientras está visible.
  private refreshTimer?: ReturnType<typeof setInterval>;

  // Pestañas de filtro con su conteo (diseño UTZAC)
  readonly filterOptions: { key: string; label: string; estado?: string }[] = [
    { key: 'todos', label: 'Todos' },
    { key: 'pendientes_asignacion', label: 'Sin asignar', estado: 'Pendiente_Asignacion' },
    { key: 'proceso', label: 'En proceso', estado: 'En_Proceso' },
    { key: 'pendientes', label: 'Pendientes', estado: 'Pendiente' },
    { key: 'resueltos', label: 'Resueltos', estado: 'Resuelto' },
  ];

  countFor(opt: { estado?: string }): number {
    return opt.estado ? this.reports.filter(r => r.estado === opt.estado).length : this.reports.length;
  }

  setFilter(key: string) {
    this.selectedFilter = key;
  }

  clearSearch() {
    this.searchTerm = '';
  }

  ionViewWillEnter() {
    // Filtro que llega desde los conteos del inicio (?filtro=...)
    const filtro = this.router.parseUrl(this.router.url).queryParams['filtro'];
    if (filtro && this.filterOptions.some(o => o.key === filtro)) {
      this.selectedFilter = filtro;
    }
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

  // Lista visible según el filtro seleccionado.
  // Se recalcula automáticamente cada vez que
  // selectedFilter o reports cambian.
  // Lista visible: filtro por estado + buscador.
  get filteredReports(): FailureReport[] {
    return this.stateFilteredReports.filter(r =>
      matchesSearch(r, this.searchTerm)
    );
  }

  get stateFilteredReports(): FailureReport[] {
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

  loadReports(silent = false) {
    // El indicador solo aparece si todavía no hay datos.
    this.isLoading = !silent && this.reports.length === 0;
    if (!silent) {
      this.errorMessage = null;
    }

    this.failureReportService
      .getAll({
        populate: 'edificio,departamento,tipo_solicitud,tecnico_asignado,reportante',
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
        populate: 'edificio,departamento,tipo_solicitud,tecnico_asignado,reportante',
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
    this.router.navigate(['/tabs/my-reports/report-detail', documentId]);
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

  // ------------------------------------------
  // PDF
  // ------------------------------------------

  async downloadPdf(): Promise<void> {
    if (this.isExportingPdf) {
      return;
    }

    this.isExportingPdf = true;

    try {
      await this.reportPdfService.downloadList(this.filteredReports, {
        titulo: 'MIS REPORTES DE FALLA',
        filtro: filterLabel(this.selectedFilter, this.searchTerm),
        responsable: this.authService.getUser()?.username,
        nombreArchivo: 'mis_reportes',
      });
    } catch (error) {
      console.error('Error al generar el PDF:', error);
      await this.presentToast('No se pudo generar el PDF.', 'danger');
    } finally {
      this.isExportingPdf = false;
    }
  }

  async downloadReportPdf(report: FailureReport): Promise<void> {
    try {
      await this.reportPdfService.downloadReport(report);
    } catch (error) {
      console.error('Error al generar el PDF:', error);
      await this.presentToast('No se pudo generar el PDF.', 'danger');
    }
  }

  // Recarga la lista sin mostrar el indicador de carga.
  private refreshList(): void {
    this.failureReportService
      .getAll({
        populate: 'edificio,departamento,tipo_solicitud,tecnico_asignado,reportante',
        sort: 'fecha_hora:desc',
      })
      .subscribe({
        next: (response) => {
          this.reports = response.data;
        },
      });
  }

  private async presentToast(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color,
      duration: 3000,
      position: 'bottom',
    });
    await toast.present();
  }

  private getApiMessage(error: any, fallback: string): string {
    return error?.error?.error?.message ?? error?.error?.message ?? fallback;
  }

  // ------------------------------------------
  // Acciones por estado (Usuario)
  // ------------------------------------------

  canValidate(report: FailureReport): boolean {
    return report.estado === 'Resuelto' && !report.validacion_usuario;
  }

  async validateFromList(report: FailureReport): Promise<void> {
    if (!this.canValidate(report) || this.busyId) {
      return;
    }

    const alert = await this.alertController.create({
      header: 'Validar conformidad',
      message: `¿Confirmas que el servicio del reporte ${report.folio} se realizó correctamente?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Confirmar', handler: () => this.validate(report) },
      ],
    });

    await alert.present();
  }

  private validate(report: FailureReport): void {
    this.busyId = report.documentId;

    this.failureReportService
      .update(report.documentId, {
        validacion_usuario: true,
        fecha_validacion: new Date().toISOString(),
      })
      .pipe(finalize(() => (this.busyId = null)))
      .subscribe({
        next: async () => {
          this.refreshList();
          await this.presentToast('Conformidad registrada. ¡Gracias!', 'success');
        },
        error: async (err) => {
          console.error('Error al validar conformidad:', err);
          await this.presentToast(
            this.getApiMessage(err, 'No se pudo registrar tu validación.'),
            'danger'
          );
        },
      });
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
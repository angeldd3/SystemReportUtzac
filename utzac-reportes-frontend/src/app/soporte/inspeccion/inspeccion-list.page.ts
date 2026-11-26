import { Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';

import { AuthService } from '../../service/auth.service';
import { SoporteService } from '../../service/soporte.service';
import { ReportPdfService } from '../../service/report-pdf.service';
import { InspeccionSemanal } from '../../models/soporte.model';
import { countEstado, weekLabel } from './inspeccion-utils';

// ============================================
// INSPECCION-LIST.PAGE.TS
//
// Lista de inspecciones semanales. El técnico ve las
// suyas; el Administrador, las de todos.
// ============================================

@Component({
  selector: 'app-inspeccion-list',
  templateUrl: './inspeccion-list.page.html',
  styleUrls: ['./inspeccion.page.scss'],
  standalone: false,
})
export class InspeccionListPage implements OnDestroy {

  inspecciones: InspeccionSemanal[] = [];
  isLoading = false;
  errorMessage: string | null = null;
  exportingId: string | null = null;

  readonly weekLabel = weekLabel;
  readonly countEstado = countEstado;

  private refreshTimer?: ReturnType<typeof setInterval>;

  constructor(
    private soporteService: SoporteService,
    private reportPdfService: ReportPdfService,
    private authService: AuthService,
    private alertController: AlertController,
    private toastController: ToastController,
    private router: Router,
  ) {}

  get isAdmin(): boolean {
    return this.authService.getRoleType() === 'administrador';
  }

  get homeUrl(): string {
    return this.isAdmin ? '/tabs/admin' : '/tabs/tecnico';
  }

  ionViewWillEnter() {
    this.load();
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
    this.isLoading = !silent && this.inspecciones.length === 0;
    if (!silent) this.errorMessage = null;

    this.soporteService.getInspecciones().subscribe({
      next: (data) => {
        this.inspecciones = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error al cargar las inspecciones:', err);
        this.isLoading = false;
        if (!silent) {
          this.errorMessage = err.status === 403
            ? 'Tu rol no tiene permiso para las inspecciones. Reinicia Strapi para aplicar los permisos nuevos.'
            : 'No se pudieron cargar las inspecciones.';
        }
      },
    });
  }

  open(i: InspeccionSemanal) {
    this.router.navigate(['/tabs/inspeccion', i.documentId]);
  }

  create() {
    this.router.navigate(['/tabs/inspeccion/nueva']);
  }

  async downloadPdf(i: InspeccionSemanal) {
    this.exportingId = i.documentId;
    try {
      await this.reportPdfService.downloadInspeccion(i);
    } catch (error) {
      console.error('Error al generar el PDF:', error);
      await this.toast('No se pudo generar el PDF.', 'danger');
    } finally {
      this.exportingId = null;
    }
  }

  async confirmDelete(i: InspeccionSemanal) {
    const alert = await this.alertController.create({
      header: 'Eliminar inspección',
      message: `¿Eliminar la inspección de la semana ${weekLabel(i.fecha_inspeccion)}?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.soporteService.deleteInspeccion(i.documentId).subscribe({
              next: async () => {
                this.inspecciones = this.inspecciones.filter(x => x.documentId !== i.documentId);
                await this.toast('Inspección eliminada.', 'success');
              },
              error: async () => this.toast('No se pudo eliminar la inspección.', 'danger'),
            });
          },
        },
      ],
    });
    await alert.present();
  }

  private async toast(message: string, color: string) {
    const t = await this.toastController.create({ message, color, duration: 3000, position: 'bottom' });
    await t.present();
  }
}

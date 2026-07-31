import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FailureReportService } from '../../service/failure-report.service';
import { FailureReport, ReportStatus, AssetType } from '../../models/failure-report.model';
import { ModalController, ToastController, GestureController, Gesture } from '@ionic/angular';
import { TechnicianPickerComponent } from '../../shared/technician-picker/technician-picker.component';

@Component({
  selector: 'app-technician-report-detail',
  templateUrl: './technician-report-detail.page.html',
  styleUrls: ['./technician-report-detail.page.scss'],
  standalone: false
})
export class TechnicianReportDetailPage implements OnInit, OnDestroy {

  report: FailureReport | null = null;
  isLoading = false;
  errorMessage: string | null = null;

  // Estado del botón de validar (loading propio,
  // distinto al loading general de la carga inicial)
  isValidating = false;
  isChangingStatus = false;
  diagnosticoTecnico = '';
  materialRequerido = '';

  @ViewChild('holdBtn', { read: ElementRef })
  set holdBtn(element: ElementRef<HTMLElement> | undefined) {
    this.destroyHoldGesture();

    if (element) {
      this.createHoldGesture(element.nativeElement);
    }
  }

  private holdGesture?: Gesture;
  private holdTimeout?: ReturnType<typeof setTimeout>;

  private documentId: string = '';

  readonly HOLD_DURATION = 1800;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private failureReportService: FailureReportService,
    private gestureCtrl: GestureController,
    private modalController: ModalController,
    private toastController: ToastController
  ) { }

  ngOnInit() {
    this.documentId = this.route.snapshot.paramMap.get('documentId') || '';

    if (!this.documentId) {
      this.errorMessage = 'No se especificó un reporte válido.';
      return;
    }

    this.loadReport();
  }



  private createHoldGesture(
    button: HTMLElement
  ): void {
    const wrapper = button.closest(
      '.hold-confirm-wrap'
    ) as HTMLElement | null;

    if (!wrapper) {
      return;
    }

    this.holdGesture = this.gestureCtrl.create(
      {
        el: button,
        threshold: 0,
        gestureName: 'hold-to-confirm-status',
        disableScroll: true,

        canStart: () => {
          return (
            this.canHoldToChangeStatus &&
            !this.isChangingStatus
          );
        },

        onStart: () => {
          this.clearHoldTimeout();

          wrapper.classList.remove('holding');

          // Fuerza el reinicio de la animación.
          void wrapper.offsetWidth;

          wrapper.classList.add('holding');

          this.holdTimeout = setTimeout(() => {
            wrapper.classList.remove('holding');

            void this.holdToConfirmStatus();
          }, this.HOLD_DURATION);
        },

        onEnd: () => {
          wrapper.classList.remove('holding');
          this.clearHoldTimeout();
        },
      },
      true
    );

    this.holdGesture.enable(true);
  }

  private clearHoldTimeout(): void {
    if (this.holdTimeout) {
      clearTimeout(this.holdTimeout);
      this.holdTimeout = undefined;
    }
  }

  private destroyHoldGesture(): void {
    this.clearHoldTimeout();
    this.holdGesture?.destroy();
    this.holdGesture = undefined;
  }

  ngOnDestroy(): void {
    this.destroyHoldGesture();
  }

  loadReport() {
    this.isLoading = true;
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

  get canChangeStatus(): boolean {
    if (!this.report) {
      return false;
    }

    return (
      this.report.estado === 'En_Proceso' ||
      this.report.estado === 'Pendiente'
    );
  }

  get requiresTechnicalData(): boolean {
    return !!this.report &&
      this.report.estado === 'En_Proceso' &&
      !this.report.ciclo_pendiente_completado;
  }

  get technicalDataComplete(): boolean {
    return (
      this.diagnosticoTecnico.trim().length > 0 &&
      this.materialRequerido.trim().length > 0
    );
  }

  get canHoldToChangeStatus(): boolean {
    if (!this.canChangeStatus) {
      return false;
    }

    if (
      this.requiresTechnicalData &&
      !this.technicalDataComplete
    ) {
      return false;
    }

    return true;
  }

  get holdButtonLabel(): string {
    if (!this.report) {
      return 'Cambiar estado';
    }

    if (
      this.report.estado === 'En_Proceso' &&
      !this.report.ciclo_pendiente_completado
    ) {
      return 'Mantén para poner pendiente';
    }

    if (this.report.estado === 'Pendiente') {
      return 'Mantén para reanudar';
    }

    if (
      this.report.estado === 'En_Proceso' &&
      this.report.ciclo_pendiente_completado
    ) {
      return 'Mantén para resolver';
    }

    return 'Cambiar estado';
  }

  async holdToConfirmStatus(): Promise<void> {
    if (
      !this.report ||
      !this.canHoldToChangeStatus ||
      this.isChangingStatus
    ) {
      return;
    }

    this.isChangingStatus = true;

    const payload: {
      diagnostico_tecnico?: string;
      material_requerido?: string;
    } = {};

    // Solo se envían los campos durante:
    // En_Proceso inicial → Pendiente.
    if (this.requiresTechnicalData) {
      payload.diagnostico_tecnico =
        this.diagnosticoTecnico.trim();

      payload.material_requerido =
        this.materialRequerido.trim();
    }

    this.failureReportService
      .advanceStatus(this.documentId, payload)
      .subscribe({
        next: async (response) => {
          this.report = response.data;

          this.diagnosticoTecnico =
            response.data.diagnostico_tecnico ??
            this.diagnosticoTecnico;

          this.materialRequerido =
            response.data.material_requerido ??
            this.materialRequerido;

          this.isChangingStatus = false;

          let message =
            'Estado actualizado correctamente.';

          switch (response.data.estado) {
            case 'Pendiente':
              message =
                'Diagnóstico registrado. El reporte cambió a Pendiente.';
              break;

            case 'En_Proceso':
              message =
                'El reporte volvió a estar En proceso.';
              break;

            case 'Resuelto':
              message =
                'El reporte fue marcado como Resuelto.';
              break;
          }

          const toast =
            await this.toastController.create({
              message,
              duration: 3000,
              color: 'success',
              position: 'bottom',
              icon: 'checkmark-circle-outline',
            });

          await toast.present();
        },

        error: async (err) => {
          console.error('Error al cambiar el estado:', {
            status: err.status,
            url: err.url,
            response: err.error,
          });

          this.isChangingStatus = false;

          const apiMessage =
            err?.error?.error?.message ??
            err?.error?.message ??
            (
              err.status === 403
                ? 'No tienes permiso para modificar este reporte.'
                : 'No se pudo cambiar el estado del reporte.'
            );

          const toast =
            await this.toastController.create({
              message: apiMessage,
              duration: 3500,
              color: 'danger',
              position: 'bottom',
              icon: 'alert-circle-outline',
            });

          await toast.present();
        },
      });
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

import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { ToastController, LoadingController } from '@ionic/angular';
import { FailureReportService } from '../service/failure-report.service';
import { AssetType, CreateFailureReportPayload } from '../models/failure-report.model';

// ============================================
// NEW-REPORT.PAGE.TS
//
// Pantalla para levantar un nuevo reporte de falla.
// Flujo en 3 pasos (stepper lineal):
//   Paso 1 — Ubicación (edificio, departamento)
//   Paso 2 — Activo y falla (tipo activo, specs, descripción, tipo solicitud)
//   Paso 3 — Confirmación / resumen antes de enviar
//
// Al enviar hace POST a /api/reporte-fallas con
// los datos del formulario + folio generado en cliente.
// ============================================

export interface EdificioOption {
  documentId: string;
  nombre: string;
}

export interface DepartamentoOption {
  documentId: string;
  nombre: string;
}

export interface TipoSolicitudOption {
  documentId: string;
  nombre: string;
}

@Component({
  selector: 'app-new-report',
  templateUrl: './new-report.page.html',
  styleUrls: ['./new-report.page.scss'],
  standalone: false,
})
export class NewReportPage implements OnInit {

  // --------------------------------------------
  // Estado del stepper
  // --------------------------------------------
  currentStep = 1;
  totalSteps = 3;

  // --------------------------------------------
  // Campos del formulario
  // --------------------------------------------
  // Paso 1
  selectedEdificioId: string = '';
  selectedDepartamentoId: string = '';

  // Paso 2
  selectedTipoActivo: AssetType | '' = '';
  especificacionesEquipo: string = '';
  descripcionActivo: string = '';
  descripcionFalla: string = '';
  selectedTipoSolicitudId: string = '';

  // --------------------------------------------
  // Opciones de los selects (se cargan del API)
  // --------------------------------------------
  edificios: EdificioOption[] = [];
  departamentos: DepartamentoOption[] = [];
  tiposSolicitud: TipoSolicitudOption[] = [];

  tiposActivo: { value: AssetType; label: string; icon: string }[] = [
    { value: 'Equipo',          label: 'Equipo',         icon: 'desktop-outline'  },
    { value: 'Mobiliario',      label: 'Mobiliario',     icon: 'easel-outline'    },
    { value: 'Instalaciones',   label: 'Instalaciones',  icon: 'flash-outline'    },
  ];

  // --------------------------------------------
  // Estados de UI
  // --------------------------------------------
  isLoadingCatalogs = false;
  isSubmitting = false;
  errorMessage: string | null = null;

  constructor(
    private failureReportService: FailureReportService,
    private router: Router,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private navCtrl: NavController,
  ) {}

  ngOnInit() {}

  // Cada vez que se entra: catálogos actualizados y
  // formulario limpio.
  ionViewWillEnter() {
    if (!this.isSubmitting) {
      this.resetForm();
    }
    this.loadCatalogs();
  }

  private resetForm(): void {
    this.currentStep = 1;
    this.selectedEdificioId = '';
    this.selectedDepartamentoId = '';
    this.selectedTipoActivo = '';
    this.especificacionesEquipo = '';
    this.descripcionActivo = '';
    this.descripcionFalla = '';
    this.selectedTipoSolicitudId = '';
    this.errorMessage = null;
  }

  // --------------------------------------------
  // Carga de catálogos
  // --------------------------------------------
  loadCatalogs() {
    this.isLoadingCatalogs = true;

    // Edificios
    this.failureReportService.getEdificios().subscribe({
      next: (res) => {
        this.edificios = res.data.map((e: any) => ({
          documentId: e.documentId,
          nombre: e.nombre,
        }));
      },
      error: () => {
        this.showToast('No se pudieron cargar los edificios.', 'danger');
      },
    });

    // Departamentos (todos; se podrían filtrar por edificio si la API lo permite)
    this.failureReportService.getDepartamentos().subscribe({
      next: (res) => {
        this.departamentos = res.data.map((d: any) => ({
          documentId: d.documentId,
          nombre: d.nombre,
        }));
      },
      error: () => {
        this.showToast('No se pudieron cargar los departamentos.', 'danger');
      },
    });

    // Tipos de solicitud
    this.failureReportService.getTiposSolicitud().subscribe({
      next: (res) => {
        this.tiposSolicitud = res.data.map((t: any) => ({
          documentId: t.documentId,
          nombre: t.nombre,
        }));
        this.isLoadingCatalogs = false;
      },
      error: () => {
        this.showToast('No se pudieron cargar los tipos de solicitud.', 'danger');
        this.isLoadingCatalogs = false;
      },
    });
  }

  // --------------------------------------------
  // Navegación entre pasos
  // --------------------------------------------
  nextStep() {
    if (!this.isCurrentStepValid()) return;
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
    }
  }

  prevStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  goToStep(step: number) {
    // Solo permite ir a pasos ya completados
    if (step < this.currentStep) {
      this.currentStep = step;
    }
  }

  // --------------------------------------------
  // Validación por paso
  // --------------------------------------------
  isCurrentStepValid(): boolean {
    switch (this.currentStep) {
      case 1:
        return !!this.selectedEdificioId && !!this.selectedDepartamentoId;
      case 2:
        return (
          !!this.selectedTipoActivo &&
          !!this.descripcionActivo.trim() &&
          !!this.descripcionFalla.trim() &&
          !!this.selectedTipoSolicitudId
        );
      case 3:
        return true; // Paso de confirmación siempre válido
      default:
        return false;
    }
  }

  isStepCompleted(step: number): boolean {
    if (step >= this.currentStep) return false;
    return true;
  }

  // --------------------------------------------
  // Helpers de nombres para el resumen
  // --------------------------------------------
  get edificioNombre(): string {
    return this.edificios.find(e => e.documentId === this.selectedEdificioId)?.nombre ?? '—';
  }

  get departamentoNombre(): string {
    return this.departamentos.find(d => d.documentId === this.selectedDepartamentoId)?.nombre ?? '—';
  }

  get tipoSolicitudNombre(): string {
    return this.tiposSolicitud.find(t => t.documentId === this.selectedTipoSolicitudId)?.nombre ?? '—';
  }

  // Texto de ayuda según el tipo de activo elegido
  get descripcionActivoPlaceholder(): string {
    switch (this.selectedTipoActivo) {
      case 'Equipo': return 'Ej. Computadora de escritorio, proyector, impresora';
      case 'Mobiliario': return 'Ej. Silla, mesa, pizarrón';
      case 'Instalaciones': return 'Ej. Contacto eléctrico, lámpara, puerta';
      default: return '';
    }
  }

  get tipoActivoLabel(): string {
    return this.tiposActivo.find(t => t.value === this.selectedTipoActivo)?.label ?? '—';
  }

  get tipoActivoIcon(): string {
    return this.tiposActivo.find(t => t.value === this.selectedTipoActivo)?.icon ?? 'help-outline';
  }

  // --------------------------------------------
  // Enviar reporte
  // --------------------------------------------
  async submitReport() {
    if (this.isSubmitting) return;

    const loading = await this.loadingController.create({
      message: 'Enviando reporte...',
      spinner: 'crescent',
    });
    await loading.present();

    this.isSubmitting = true;

    const folio = this.generateFolio();
    const now = new Date().toISOString();

const payload: CreateFailureReportPayload = {
  folio,
  fecha_hora: now,
  tipo_activo: this.selectedTipoActivo as AssetType,
  descripcion_activo: this.descripcionActivo.trim(),
  especificaciones_equipo: this.especificacionesEquipo.trim() || undefined,
  descripcion_falla: this.descripcionFalla.trim(),
  estado: 'Pendiente_Asignacion',
  validacion_usuario: false,
  edificio:       { connect: [this.selectedEdificioId] },
  departamento:   { connect: [this.selectedDepartamentoId] },
  tipo_solicitud: { connect: [this.selectedTipoSolicitudId] },
};
this.failureReportService.create(payload).subscribe({
      next: async () => {
        await loading.dismiss();
        this.isSubmitting = false;
        await this.showToast(`Reporte ${folio} enviado correctamente.`, 'success');
        this.resetForm();
        // replaceUrl: el formulario sale del historial, así
        // "atrás" regresa al inicio y no a "Enviar reporte".
        this.router.navigate(['/tabs/my-reports'], { replaceUrl: true });
      },
      error: async (err) => {
        console.error('Error al crear el reporte:', err);
        await loading.dismiss();
        this.isSubmitting = false;
        this.showToast('No se pudo enviar el reporte. Intenta de nuevo.', 'danger');
      },
    });
  }

  // --------------------------------------------
  // Generar folio RFC-YYYYMMDD-XXXX
  // --------------------------------------------
  private generateFolio(): string {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `RF-${date}-${rand}`;
  }

  // --------------------------------------------
  // Toast helper
  // --------------------------------------------
  private async showToast(message: string, color: 'success' | 'danger' | 'warning') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color,
      position: 'top',
    });
    await toast.present();
  }

  // --------------------------------------------
  // Cancelar y volver al dashboard
  // --------------------------------------------
  cancel() {
    this.resetForm();
    this.navCtrl.navigateBack('/tabs/dashboard');
  }
}
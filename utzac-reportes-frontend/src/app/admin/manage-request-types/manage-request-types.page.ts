import { Component } from '@angular/core';
import {
  AlertController,
  ToastController,
} from '@ionic/angular';
import { finalize } from 'rxjs';

import { TipoSolicitudService } from
  '../../service/tipo-solicitud.service';

import { TipoSolicitud } from
  '../../models/tipo-solicitud.model';

@Component({
  selector: 'app-manage-request-types',
  templateUrl: './manage-request-types.page.html',
  styleUrls: ['./manage-request-types.page.scss'],
  standalone: false,
})
export class ManageRequestTypesPage {

  requestTypes: TipoSolicitud[] = [];

  isLoading = false;
  isSaving = false;
  deletingDocumentId: string | null = null;

  errorMessage: string | null = null;
  searchTerm = '';

  isFormOpen = false;
  editingRequestType: TipoSolicitud | null = null;

  formNombre = '';

  constructor(
    private tipoSolicitudService:
      TipoSolicitudService,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  ionViewWillEnter(): void {
    this.loadRequestTypes();
  }

  get filteredRequestTypes(): TipoSolicitud[] {
    const query = this.searchTerm
      .trim()
      .toLowerCase();

    if (!query) {
      return this.requestTypes;
    }

    return this.requestTypes.filter(
      requestType =>
        requestType.nombre
          .toLowerCase()
          .includes(query)
    );
  }

  get canSave(): boolean {
    return (
      this.formNombre.trim().length > 0 &&
      !this.isSaving
    );
  }

  loadRequestTypes(event?: any): void {
    if (!event) {
      this.isLoading = true;
    }

    this.errorMessage = null;

    this.tipoSolicitudService
      .getAll({
        sort: 'nombre:asc',
        pageSize: 100,
      })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          event?.target?.complete();
        })
      )
      .subscribe({
        next: response => {
          this.requestTypes = response.data;
        },
        error: error => {
          console.error(
            'Error al obtener tipos de solicitud:',
            error
          );

          this.errorMessage =
            'No se pudieron cargar los tipos de solicitud.';
        },
      });
  }

  openCreate(): void {
    this.editingRequestType = null;
    this.formNombre = '';
    this.isFormOpen = true;
  }

  openEdit(requestType: TipoSolicitud): void {
    this.editingRequestType = requestType;
    this.formNombre = requestType.nombre;
    this.isFormOpen = true;
  }

  closeForm(): void {
    if (this.isSaving) {
      return;
    }

    this.isFormOpen = false;
    this.editingRequestType = null;
    this.formNombre = '';
  }

  save(): void {
    const nombre = this.formNombre.trim();

    if (!nombre || this.isSaving) {
      return;
    }

    this.isSaving = true;

    const request$ = this.editingRequestType
      ? this.tipoSolicitudService.update(
          this.editingRequestType.documentId,
          { nombre }
        )
      : this.tipoSolicitudService.create({
          nombre,
        });

    request$
      .pipe(
        finalize(() => {
          this.isSaving = false;
        })
      )
      .subscribe({
        next: async () => {
          const wasEditing =
            Boolean(this.editingRequestType);

          this.closeForm();
          this.loadRequestTypes();

          await this.presentToast(
            wasEditing
              ? 'Tipo de solicitud actualizado correctamente.'
              : 'Tipo de solicitud creado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al guardar tipo de solicitud:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo guardar el tipo de solicitud.'
            ),
            'danger'
          );
        },
      });
  }

  async confirmDelete(
    requestType: TipoSolicitud
  ): Promise<void> {
    const alert =
      await this.alertController.create({
        header: 'Eliminar tipo de solicitud',
        message:
          `¿Deseas eliminar “${requestType.nombre}”?`,
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
          },
          {
            text: 'Eliminar',
            role: 'destructive',
            handler: () => {
              this.deleteRequestType(requestType);
            },
          },
        ],
      });

    await alert.present();
  }

  private deleteRequestType(
    requestType: TipoSolicitud
  ): void {
    this.deletingDocumentId =
      requestType.documentId;

    this.tipoSolicitudService
      .delete(requestType.documentId)
      .pipe(
        finalize(() => {
          this.deletingDocumentId = null;
        })
      )
      .subscribe({
        next: async () => {
          this.requestTypes =
            this.requestTypes.filter(
              item =>
                item.documentId !==
                requestType.documentId
            );

          await this.presentToast(
            'Tipo de solicitud eliminado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al eliminar tipo de solicitud:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo eliminar el tipo de solicitud.'
            ),
            'danger'
          );
        },
      });
  }

  private getApiMessage(
    error: any,
    fallback: string
  ): string {
    return (
      error?.error?.error?.message ??
      error?.error?.message ??
      fallback
    );
  }

  private async presentToast(
    message: string,
    color: string
  ): Promise<void> {
    const toast =
      await this.toastController.create({
        message,
        color,
        duration: 2800,
        position: 'bottom',
      });

    await toast.present();
  }
}
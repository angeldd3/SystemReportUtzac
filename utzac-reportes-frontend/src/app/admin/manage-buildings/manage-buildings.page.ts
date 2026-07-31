import { Component } from '@angular/core';
import {
  AlertController,
  ToastController,
} from '@ionic/angular';
import { finalize } from 'rxjs';

import { EdificioService } from
  '../../service/edificio.service';

import { Edificio } from
  '../../models/edificio.model';

@Component({
  selector: 'app-manage-buildings',
  templateUrl: './manage-buildings.page.html',
  styleUrls: ['./manage-buildings.page.scss'],
  standalone: false,
})
export class ManageBuildingsPage {

  buildings: Edificio[] = [];

  isLoading = false;
  isSaving = false;
  deletingDocumentId: string | null = null;

  errorMessage: string | null = null;
  searchTerm = '';

  isFormOpen = false;
  editingBuilding: Edificio | null = null;

  formClave = '';
  formNombre = '';

  constructor(
    private edificioService: EdificioService,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  ionViewWillEnter(): void {
    this.loadBuildings();
  }

  get filteredBuildings(): Edificio[] {
    const query = this.searchTerm
      .trim()
      .toLowerCase();

    if (!query) {
      return this.buildings;
    }

    return this.buildings.filter(building =>
      building.nombre
        .toLowerCase()
        .includes(query) ||
      building.clave
        .toLowerCase()
        .includes(query)
    );
  }

  get canSave(): boolean {
    return (
      this.formClave.trim().length > 0 &&
      this.formNombre.trim().length > 0 &&
      !this.isSaving
    );
  }

  loadBuildings(event?: any): void {
    if (!event) {
      this.isLoading = true;
    }

    this.errorMessage = null;

    this.edificioService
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
          this.buildings = response.data;
        },
        error: error => {
          console.error(
            'Error al obtener edificios:',
            error
          );

          this.errorMessage =
            'No se pudieron cargar los edificios.';
        },
      });
  }

  openCreate(): void {
    this.editingBuilding = null;
    this.formClave = '';
    this.formNombre = '';
    this.isFormOpen = true;
  }

  openEdit(building: Edificio): void {
    this.editingBuilding = building;
    this.formClave = building.clave;
    this.formNombre = building.nombre;
    this.isFormOpen = true;
  }

  closeForm(): void {
    if (this.isSaving) {
      return;
    }

    this.isFormOpen = false;
    this.editingBuilding = null;
    this.formClave = '';
    this.formNombre = '';
  }

  save(): void {
    const clave = this.formClave
      .trim()
      .toUpperCase();

    const nombre = this.formNombre.trim();

    if (!clave || !nombre || this.isSaving) {
      return;
    }

    this.isSaving = true;

    const request$ = this.editingBuilding
      ? this.edificioService.update(
          this.editingBuilding.documentId,
          {
            clave,
            nombre,
          }
        )
      : this.edificioService.create({
          clave,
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
            Boolean(this.editingBuilding);

          this.closeForm();
          this.loadBuildings();

          await this.presentToast(
            wasEditing
              ? 'Edificio actualizado correctamente.'
              : 'Edificio creado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al guardar edificio:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo guardar el edificio.'
            ),
            'danger'
          );
        },
      });
  }

  async confirmDelete(
    building: Edificio
  ): Promise<void> {
    const alert =
      await this.alertController.create({
        header: 'Eliminar edificio',
        message:
          `¿Deseas eliminar “${building.nombre}”?`,
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
          },
          {
            text: 'Eliminar',
            role: 'destructive',
            handler: () => {
              this.deleteBuilding(building);
            },
          },
        ],
      });

    await alert.present();
  }

  private deleteBuilding(
    building: Edificio
  ): void {
    this.deletingDocumentId =
      building.documentId;

    this.edificioService
      .delete(building.documentId)
      .pipe(
        finalize(() => {
          this.deletingDocumentId = null;
        })
      )
      .subscribe({
        next: async () => {
          this.buildings =
            this.buildings.filter(
              item =>
                item.documentId !==
                building.documentId
            );

          await this.presentToast(
            'Edificio eliminado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al eliminar edificio:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo eliminar el edificio.'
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
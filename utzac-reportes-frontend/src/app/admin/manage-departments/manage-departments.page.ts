import { Component } from '@angular/core';
import {
  AlertController,
  ToastController,
} from '@ionic/angular';
import { finalize } from 'rxjs';

import { DepartamentoService } from
  '../../service/departamento.service';

import { Departamento } from
  '../../models/departamento.model';

@Component({
  selector: 'app-manage-departments',
  templateUrl: './manage-departments.page.html',
  styleUrls: ['./manage-departments.page.scss'],
  standalone: false,
})
export class ManageDepartmentsPage {

  departments: Departamento[] = [];

  isLoading = false;
  isSaving = false;
  deletingDocumentId: string | null = null;

  errorMessage: string | null = null;
  searchTerm = '';

  isFormOpen = false;
  editingDepartment: Departamento | null = null;

  formNombre = '';

  constructor(
    private departamentoService: DepartamentoService,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  ionViewWillEnter(): void {
    this.loadDepartments();
  }

  get filteredDepartments(): Departamento[] {
    const query = this.searchTerm
      .trim()
      .toLowerCase();

    if (!query) {
      return this.departments;
    }

    return this.departments.filter(
      department =>
        department.nombre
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

  loadDepartments(event?: any): void {
    if (!event) {
      this.isLoading = true;
    }

    this.errorMessage = null;

    this.departamentoService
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
          this.departments = response.data;
        },
        error: error => {
          console.error(
            'Error al obtener departamentos:',
            error
          );

          this.errorMessage =
            'No se pudieron cargar los departamentos.';
        },
      });
  }

  openCreate(): void {
    this.editingDepartment = null;
    this.formNombre = '';
    this.isFormOpen = true;
  }

  openEdit(department: Departamento): void {
    this.editingDepartment = department;
    this.formNombre = department.nombre;
    this.isFormOpen = true;
  }

  closeForm(): void {
    if (this.isSaving) {
      return;
    }

    this.isFormOpen = false;
    this.editingDepartment = null;
    this.formNombre = '';
  }

  save(): void {
    const nombre = this.formNombre.trim();

    if (!nombre || this.isSaving) {
      return;
    }

    this.isSaving = true;

    const request$ = this.editingDepartment
      ? this.departamentoService.update(
          this.editingDepartment.documentId,
          { nombre }
        )
      : this.departamentoService.create({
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
            Boolean(this.editingDepartment);

          this.closeForm();
          this.loadDepartments();

          await this.presentToast(
            wasEditing
              ? 'Departamento actualizado correctamente.'
              : 'Departamento creado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al guardar departamento:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo guardar el departamento.'
            ),
            'danger'
          );
        },
      });
  }

  async confirmDelete(
    department: Departamento
  ): Promise<void> {
    const alert =
      await this.alertController.create({
        header: 'Eliminar departamento',
        message:
          `¿Deseas eliminar “${department.nombre}”?`,
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
          },
          {
            text: 'Eliminar',
            role: 'destructive',
            handler: () => {
              this.deleteDepartment(department);
            },
          },
        ],
      });

    await alert.present();
  }

  private deleteDepartment(
    department: Departamento
  ): void {
    this.deletingDocumentId =
      department.documentId;

    this.departamentoService
      .delete(department.documentId)
      .pipe(
        finalize(() => {
          this.deletingDocumentId = null;
        })
      )
      .subscribe({
        next: async () => {
          this.departments =
            this.departments.filter(
              item =>
                item.documentId !==
                department.documentId
            );

          await this.presentToast(
            'Departamento eliminado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al eliminar departamento:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo eliminar el departamento.'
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
import { Component } from '@angular/core';
import {
  AlertController,
  ToastController,
} from '@ionic/angular';
import {
  finalize,
  forkJoin,
} from 'rxjs';

import { UsersService } from
  '../../service/users.service';

import { AuthService } from
  '../../service/auth.service';

import {
  User,
  UserRole,
  CreateUserPayload,
  UpdateUserPayload,
} from '../../models/user.model';

@Component({
  selector: 'app-manage-users',
  templateUrl: './manage-users.page.html',
  styleUrls: ['./manage-users.page.scss'],
  standalone: false,
})
export class ManageUsersPage {

  users: User[] = [];
  roles: UserRole[] = [];

  isLoading = false;
  isSaving = false;
  deletingUserId: number | null = null;

  errorMessage: string | null = null;
  searchTerm = '';

  isFormOpen = false;
  editingUser: User | null = null;

  formUsername = '';
  formEmail = '';
  formTelefono = '';
  formPassword = '';
  formRoleId: number | null = null;
  formConfirmed = true;
  formBlocked = false;

  /** Nombre del rol con acentos para mostrar ("Tecnico" → "Técnico"). */
  roleLabel(name?: string | null): string {
    if (!name) return 'Sin rol';
    const map: Record<string, string> = {
      tecnico: 'Técnico', 'técnico': 'Técnico',
      administrador: 'Administrador', usuario: 'Usuario', authenticated: 'Usuario',
    };
    return map[name.toLowerCase()] ?? name;
  }

  constructor(
    private usersService: UsersService,
    private authService: AuthService,
    private alertController: AlertController,
    private toastController: ToastController,
  ) {}

  ionViewWillEnter(): void {
    this.loadData();
  }

  get filteredUsers(): User[] {
    const query = this.searchTerm
      .trim()
      .toLowerCase();

    if (!query) {
      return this.users;
    }

    return this.users.filter(user => {
      const roleName =
        user.role?.name?.toLowerCase() ?? '';

      return (
        user.username
          .toLowerCase()
          .includes(query) ||
        user.email
          .toLowerCase()
          .includes(query) ||
        roleName.includes(query)
      );
    });
  }

  get assignableRoles(): UserRole[] {
    return this.roles.filter(
      role => role.type !== 'public'
    );
  }

  // Vacío o con al menos 10 dígitos
  get isTelefonoValid(): boolean {
    const digits = this.formTelefono.replace(/\D/g, '');
    return digits.length === 0 || (digits.length >= 10 && digits.length <= 15);
  }

  get canSave(): boolean {
    const basicDataComplete =
      this.formUsername.trim().length > 0 &&
      this.formEmail.trim().length > 0 &&
      this.isTelefonoValid &&
      this.formRoleId !== null;

    const passwordComplete =
      Boolean(this.editingUser) ||
      this.formPassword.trim().length >= 6;

    return (
      basicDataComplete &&
      passwordComplete &&
      !this.isSaving
    );
  }

  loadData(event?: any): void {
    if (!event) {
      this.isLoading = true;
    }

    this.errorMessage = null;

    forkJoin({
      users: this.usersService.getAllWithRole(),
      roles: this.usersService.getRoles(),
    })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          event?.target?.complete();
        })
      )
      .subscribe({
        next: response => {
          this.users = response.users;
          this.roles = response.roles.roles;
        },
        error: error => {
          console.error(
            'Error al cargar usuarios:',
            error
          );

          this.errorMessage =
            'No se pudieron cargar los usuarios.';
        },
      });
  }

  openCreate(): void {
    this.editingUser = null;

    this.formUsername = '';
    this.formEmail = '';
    this.formTelefono = '';
    this.formPassword = '';
    this.formRoleId =
      this.assignableRoles[0]?.id ?? null;

    this.formConfirmed = true;
    this.formBlocked = false;

    this.isFormOpen = true;
  }

  openEdit(user: User): void {
    this.editingUser = user;

    this.formUsername = user.username;
    this.formEmail = user.email;
    this.formTelefono = user.telefono ?? '';
    this.formPassword = '';
    this.formRoleId = user.role?.id ?? null;

    this.formConfirmed = user.confirmed;
    this.formBlocked = user.blocked;

    this.isFormOpen = true;
  }

  closeForm(): void {
    if (this.isSaving) {
      return;
    }

    this.isFormOpen = false;
    this.editingUser = null;

    this.formUsername = '';
    this.formEmail = '';
    this.formTelefono = '';
    this.formPassword = '';
    this.formRoleId = null;
    this.formConfirmed = true;
    this.formBlocked = false;
  }

  save(): void {
    const username = this.formUsername.trim();
    const email = this.formEmail
      .trim()
      .toLowerCase();

    const password = this.formPassword.trim();
    const telefono = this.formTelefono.trim() || null;

    if (
      !username ||
      !email ||
      this.formRoleId === null ||
      this.isSaving
    ) {
      return;
    }

    this.isSaving = true;

    if (this.editingUser) {
      const payload: UpdateUserPayload = {
        username,
        email,
        telefono,
        role: this.formRoleId,
        confirmed: this.formConfirmed,
        blocked: this.formBlocked,
      };

      if (password) {
        payload.password = password;
      }

      this.usersService
        .update(
          this.editingUser.id,
          payload
        )
        .pipe(
          finalize(() => {
            this.isSaving = false;
          })
        )
        .subscribe({
          next: async () => {
            this.closeForm();
            this.loadData();

            await this.presentToast(
              'Usuario actualizado correctamente.',
              'success'
            );
          },
          error: async error => {
            await this.handleSaveError(error);
          },
        });

      return;
    }

    if (!password) {
      this.isSaving = false;
      return;
    }

    const payload: CreateUserPayload = {
      username,
      email,
      password,
      telefono,
      role: this.formRoleId,
      confirmed: this.formConfirmed,
      blocked: this.formBlocked,
      provider: 'local',
    };

    this.usersService
      .create(payload)
      .pipe(
        finalize(() => {
          this.isSaving = false;
        })
      )
      .subscribe({
        next: async () => {
          this.closeForm();
          this.loadData();

          await this.presentToast(
            'Usuario creado correctamente.',
            'success'
          );
        },
        error: async error => {
          await this.handleSaveError(error);
        },
      });
  }

  isCurrentUser(user: User): boolean {
    return (
      this.authService.getUser()?.id === user.id
    );
  }

  async confirmDelete(
    user: User
  ): Promise<void> {
    if (this.isCurrentUser(user)) {
      await this.presentToast(
        'No puedes eliminar tu propia cuenta.',
        'warning'
      );
      return;
    }

    const alert =
      await this.alertController.create({
        header: 'Eliminar usuario',
        message:
          `¿Deseas eliminar a “${user.username}”?`,
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
          },
          {
            text: 'Eliminar',
            role: 'destructive',
            handler: () => {
              this.deleteUser(user);
            },
          },
        ],
      });

    await alert.present();
  }

  private deleteUser(user: User): void {
    this.deletingUserId = user.id;

    this.usersService
      .delete(user.id)
      .pipe(
        finalize(() => {
          this.deletingUserId = null;
        })
      )
      .subscribe({
        next: async () => {
          this.users =
            this.users.filter(
              item => item.id !== user.id
            );

          await this.presentToast(
            'Usuario eliminado correctamente.',
            'success'
          );
        },
        error: async error => {
          console.error(
            'Error al eliminar usuario:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo eliminar el usuario.'
            ),
            'danger'
          );
        },
      });
  }

  private async handleSaveError(
    error: any
  ): Promise<void> {
    console.error(
      'Error al guardar usuario:',
      error
    );

    await this.presentToast(
      this.getApiMessage(
        error,
        'No se pudo guardar el usuario.'
      ),
      'danger'
    );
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
        duration: 3000,
        position: 'bottom',
      });

    await toast.present();
  }
}
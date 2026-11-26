import { Component } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import {
  finalize,
  switchMap,
} from 'rxjs';

import { AuthService } from
  '../service/auth.service';

import { UsersService } from
  '../service/users.service';

import {
  AuthUser,
  ChangePasswordPayload,
} from '../models/auth.model';

import {
  UpdateMyProfilePayload,
} from '../models/user.model';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: false,
})
export class ProfilePage {

  user: AuthUser | null = null;

  isLoading = false;
  isSavingProfile = false;
  isChangingPassword = false;

  errorMessage: string | null = null;

  formUsername = '';
  formEmail = '';
  formTelefono = '';

  currentPassword = '';
  newPassword = '';
  passwordConfirmation = '';

  constructor(
    private authService: AuthService,
    private usersService: UsersService,
    private toastController: ToastController,
    private alertController: AlertController,
  ) {}

  /** Cerrar sesión (en celular la cuenta vive en esta pantalla). */
  async logout(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Cerrar sesión',
      message: '¿Seguro que quieres cerrar tu sesión?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Cerrar sesión', role: 'destructive', handler: () => this.authService.logout() },
      ],
    });
    await alert.present();
  }

  // Ionic ejecuta este método cada vez que
  // la página vuelve a mostrarse.
  ionViewWillEnter(): void {
    this.loadProfile();
  }

  // --------------------------------------------
  // DATOS VISUALES
  // --------------------------------------------

  get initials(): string {
    const username =
      this.user?.username?.trim() ?? '';

    if (!username) {
      return 'U';
    }

    return username
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  get roleName(): string {
    return this.user?.role?.name ?? 'Sin rol';
  }

  get roleColor(): string {
    switch (this.user?.role?.name) {
      case 'Administrador':
        return 'tertiary';

      case 'Técnico':
        return 'secondary';

      case 'Usuario':
      case 'Authenticated':
      default:
        return 'primary';
    }
  }

  get accountStatusLabel(): string {
    if (this.user?.blocked) {
      return 'Bloqueado';
    }

    if (!this.user?.confirmed) {
      return 'Sin confirmar';
    }

    return 'Activo';
  }

  get accountStatusColor(): string {
    if (this.user?.blocked) {
      return 'danger';
    }

    if (!this.user?.confirmed) {
      return 'warning';
    }

    return 'success';
  }

  // Ruta usada por ion-back-button cuando no
  // existe historial de navegación.
  get defaultBackRoute(): string {
    const role =
      this.user?.role?.name ??
      this.authService.getRole();

    switch (role) {
      case 'Administrador':
        return '/tabs/admin';

      case 'Técnico':
        return '/tabs/tecnico';

      case 'Usuario':
      case 'Authenticated':
      default:
        return '/tabs/dashboard';
    }
  }

  // --------------------------------------------
  // VALIDACIÓN DEL PERFIL
  // --------------------------------------------

  get isEmailValid(): boolean {
    const email =
      this.formEmail.trim();

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      .test(email);
  }

  // Vacío o con al menos 10 dígitos
  get isTelefonoValid(): boolean {
    const digits =
      this.formTelefono.replace(/\D/g, '');

    return (
      digits.length === 0 ||
      (digits.length >= 10 && digits.length <= 15)
    );
  }

  get hasProfileChanges(): boolean {
    if (!this.user) {
      return false;
    }

    return (
      this.formUsername.trim() !==
        this.user.username ||
      this.formEmail.trim().toLowerCase() !==
        this.user.email.toLowerCase() ||
      this.formTelefono.trim() !==
        (this.user.telefono ?? '')
    );
  }

  get canSaveProfile(): boolean {
    return (
      Boolean(this.user) &&
      this.formUsername.trim().length >= 3 &&
      this.isEmailValid &&
      this.isTelefonoValid &&
      this.hasProfileChanges &&
      !this.isSavingProfile
    );
  }

  // --------------------------------------------
  // VALIDACIÓN DE CONTRASEÑA
  // --------------------------------------------

  get passwordsMatch(): boolean {
    return (
      this.newPassword ===
      this.passwordConfirmation
    );
  }

  get canChangePassword(): boolean {
    return (
      this.currentPassword.trim().length > 0 &&
      this.newPassword.trim().length > 0 &&
      this.passwordConfirmation.trim().length > 0 &&
      this.passwordsMatch &&
      !this.isChangingPassword
    );
  }

  // --------------------------------------------
  // CARGAR PERFIL
  // --------------------------------------------

  loadProfile(event?: any): void {
    if (!event) {
      this.isLoading = true;
    }

    this.errorMessage = null;

    this.authService
      .fetchMe()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          event?.target?.complete();
        })
      )
      .subscribe({
        next: user => {
          this.setUser(user);
        },

        error: error => {
          console.error(
            'Error al cargar el perfil:',
            error
          );

          this.errorMessage =
            'No se pudo cargar la información de tu perfil.';
        },
      });
  }

  // --------------------------------------------
  // ACTUALIZAR PERFIL
  // --------------------------------------------

  saveProfile(): void {
    if (!this.canSaveProfile) {
      return;
    }

    const payload: UpdateMyProfilePayload = {
      username:
        this.formUsername.trim(),

      email:
        this.formEmail
          .trim()
          .toLowerCase(),

      telefono:
        this.formTelefono.trim() || null,
    };

    this.isSavingProfile = true;

    this.usersService
      .updateMyProfile(payload)
      .pipe(
        // Vuelve a obtener el usuario para
        // actualizar también localStorage.
        switchMap(() =>
          this.authService.fetchMe()
        ),
        finalize(() => {
          this.isSavingProfile = false;
        })
      )
      .subscribe({
        next: async user => {
          this.setUser(user);

          await this.presentToast(
            'Perfil actualizado correctamente.',
            'success'
          );
        },

        error: async error => {
          console.error(
            'Error al actualizar el perfil:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo actualizar el perfil.'
            ),
            'danger'
          );
        },
      });
  }

  // --------------------------------------------
  // CAMBIAR CONTRASEÑA
  // --------------------------------------------

  changePassword(): void {
    if (!this.canChangePassword) {
      return;
    }

    const payload: ChangePasswordPayload = {
      currentPassword:
        this.currentPassword,

      password:
        this.newPassword,

      passwordConfirmation:
        this.passwordConfirmation,
    };

    this.isChangingPassword = true;

    this.authService
      .changePassword(payload)
      .pipe(
        // Recupera nuevamente el rol poblado
        // después del cambio de contraseña.
        switchMap(() =>
          this.authService.fetchMe()
        ),
        finalize(() => {
          this.isChangingPassword = false;
        })
      )
      .subscribe({
        next: async user => {
          this.setUser(user);
          this.clearPasswordForm();

          await this.presentToast(
            'Contraseña actualizada correctamente.',
            'success'
          );
        },

        error: async error => {
          console.error(
            'Error al cambiar contraseña:',
            error
          );

          await this.presentToast(
            this.getApiMessage(
              error,
              'No se pudo cambiar la contraseña.'
            ),
            'danger'
          );
        },
      });
  }

  // --------------------------------------------
  // HELPERS
  // --------------------------------------------

  private setUser(user: AuthUser): void {
    this.user = user;

    this.formUsername =
      user.username;

    this.formEmail =
      user.email;

    this.formTelefono =
      user.telefono ?? '';
  }

  private clearPasswordForm(): void {
    this.currentPassword = '';
    this.newPassword = '';
    this.passwordConfirmation = '';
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
        icon:
          color === 'success'
            ? 'checkmark-circle-outline'
            : 'alert-circle-outline',
      });

    await toast.present();
  }
}
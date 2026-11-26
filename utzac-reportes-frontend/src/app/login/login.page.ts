import { Component } from '@angular/core';
import { LoadingController, ToastController } from '@ionic/angular';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {

  identifier = '';
  password   = '';
  showPassword = false;
  isLoading  = false;

  constructor(
    private auth: AuthService,
    private loadingController: LoadingController,
    private toastController: ToastController,
  ) {}

  async login() {
    if (!this.identifier.trim() || !this.password) {
      this.showToast('Ingresa tu correo y contraseña.', 'warning');
      return;
    }

    const loading = await this.loadingController.create({
      message: 'Iniciando sesión...',
      spinner: 'crescent',
    });
    await loading.present();
    this.isLoading = true;

    this.auth.login({ identifier: this.identifier.trim(), password: this.password })
      .subscribe({
        next: () => {
          // Tras guardar jwt, pide perfil completo con rol
          this.auth.fetchMe().subscribe({
            next: async () => {
              await loading.dismiss();
              this.isLoading = false;
              this.auth.redirectByRole();
            },
            error: async () => {
              await loading.dismiss();
              this.isLoading = false;
              // fetchMe falló pero el token existe, redirige de todas formas
              this.auth.redirectByRole();
            },
          });
        },
        error: async (err) => {
          await loading.dismiss();
          this.isLoading = false;
          const msg = err.status === 400
            ? 'Correo o contraseña incorrectos.'
            : err.status === 0
              ? 'No se pudo conectar con el servidor. Verifica que Strapi esté encendido.'
              : 'No se pudo iniciar sesión. Intenta de nuevo.';
          this.showToast(msg, 'danger');
        },
      });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  private async showToast(message: string, color: 'danger' | 'warning' | 'success') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color,
      position: 'top',
    });
    await toast.present();
  }
}
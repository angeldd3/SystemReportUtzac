import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

import { AuthService } from
  '../../service/auth.service';

@Component({
  selector: 'app-logout-button',
  templateUrl: './logout-button.component.html',
  styleUrls: ['./logout-button.component.scss'],
  standalone: false,
})
export class LogoutButtonComponent {

  isMenuOpen = false;
  menuEvent?: Event;

  constructor(
    private authService: AuthService,
    private alertController: AlertController,
    private router: Router
  ) {}

  // --------------------------------------------
  // ABRIR MENÚ
  // --------------------------------------------
  openMenu(event: Event): void {
    this.menuEvent = event;
    this.isMenuOpen = true;
  }

  // --------------------------------------------
  // CERRAR MENÚ
  // --------------------------------------------
  closeMenu(): void {
    this.isMenuOpen = false;
    this.menuEvent = undefined;
  }

  // --------------------------------------------
  // IR AL PERFIL
  // --------------------------------------------
  goToProfile(): void {
    this.closeMenu();

    this.router.navigate([
      '/tabs/profile'
    ]);
  }

  // --------------------------------------------
  // CONFIRMAR CIERRE DE SESIÓN
  // --------------------------------------------
  async confirmLogout(): Promise<void> {
    this.closeMenu();

    const alert =
      await this.alertController.create({
        header: 'Cerrar sesión',
        message:
          '¿Seguro que quieres cerrar tu sesión?',
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel',
          },
          {
            text: 'Cerrar sesión',
            role: 'destructive',
            handler: () => {
              this.authService.logout();
            },
          },
        ],
      });

    await alert.present();
  }
}
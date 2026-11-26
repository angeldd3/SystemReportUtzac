import { Component } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

import { AuthService } from './service/auth.service';
import { ThemeService } from './service/theme.service';

interface NavItem {
  label: string;
  icon: string;
  url: string;
  /** Rutas que también marcan el elemento como activo. */
  match?: string[];
  exact?: boolean;
}

interface NavGroup {
  title?: string;
  items: NavItem[];
}

/** Barra inferior en celular: las 4 secciones principales de cada rol. */
const TABS: Record<'usuario' | 'tecnico' | 'administrador', NavItem[]> = {
  usuario: [
    { label: 'Inicio', icon: 'home-outline', url: '/tabs/dashboard', exact: true },
    { label: 'Reportes', icon: 'document-text-outline', url: '/tabs/my-reports' },
    { label: 'Nuevo', icon: 'add-circle-outline', url: '/tabs/new-report' },
    { label: 'Perfil', icon: 'person-circle-outline', url: '/tabs/profile' },
  ],
  tecnico: [
    { label: 'Inicio', icon: 'home-outline', url: '/tabs/tecnico', exact: true },
    { label: 'Reportes', icon: 'construct-outline', url: '/tabs/technician-reports' },
    { label: 'Inspección', icon: 'checkbox-outline', url: '/tabs/inspeccion' },
    { label: 'Perfil', icon: 'person-circle-outline', url: '/tabs/profile' },
  ],
  administrador: [
    { label: 'Inicio', icon: 'home-outline', url: '/tabs/admin', exact: true, match: ['/tabs/manage-'] },
    { label: 'Reportes', icon: 'document-text-outline', url: '/tabs/admin-reports' },
    { label: 'Inspecciones', icon: 'checkbox-outline', url: '/tabs/inspeccion' },
    { label: 'Perfil', icon: 'person-circle-outline', url: '/tabs/profile' },
  ],
};

const NAV: Record<'usuario' | 'tecnico' | 'administrador', NavGroup[]> = {
  usuario: [
    {
      items: [
        { label: 'Inicio', icon: 'home-outline', url: '/tabs/dashboard', exact: true },
        { label: 'Mis reportes', icon: 'document-text-outline', url: '/tabs/my-reports' },
        { label: 'Nuevo reporte', icon: 'add-circle-outline', url: '/tabs/new-report' },
      ],
    },
  ],
  tecnico: [
    {
      items: [
        { label: 'Inicio', icon: 'home-outline', url: '/tabs/tecnico', exact: true },
        { label: 'Reportes de falla', icon: 'construct-outline', url: '/tabs/technician-reports' },
        { label: 'Inspección semanal', icon: 'checkbox-outline', url: '/tabs/inspeccion' },
      ],
    },
  ],
  administrador: [
    {
      items: [
        { label: 'Inicio', icon: 'home-outline', url: '/tabs/admin', exact: true },
        { label: 'Reportes', icon: 'document-text-outline', url: '/tabs/admin-reports' },
        { label: 'Inspecciones', icon: 'checkbox-outline', url: '/tabs/inspeccion' },
      ],
    },
    {
      title: 'Catálogos',
      items: [
        { label: 'Departamentos', icon: 'git-network-outline', url: '/tabs/manage-departments' },
        { label: 'Edificios', icon: 'business-outline', url: '/tabs/manage-buildings' },
        { label: 'Tipos de solicitud', icon: 'list-outline', url: '/tabs/manage-request-types' },
        { label: 'Usuarios', icon: 'people-outline', url: '/tabs/manage-users' },
      ],
    },
  ],
};

const ROLE_LABEL = {
  usuario: 'Usuario',
  tecnico: 'Técnico',
  administrador: 'Administrador',
} as const;

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  signedIn = false;
  groups: NavGroup[] = [];
  tabs: NavItem[] = [];
  showTabbar = false;
  userName = '';
  userInitial = '';
  roleLabel = '';
  currentUrl = '';

  constructor(
    private auth: AuthService,
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private swUpdate: SwUpdate,
    // Se inyecta para aplicar el tema guardado al arrancar.
    _theme: ThemeService,
  ) {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.currentUrl = e.urlAfterRedirects.split('?')[0];
        this.refreshSession();
      });

    // PWA: avisa cuando hay una versión nueva descargada.
    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => this.offerUpdate());
    }
  }

  private async offerUpdate(): Promise<void> {
    const toast = await this.toastController.create({
      message: 'Hay una versión nueva de la aplicación.',
      position: 'bottom',
      buttons: [{ text: 'Actualizar', handler: () => document.location.reload() }],
    });
    await toast.present();
  }

  isActive(item: NavItem): boolean {
    if (item.match?.some((m) => this.currentUrl.startsWith(m))) return true;
    if (item.exact) return this.currentUrl === item.url;
    return this.currentUrl === item.url || this.currentUrl.startsWith(item.url + '/');
  }

  go(item: NavItem): void {
    if (this.isActive(item) && item.exact) return;
    this.router.navigateByUrl(item.url);
  }

  goProfile(): void {
    this.router.navigateByUrl('/tabs/profile');
  }

  async logout(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Cerrar sesión',
      message: '¿Seguro que quieres cerrar tu sesión?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Cerrar sesión', role: 'destructive', handler: () => this.auth.logout() },
      ],
    });
    await alert.present();
  }

  private refreshSession(): void {
    const onLogin = this.currentUrl.startsWith('/login') || this.currentUrl === '/';
    const role = this.auth.getRoleType();
    this.signedIn = this.auth.isLoggedIn() && !!role && !onLogin;
    if (!this.signedIn || !role) {
      this.groups = [];
      this.tabs = [];
      this.showTabbar = false;
      document.body.classList.remove('has-tabbar');
      return;
    }
    this.tabs = TABS[role];
    // En formularios y detalles la barra inferior estorba: tienen sus propias acciones.
    const focused = /-detail\/|\/new-report|\/inspeccion\/./.test(this.currentUrl);
    this.showTabbar = !focused;
    document.body.classList.toggle('has-tabbar', this.showTabbar);
    const user = this.auth.getUser();
    this.groups = NAV[role];
    this.userName = user?.username ?? '';
    this.userInitial = (this.userName || '?').charAt(0).toUpperCase();
    this.roleLabel = ROLE_LABEL[role];
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  LoginPayload,
  LoginResponse,
  AuthUser,
  UserRole,
  RegisterPayload,
  RegisterResponse,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  ResetPasswordPayload,
  ChangePasswordPayload,
} from '../models/auth.model';

// ============================================
// AUTH.SERVICE.TS
//
// Gestiona login, logout y sesión del usuario.
// Persiste jwt y user en localStorage.
//
// Endpoint de Strapi 5:
//   POST /api/auth/local
//   body: { identifier, password }
//   response: { jwt, user { id, username, email, role } }
//
// NOTA: Para que la respuesta incluya el rol
// hay que hacer un segundo GET /api/users/me?populate=role
// porque el login base NO puebla la relación role.
// ============================================

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly loginUrl = `${environment.url}/auth/local`;
  private readonly meUrl = `${environment.url}/users/me?populate=role`;

  private readonly registerUrl =
    `${environment.url}/auth/local/register`;

  private readonly forgotPasswordUrl =
    `${environment.url}/auth/forgot-password`;

  private readonly resetPasswordUrl =
    `${environment.url}/auth/reset-password`;

  private readonly changePasswordUrl =
    `${environment.url}/auth/change-password`;

  constructor(
    private http: HttpClient,
    private router: Router,
    private navCtrl: NavController,
  ) { }

  // --------------------------------------------
  // LOGIN
  // 1) POST /api/auth/local → obtiene jwt + user básico
  // 2) GET  /api/users/me?populate=role → obtiene rol
  // --------------------------------------------
  login(payload: LoginPayload): Observable<LoginResponse> {
    // Descarta cualquier sesión anterior guardada en el
    // navegador antes de iniciar una nueva.
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    return this.http.post<LoginResponse>(this.loginUrl, payload).pipe(
      tap((res) => {
        // Guarda el token primero para que el interceptor
        // lo adjunte automáticamente al siguiente request
        this.saveToken(res.jwt);
        this.saveUser(res.user);
      })
    );
  }

  // Obtener el perfil completo con rol (llamar tras login)
  fetchMe(): Observable<AuthUser> {
    return this.http.get<AuthUser>(this.meUrl).pipe(
      tap((user) => this.saveUser(user))
    );
  }

  // --------------------------------------------
  // REGISTER
  //
  // POST /api/auth/local/register
  //
  // Por defecto solo acepta:
  // username, email y password.
  //
  // Si Strapi devuelve JWT, guarda la sesión.
  // Si requiere confirmación por correo, no guarda
  // token porque la respuesta no lo incluye.
  // --------------------------------------------
  register(
    payload: RegisterPayload
  ): Observable<RegisterResponse> {
    return this.http
      .post<RegisterResponse>(
        this.registerUrl,
        payload
      )
      .pipe(
        tap((response) => {
          if (
            'jwt' in response &&
            'user' in response
          ) {
            this.saveToken(response.jwt);
            this.saveUser(response.user);
          }
        })
      );
  }

  // --------------------------------------------
  // FORGOT PASSWORD
  //
  // POST /api/auth/forgot-password
  //
  // Solicita el envío del correo de recuperación.
  // --------------------------------------------
  forgotPassword(
    payload: ForgotPasswordPayload
  ): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(
      this.forgotPasswordUrl,
      payload
    );
  }

  // --------------------------------------------
  // RESET PASSWORD
  //
  // POST /api/auth/reset-password
  //
  // Utiliza el código recibido por correo.
  // Guarda el nuevo JWT y el usuario.
  // --------------------------------------------
  resetPassword(
    payload: ResetPasswordPayload
  ): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(
        this.resetPasswordUrl,
        payload
      )
      .pipe(
        tap((response) => {
          this.saveToken(response.jwt);
          this.saveUser(response.user);
        })
      );
  }

  // --------------------------------------------
  // CHANGE PASSWORD
  //
  // POST /api/auth/change-password
  //
  // Requiere JWT. El interceptor debe agregar:
  //
  // Authorization: Bearer TOKEN
  //
  // Guarda el nuevo JWT devuelto por Strapi.
  // --------------------------------------------
  changePassword(
    payload: ChangePasswordPayload
  ): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(
        this.changePasswordUrl,
        payload
      )
      .pipe(
        tap((response) => {
          this.saveToken(response.jwt);

          // Conserva el rol previamente obtenido
          // porque la respuesta puede no traerlo
          // poblado.
          const currentRole = this.getUser()?.role;

          this.saveUser({
            ...response.user,
            role:
              response.user.role ??
              currentRole,
          });
        })
      );
  }

  // --------------------------------------------
  // LOGOUT
  // --------------------------------------------
  // navigateRoot descarta todas las pantallas abiertas,
  // así el siguiente usuario no ve datos del anterior.
  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.navCtrl.navigateRoot('/login', { animated: false });
  }

  // --------------------------------------------
  // GETTERS DE SESIÓN
  // --------------------------------------------
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getRole(): UserRole | null {
    return this.getUser()?.role?.name ?? null;
  }

  // Tipo del rol en Strapi ('administrador', 'tecnico',
  // 'usuario'). No depende de acentos ni mayúsculas del
  // nombre visible del rol.
  getRoleType(): 'administrador' | 'tecnico' | 'usuario' | null {
    const role = this.getUser()?.role;
    const raw = (role?.type || role?.name || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    if (raw.startsWith('admin')) return 'administrador';
    if (raw.startsWith('tecnico')) return 'tecnico';
    if (raw) return 'usuario';
    return null;
  }

  // --------------------------------------------
  // REDIRECCIÓN SEGÚN ROL
  // --------------------------------------------
  redirectByRole(): void {
    const role = this.getRoleType();

    // navigateRoot: la pantalla de inicio del rol queda
    // como raíz (sin historial del usuario anterior).
    const home =
      role === 'administrador' ? '/tabs/admin' :
      role === 'tecnico' ? '/tabs/tecnico' :
      '/tabs/dashboard';

    this.navCtrl.navigateRoot(home, { animated: false });
  }

  // --------------------------------------------
  // HELPERS PRIVADOS
  // --------------------------------------------
  private saveToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  private saveUser(user: AuthUser): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}
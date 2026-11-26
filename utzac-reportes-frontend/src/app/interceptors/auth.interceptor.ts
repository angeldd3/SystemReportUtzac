import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler } from '@angular/common/http';
import { AuthService } from '../service/auth.service';

// Rutas públicas de autenticación: nunca deben llevar el
// token guardado. Si el token es viejo o inválido (por
// ejemplo, después de cambiar JWT_SECRET o importar otra
// base de datos), Strapi respondería 401 aunque el usuario
// y la contraseña sean correctos.
const PUBLIC_AUTH_PATHS = [
  '/auth/local',
  '/auth/forgot-password',
  '/auth/reset-password',
];

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler) {
    const isPublicAuth = PUBLIC_AUTH_PATHS.some(path => req.url.includes(path));
    const token = this.auth.getToken();

    if (token && !isPublicAuth) {
      req = req.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      });
    }
    return next.handle(req);
  }
}

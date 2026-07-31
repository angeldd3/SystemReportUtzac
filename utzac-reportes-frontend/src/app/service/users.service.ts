import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  User,
  Technician,
  CreateUserPayload,
  UpdateUserPayload,
  CreateRolePayload,
  UpdateRolePayload,
  RoleMutationResponse,
  RolesResponse,
  UpdateMyProfilePayload,
} from '../models/user.model';

// ============================================
// USERS.SERVICE.TS
//
// Maneja los endpoints de usuarios y roles:
//
// USUARIOS
//   GET    /api/users
//   GET    /api/users/me
//   GET    /api/users/count
//   GET    /api/users/:id
//   GET    /api/users/technicians
//   POST   /api/users
//   PUT    /api/users/:id
//   DELETE /api/users/:id
//
// ROLES
//   POST   /api/users-permissions/roles
//   PUT    /api/users-permissions/roles/:id
//
// Importante:
// Los endpoints de usuarios devuelven objetos
// o arreglos directos. No devuelven:
//
// {
//   data: ...,
//   meta: ...
// }
//
// Además, las rutas /api/users/:id utilizan el
// id numérico del usuario, no el documentId.
// ============================================

@Injectable({
  providedIn: 'root',
})
export class UsersService {

  // Se asume que environment.url contiene:
  // http://localhost:1337/api
  private readonly usersEndpoint = `${environment.url}/users`;

  private readonly rolesEndpoint =
    `${environment.url}/users-permissions/roles`;

  constructor(private http: HttpClient) { }

  // --------------------------------------------
  // GET /api/users
  //
  // Obtiene todos los usuarios.
  //
  // Respuesta:
  // User[]
  // --------------------------------------------
  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.usersEndpoint);
  }

  // --------------------------------------------
  // GET /api/users?populate=role
  //
  // Obtiene usuarios con el rol poblado.
  // --------------------------------------------
  getAllWithRole(): Observable<User[]> {
    return this.http.get<User[]>(
      `${this.usersEndpoint}?populate=role&sort=username:asc`
    );
  }

  // --------------------------------------------
  // GET /api/users/technicians
  //
  // Obtiene únicamente los usuarios que tienen
  // asignado el rol Técnico.
  //
  // Respuesta:
  // Technician[]
  // --------------------------------------------
  getTechnicians(): Observable<Technician[]> {
    return this.http.get<Technician[]>(
      `${this.usersEndpoint}/technicians`
    );
  }

  // --------------------------------------------
  // GET /api/users/me
  //
  // Obtiene los datos del usuario autenticado
  // utilizando el token JWT.
  //
  // Respuesta:
  // User
  // --------------------------------------------
  getMe(): Observable<User> {
    return this.http.get<User>(
      `${this.usersEndpoint}/me`
    );
  }

  // --------------------------------------------
  // PUT /api/users/me/profile
  //
  // Actualiza únicamente el username y email del
  // usuario autenticado.
  //
  // El backend obtiene el usuario desde el JWT,
  // por lo que Angular no envía ningún id.
  // --------------------------------------------
  updateMyProfile(
    payload: UpdateMyProfilePayload
  ): Observable<User> {
    return this.http.put<User>(
      `${this.usersEndpoint}/me/profile`,
      payload
    );
  }

  // --------------------------------------------
  // GET /api/users/:id
  //
  // Obtiene un usuario por su id numérico.
  //
  // Ejemplo:
  // GET /api/users/1
  // --------------------------------------------
  getOne(id: number): Observable<User> {
    return this.http.get<User>(
      `${this.usersEndpoint}/${id}`
    );
  }

  // --------------------------------------------
  // GET /api/users/count
  //
  // Obtiene la cantidad total de usuarios.
  //
  // Respuesta:
  // number
  // --------------------------------------------
  count(): Observable<number> {
    return this.http.get<number>(
      `${this.usersEndpoint}/count`
    );
  }

  // --------------------------------------------
  // POST /api/users
  //
  // Crea un nuevo usuario.
  //
  // El cuerpo se envía directamente, sin:
  // {
  //   data: payload
  // }
  // --------------------------------------------
  create(payload: CreateUserPayload): Observable<User> {
    return this.http.post<User>(
      this.usersEndpoint,
      payload
    );
  }

  // --------------------------------------------
  // PUT /api/users/:id
  //
  // Actualiza parcialmente un usuario utilizando
  // su id numérico.
  //
  // El payload se envía directamente, sin data.
  // --------------------------------------------
  update(
    id: number,
    payload: UpdateUserPayload
  ): Observable<User> {
    return this.http.put<User>(
      `${this.usersEndpoint}/${id}`,
      payload
    );
  }

  // --------------------------------------------
  // DELETE /api/users/:id
  //
  // Elimina un usuario utilizando su id numérico.
  //
  // Strapi devuelve directamente el objeto del
  // usuario eliminado.
  // --------------------------------------------
  delete(id: number): Observable<User> {
    return this.http.delete<User>(
      `${this.usersEndpoint}/${id}`
    );
  }

  // ============================================
  // ROLES
  // ============================================

  // --------------------------------------------
  // GET /api/users-permissions/roles
  //
  // Obtiene todos los roles disponibles.
  // --------------------------------------------
  getRoles(): Observable<RolesResponse> {
    return this.http.get<RolesResponse>(
      this.rolesEndpoint
    );
  }

  // --------------------------------------------
  // POST /api/users-permissions/roles
  //
  // Crea un nuevo rol.
  // --------------------------------------------
  createRole(
    payload: CreateRolePayload
  ): Observable<RoleMutationResponse> {
    return this.http.post<RoleMutationResponse>(
      this.rolesEndpoint,
      payload
    );
  }

  // --------------------------------------------
  // PUT /api/users-permissions/roles/:id
  //
  // Actualiza un rol utilizando su id numérico.
  // --------------------------------------------
  updateRole(
    id: number,
    payload: UpdateRolePayload
  ): Observable<RoleMutationResponse> {
    return this.http.put<RoleMutationResponse>(
      `${this.rolesEndpoint}/${id}`,
      payload
    );
  }
}
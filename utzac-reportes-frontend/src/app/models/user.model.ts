// ============================================
// USER.MODEL.TS
//
// Interfaces para los endpoints del plugin
// Users & Permissions de Strapi 5.
//
// A diferencia de los content-types normales,
// los endpoints /api/users devuelven directamente:
//
//   - Un objeto User
//   - Un arreglo User[]
//
// No utilizan la envoltura:
// {
//   data: ...,
//   meta: ...
// }
//
// Para consultar, actualizar o eliminar usuarios,
// la URL utiliza el "id" numérico, no documentId.
// ============================================

// --------------------------------------------
// Rol asociado a un usuario
// --------------------------------------------
export interface UserRole {
  id: number;
  documentId: string;
  name: string;
  description?: string | null;
  type: string;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;

  nb_users?: number;
}

// --------------------------------------------
// Información resumida de un usuario
//
// Puede reutilizarse dentro de otros modelos,
// por ejemplo en FailureReport.
// --------------------------------------------
export interface UserSummary {
  id: number;
  documentId: string;
  username: string;
  email: string;

  // Número de WhatsApp para recibir alertas
  telefono?: string | null;
}

// --------------------------------------------
// Entidad completa de usuario
// --------------------------------------------
export interface User extends UserSummary {
  provider?: string;
  confirmed: boolean;
  blocked: boolean;

  role?: UserRole | null;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
}

// --------------------------------------------
// Técnico
//
// El endpoint /api/users/technicians siempre
// devuelve usuarios con un rol poblado.
// --------------------------------------------
export interface Technician extends Omit<User, 'role'> {
  role: UserRole;
}

// --------------------------------------------
// Payload para crear un usuario
//
// POST /api/users
// --------------------------------------------
export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  telefono?: string | null;

  // Normalmente Strapi solicita el id numérico
  // del rol para crear un usuario.
  role?: number | string;

  confirmed?: boolean;
  blocked?: boolean;
  provider?: string;
}

// --------------------------------------------
// Payload para actualizar un usuario
//
// PUT /api/users/:id
//
// Todos los campos son opcionales porque solo
// se envían los valores que cambiarán.
// --------------------------------------------
export interface UpdateUserPayload {
  username?: string;
  email?: string;
  password?: string;
  telefono?: string | null;

  // Se permite number o string porque el endpoint
  // personalizado podría aceptar id numérico o
  // documentId del rol.
  role?: number | string;

  confirmed?: boolean;
  blocked?: boolean;
  provider?: string;
}

// --------------------------------------------
// Payload para crear un rol
//
// POST /api/users-permissions/roles
// --------------------------------------------
export interface CreateRolePayload {
  name: string;
  description?: string;
  type: string;
}

// --------------------------------------------
// Payload para actualizar un rol
//
// PUT /api/users-permissions/roles/:id
// --------------------------------------------
export type UpdateRolePayload = Partial<CreateRolePayload>;

// --------------------------------------------
// Respuesta de creación/actualización de roles
//
// La respuesta exacta puede cambiar dependiendo
// de si se usa el controlador original de Strapi
// o un controlador personalizado.
// --------------------------------------------
export interface RoleMutationResponse {
  ok?: boolean;
  role?: UserRole;
  data?: UserRole;

  [key: string]: unknown;
}

// ============================================
// MODELOS DE AUTENTICACIÓN
// ============================================

// --------------------------------------------
// POST /api/auth/local/register
//
// Solo acepta estos tres campos por defecto.
// --------------------------------------------
export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

// --------------------------------------------
// Respuesta del registro
//
// Si la confirmación de correo está desactivada:
//
// {
//   jwt: "...",
//   user: { ... }
// }
//
// Si la confirmación está activada, Strapi puede
// devolver el usuario sin JWT.
// --------------------------------------------
export interface RegisterResponse {
  jwt?: string;
  user: User;
}

// --------------------------------------------
// POST /api/auth/forgot-password
// --------------------------------------------
export interface ForgotPasswordPayload {
  email: string;
}

// --------------------------------------------
// Respuesta de forgot-password
//
// {
//   ok: true
// }
// --------------------------------------------
export interface OkResponse {
  ok: boolean;
}

// --------------------------------------------
// POST /api/auth/reset-password
// --------------------------------------------
export interface ResetPasswordPayload {
  code: string;
  password: string;
  passwordConfirmation: string;
}

// --------------------------------------------
// POST /api/auth/change-password
// --------------------------------------------
export interface ChangePasswordPayload {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
}

// --------------------------------------------
// Respuesta de reset-password y change-password
//
// {
//   jwt: "...",
//   user: { ... }
// }
// --------------------------------------------
export interface AuthSessionResponse {
  jwt: string;
  user: User;
}

// --------------------------------------------
// Respuesta de GET
// /api/users-permissions/roles
// --------------------------------------------
export interface RolesResponse {
  roles: UserRole[];
}

export interface UpdateMyProfilePayload {
  username: string;
  email: string;
  telefono?: string | null;
}
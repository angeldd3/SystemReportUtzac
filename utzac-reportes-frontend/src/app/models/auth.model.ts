// ============================================
// AUTH.MODEL.TS
// Tipos para el flujo de autenticación con
// Strapi 5 Users & Permissions plugin.
//
// POST /api/auth/local
// body: { identifier, password }
// response: { jwt, user }
// ============================================

export type UserRole = 'Administrador' | 'Técnico' | 'Usuario' | 'Authenticated';

export interface StrapiRole {
  id: number;
  name: UserRole;
  description: string;
  type: string;
}

export interface AuthUser {
  id: number;
  documentId: string;
  username: string;
  email: string;
  telefono?: string | null;
  confirmed: boolean;
  blocked: boolean;
  role?: StrapiRole;
}

export interface LoginPayload {
  identifier: string; // email o username
  password: string;
}

export interface LoginResponse {
  jwt: string;
  user: AuthUser;
}

// ============================================
// REGISTRO DE USUARIO
// ============================================

// --------------------------------------------
// POST /api/auth/local/register
// --------------------------------------------
export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

// Cuando la confirmación por correo está
// desactivada, Strapi devuelve LoginResponse.
//
// Cuando está activada, puede devolver solamente
// el objeto AuthUser, sin JWT.
export type RegisterResponse =
  | LoginResponse
  | AuthUser;


// ============================================
// RECUPERACIÓN DE CONTRASEÑA
// ============================================

// --------------------------------------------
// POST /api/auth/forgot-password
// --------------------------------------------
export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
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
//
// Requiere que el JWT sea enviado mediante
// Authorization: Bearer TOKEN.
// --------------------------------------------
export interface ChangePasswordPayload {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
}
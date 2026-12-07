// Tipos del módulo de Personal, según el CONTRATO PROVISIONAL del backend.
// Si el backend cambia los nombres de los campos, se ajustan aquí y en personal-service.ts.

/** Nombres técnicos de rol. Se traducen para mostrar en dictionaries.ts. */
export type RoleName = "ADMIN" | "SELLER" | "INVENTORY_MANAGER";

export interface User {
  id: string;
  username: string;
  email: string;
  /** Nombres técnicos de rol (ADMIN, SELLER, INVENTORY_MANAGER). */
  roles: string[];
  isActive: boolean;
  /** Fecha ISO hasta la que la cuenta está bloqueada, o null si no lo está. */
  lockedUntil: string | null;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
}

export type PermissionModule = "VEHICLES" | "CLIENTS" | "SALES" | "USERS" | "AUDIT";
export type PermissionAction = "READ" | "CREATE" | "UPDATE" | "DELETE";

export interface Permission {
  id: string;
  module: PermissionModule;
  action: PermissionAction;
}

/** Filtro de estado del listado. */
export type UserStatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "LOCKED";

export interface ListUsersParams {
  /** Busca por nombre de usuario o correo. */
  search?: string;
  /** Nombre técnico de rol, o "ALL". */
  role?: string;
  status?: UserStatusFilter;
  page?: number;
  pageSize?: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  roles: string[];
}

export interface UpdateUserInput {
  username: string;
  email: string;
  roles: string[];
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

/**
 * Error del servidor: título en español y, en validaciones, un detalle por campo.
 * Por ejemplo: { title: "Revise los datos ingresados.", fieldErrors: { email: "El correo ya está registrado." } }
 */
export class ServiceError extends Error {
  status: number;
  title: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, title: string, fieldErrors?: Record<string, string>) {
    super(title);
    this.status = status;
    this.title = title;
    this.fieldErrors = fieldErrors;
  }
}

export const GENERIC_ERROR =
  "No fue posible completar la operación. Verifique la información e inténtelo nuevamente.";

/** Texto seguro para mostrar al usuario a partir de cualquier error. Siempre se muestra como texto, nunca como HTML. */
export function errorTitle(err: unknown): string {
  return err instanceof ServiceError && err.title ? err.title : GENERIC_ERROR;
}

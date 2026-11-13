// Único archivo de diccionarios: traduce al español los nombres técnicos que llegan del backend.

import type { PermissionAction, PermissionModule } from "./types";

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  SELLER: "Asesor de Ventas",
  INVENTORY_MANAGER: "Encargado de Inventario",
};

/** Si llega un rol desconocido, se muestra tal cual en lugar de romper la pantalla. */
export const roleLabel = (name: string): string => ROLE_LABELS[name] ?? name;

export const MODULE_LABELS: Record<PermissionModule, string> = {
  VEHICLES: "Vehículos",
  CUSTOMERS: "Clientes",
  SALES: "Ventas",
  USERS: "Usuarios",
  AUDITS: "Auditorías",
};

export const ACTION_LABELS: Record<PermissionAction, string> = {
  VIEW: "Ver",
  CREATE: "Crear",
  EDIT: "Editar",
  DELETE: "Eliminar",
};

/** Orden en que se dibuja la matriz de permisos. */
export const MODULE_ORDER: PermissionModule[] = ["VEHICLES", "CUSTOMERS", "SALES", "USERS", "AUDITS"];
export const ACTION_ORDER: PermissionAction[] = ["VIEW", "CREATE", "EDIT", "DELETE"];

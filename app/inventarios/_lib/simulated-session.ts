// SESIÓN SIMULADA: solo para poder probar permisos sin backend.
// Cuando exista la sesión real, los permisos y el usuario salen del token y este archivo se borra.

export type Permission =
  | "VEHICLES:READ"
  | "VEHICLES:CREATE"
  | "VEHICLES:UPDATE"
  | "VEHICLES:DELETE"
  | "SALES:CREATE";

export type ProfileId = "admin" | "inventory" | "seller" | "none";

export interface Profile {
  id: ProfileId;
  label: string;
  userId: string;
  userName: string;
  permissions: Permission[];
}

export const PROFILES: Profile[] = [
  {
    id: "admin",
    label: "Administrador",
    userId: "usr-admin",
    userName: "Admin General",
    permissions: ["VEHICLES:READ", "VEHICLES:CREATE", "VEHICLES:UPDATE", "VEHICLES:DELETE", "SALES:CREATE"],
  },
  {
    id: "inventory",
    label: "Encargado de inventario",
    userId: "usr-inventario",
    userName: "Marcos Ibarra",
    permissions: ["VEHICLES:READ", "VEHICLES:CREATE", "VEHICLES:UPDATE", "VEHICLES:DELETE"],
  },
  {
    id: "seller",
    label: "Asesor de ventas",
    userId: "usr-asesor",
    userName: "Lucía Rangel",
    permissions: ["VEHICLES:READ", "SALES:CREATE"],
  },
  {
    id: "none",
    label: "Sin permisos (prueba de acceso denegado)",
    userId: "usr-sin-permisos",
    userName: "Usuario sin permisos",
    permissions: [],
  },
];

let current: Profile = PROFILES[0];
const listeners = new Set<() => void>();

export const getProfile = () => current;

export function setProfile(id: ProfileId) {
  current = PROFILES.find((p) => p.id === id) ?? PROFILES[0];
  listeners.forEach((l) => l());
}

export function subscribeProfile(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const hasPermission = (permission: Permission) => current.permissions.includes(permission);

"use client";

import { useSyncExternalStore } from "react";
import { getProfile, subscribeProfile, type Permission } from "./simulated-session";

export type { Permission } from "./simulated-session";

/**
 * Permisos de la persona en sesión. Hoy salen de la sesión simulada (selector de pruebas);
 * después se reemplaza el contenido por los permisos reales del token, conservando esta firma.
 */
export function usePermissions() {
  const profile = useSyncExternalStore(subscribeProfile, getProfile, getProfile);
  return {
    profile,
    can: (permission: Permission) => profile.permissions.includes(permission),
  };
}

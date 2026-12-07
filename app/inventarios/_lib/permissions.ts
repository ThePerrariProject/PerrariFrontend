"use client";

import { useSyncExternalStore } from "react";
import { getServerSession, getSession, subscribeSession, type Permission } from "./session";

export type { Permission } from "./session";

/**
 * Permisos de la persona en sesión, leídos del access token.
 * El servidor es quien manda: esto solo oculta lo que no corresponde.
 */
export function usePermissions() {
  const profile = useSyncExternalStore(subscribeSession, getSession, getServerSession);
  return {
    profile,
    can: (permission: Permission) => profile.permissions.includes(permission),
  };
}

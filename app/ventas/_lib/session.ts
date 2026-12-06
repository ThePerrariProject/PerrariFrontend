// Sesión de la persona autenticada, leída del access token que guarda el login en localStorage
// ("accessToken"). Los permisos salen del claim "permission" del token; el servidor los vuelve a
// comprobar en cada petición, así que esto solo decide qué se muestra.
"use client";

import { useSyncExternalStore } from "react";
import type { SalesPermission } from "./types";

export interface SalesProfile {
  id: string;
  userId: string;
  userName: string;
  isAdmin: boolean;
  permissions: string[];
}

const TOKEN_KEY = "accessToken";
const CLAIM_ID = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const CLAIM_NAME = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";
const CLAIM_ROLE = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

export const NO_SESSION: SalesProfile = {
  id: "anon",
  userId: "",
  userName: "",
  isAdmin: false,
  permissions: [],
};

function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const asText = (value: unknown): string => (typeof value === "string" ? value : "");

function asList(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((p): p is string => typeof p === "string");
  if (typeof raw === "string") return [raw];
  return [];
}

export function profileFromToken(token: string | null): SalesProfile {
  if (!token) return NO_SESSION;
  const claims = decodePayload(token);
  if (!claims) return NO_SESSION;

  const permissions = asList(claims.permission);
  const roles = [...asList(claims[CLAIM_ROLE]), ...asList(claims.role)];
  const isAdmin = roles.some((r) => r.toUpperCase() === "ADMIN");
  const userId = asText(claims[CLAIM_ID]) || asText(claims.sub);

  return {
    id: userId || "anon",
    userId,
    userName: asText(claims[CLAIM_NAME]) || asText(claims.unique_name) || asText(claims.name),
    isAdmin,
    permissions,
  };
}

let cachedToken: string | null | undefined;
let cachedProfile: SalesProfile = NO_SESSION;
const listeners = new Set<() => void>();

function readToken(): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getProfile(): SalesProfile {
  const token = readToken();
  if (token !== cachedToken) {
    cachedToken = token;
    cachedProfile = profileFromToken(token);
  }
  return cachedProfile;
}

const getServerProfile = (): SalesProfile => NO_SESSION;

export function subscribeProfile(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === TOKEN_KEY) listener();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

export function notifySalesSessionChanged() {
  listeners.forEach((l) => l());
}

export function useSalesPermissions() {
  const profile = useSyncExternalStore(subscribeProfile, getProfile, getServerProfile);
  return {
    profile,
    can: (p: SalesPermission) => profile.permissions.includes(p),
  };
}

export function hasPermission(p: SalesPermission) {
  return getProfile().permissions.includes(p);
}

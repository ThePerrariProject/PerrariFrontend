// Sesión de la persona autenticada, leída del access token que guarda el login en localStorage
// ("accessToken"). Los permisos salen del claim "permission" del token; el servidor los vuelve a
// comprobar en cada petición, así que esto solo decide qué se muestra.

export type Permission = "VEHICLES:READ" | "VEHICLES:CREATE" | "VEHICLES:UPDATE" | "SALES:CREATE";

export interface SessionProfile {
  /** Identificador estable para claves de caché: el id del usuario, o "anon" sin sesión. */
  id: string;
  userId: string;
  userName: string;
  permissions: string[];
}

const TOKEN_KEY = "accessToken";
const CLAIM_ID = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const CLAIM_NAME = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";

export const NO_SESSION: SessionProfile = { id: "anon", userId: "", userName: "", permissions: [] };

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

/** Convierte un access token en el perfil de la sesión. Un token ausente o ilegible = sin sesión. */
export function profileFromToken(token: string | null): SessionProfile {
  if (!token) return NO_SESSION;
  const claims = decodePayload(token);
  if (!claims) return NO_SESSION;

  // Con un solo permiso el claim llega como texto; con varios, como arreglo.
  const raw = claims.permission;
  const permissions = Array.isArray(raw) ? raw.filter((p): p is string => typeof p === "string") : typeof raw === "string" ? [raw] : [];
  const userId = asText(claims[CLAIM_ID]) || asText(claims.sub);
  return {
    id: userId || "anon",
    userId,
    userName: asText(claims[CLAIM_NAME]) || asText(claims.unique_name) || asText(claims.name),
    permissions,
  };
}

// ---- Almacén con suscripción (para useSyncExternalStore) ----
let cachedToken: string | null | undefined;
let cachedProfile: SessionProfile = NO_SESSION;
const listeners = new Set<() => void>();

function readToken(): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Perfil actual. Devuelve el mismo objeto mientras el token no cambie (requisito de useSyncExternalStore). */
export function getSession(): SessionProfile {
  const token = readToken();
  if (token !== cachedToken) {
    cachedToken = token;
    cachedProfile = profileFromToken(token);
  }
  return cachedProfile;
}

export const getServerSession = (): SessionProfile => NO_SESSION;

export function subscribeSession(listener: () => void) {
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

/** Avisa a las pantallas de este módulo que el token cambió en la misma pestaña (login, renovación, cierre de sesión). */
export function notifySessionChanged() {
  listeners.forEach((l) => l());
}

export const hasPermission = (permission: Permission) => getSession().permissions.includes(permission);

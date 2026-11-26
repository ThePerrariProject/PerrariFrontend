import type { User } from "./types";

/** Una cuenta está bloqueada mientras lockedUntil sea una fecha futura. */
export function isLocked(user: Pick<User, "lockedUntil">): boolean {
  return !!user.lockedUntil && Date.parse(user.lockedUntil) > Date.now();
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

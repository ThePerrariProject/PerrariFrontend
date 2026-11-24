import type { DisplayStatus, Vehicle, VehicleLock } from "./types";

const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

/** Precio con formato de moneda (pesos mexicanos). */
export const formatMoney = (amount: number) => money.format(amount);

// Las fechas se muestran en la zona horaria del dispositivo de quien las ve.
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Un bloqueo está vigente mientras no llegue su fecha de vencimiento. */
export function isLockActive(lock: VehicleLock | null, now: number): lock is VehicleLock {
  return !!lock && Date.parse(lock.expiresAt) > now;
}

export function remainingMs(lock: VehicleLock, now: number): number {
  return Math.max(0, Date.parse(lock.expiresAt) - now);
}

/** Cuenta regresiva "mm:ss". */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Texto para lectores de pantalla: "5 minutos y 3 segundos". */
export function spokenCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const m = minutes === 1 ? "1 minuto" : `${minutes} minutos`;
  const s = seconds === 1 ? "1 segundo" : `${seconds} segundos`;
  return minutes > 0 ? `${m} y ${s}` : s;
}

/** Estatus que se muestra: un bloqueo vigente en una unidad disponible la marca como bloqueada. */
export function displayStatus(vehicle: Pick<Vehicle, "status" | "lock">, now: number): DisplayStatus {
  return vehicle.status === "AVAILABLE" && isLockActive(vehicle.lock, now) ? "BLOCKED" : vehicle.status;
}

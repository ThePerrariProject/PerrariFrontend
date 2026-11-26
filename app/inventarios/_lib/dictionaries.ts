import type { DisplayStatus, VehicleStatus } from "./types";

/** Textos en español de cada estatus (singular, para etiquetas). */
export const STATUS_LABELS: Record<DisplayStatus, string> = {
  AVAILABLE: "Disponible",
  BLOCKED: "Bloqueada",
  MAINTENANCE: "En mantenimiento",
  SOLD: "Vendida",
  DECOMMISSIONED: "De baja",
};

/** Plural, para las cifras del resumen de existencias. */
export const STATUS_LABELS_PLURAL: Record<DisplayStatus, string> = {
  AVAILABLE: "Disponibles",
  BLOCKED: "Bloqueadas",
  MAINTENANCE: "En mantenimiento",
  SOLD: "Vendidas",
  DECOMMISSIONED: "De baja",
};

export const STATUS_ORDER: DisplayStatus[] = ["AVAILABLE", "BLOCKED", "MAINTENANCE", "SOLD", "DECOMMISSIONED"];

export const isDisplayStatus = (value: string | null | undefined): value is DisplayStatus =>
  !!value && (STATUS_ORDER as string[]).includes(value);

export const statusLabel = (status: DisplayStatus | VehicleStatus) => STATUS_LABELS[status] ?? status;

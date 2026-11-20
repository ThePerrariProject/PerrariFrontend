import type { VehicleStatus } from "./types";

/**
 * Transiciones de estatus permitidas. Es la regla de negocio que hoy aplica el servicio simulado;
 * el backend real hará lo mismo, y las pantallas solo la usan para ofrecer opciones válidas.
 * Una unidad vendida no permite cambios (el cierre de venta es del módulo de Ventas).
 */
const TRANSITIONS: Record<VehicleStatus, VehicleStatus[]> = {
  AVAILABLE: ["MAINTENANCE", "DECOMMISSIONED"],
  MAINTENANCE: ["AVAILABLE", "DECOMMISSIONED"],
  DECOMMISSIONED: ["MAINTENANCE"],
  SOLD: [],
};

export const allowedStatusTargets = (from: VehicleStatus): VehicleStatus[] => TRANSITIONS[from];

/** Minutos que dura un bloqueo. */
export const LOCK_MINUTES = 30;

import type { VehicleStatus } from "./types";

/**
 * Estatus a los que se puede pasar desde cada uno. Es lo que acepta hoy la API: cualquiera de los tres
 * manuales (disponible, en mantenimiento, de baja) salvo el actual; una unidad vendida no cambia
 * (el cierre de venta es del módulo de Ventas). Las pantallas solo la usan para ofrecer opciones válidas.
 */
const TRANSITIONS: Record<VehicleStatus, VehicleStatus[]> = {
  AVAILABLE: ["MAINTENANCE", "DECOMMISSIONED"],
  MAINTENANCE: ["AVAILABLE", "DECOMMISSIONED"],
  DECOMMISSIONED: ["AVAILABLE", "MAINTENANCE"],
  SOLD: [],
};

export const allowedStatusTargets = (from: VehicleStatus): VehicleStatus[] => TRANSITIONS[from];

/** La API no permite trasladar una unidad vendida ni una dada de baja. */
export const canTransferStatus = (status: VehicleStatus) => status !== "SOLD" && status !== "DECOMMISSIONED";

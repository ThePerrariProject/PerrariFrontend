// Conversión entre lo que devuelve la API (nombres y formatos del backend) y los tipos de las pantallas.
// Si el contrato cambia, se ajusta aquí y en inventory-service.ts; las pantallas no se tocan.

import type { Branch, BranchSummary, Movement, Vehicle, VehicleLock, VehicleStatus } from "./types";

// ---------- Formas de la API ----------

export interface ApiPaged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiVehicleListItem {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  salePrice: number;
  status: string;
  branchId: string;
  branchName: string;
  isLocked: boolean;
  createdAt: string;
}

export interface ApiVehicleDetail extends ApiVehicleListItem {
  purchasePrice: number;
  rentDailyRate: number | null;
  lockedAt: string | null;
  lockedUntil: string | null;
  lockedByUserId: string | null;
  lockedByName: string | null;
  updatedAt: string;
}

export interface ApiMovement {
  id: string;
  movementType: string;
  originBranchId: string | null;
  originBranchName: string | null;
  destinationBranchId: string;
  destinationBranchName: string;
  userId: string;
  userName: string | null;
  movedAt: string;
}

export interface ApiBranch {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  vehicleCount: number;
  createdAt: string;
}

// ---------- Estatus ----------

/**
 * Valor con el que se envía "En mantenimiento". La API lo valida y lo guarda como IN_MAINTENANCE,
 * pero hoy el código del backend define IN_MANTEINANCE (con error de tipeo): hasta que backend lo
 * corrija, cambiar a mantenimiento falla en el servidor. Si deciden dejar la otra grafía, solo se cambia esta línea.
 */
export const API_MAINTENANCE = "IN_MAINTENANCE";

const FROM_API: Record<string, VehicleStatus> = {
  AVAILABLE: "AVAILABLE",
  IN_MAINTENANCE: "MAINTENANCE",
  IN_MANTEINANCE: "MAINTENANCE", // grafía actual del código del backend; se acepta al leer
  DECOMMISSIONED: "DECOMMISSIONED",
  SOLD: "SOLD",
};

export const fromApiStatus = (status: string): VehicleStatus => FROM_API[status] ?? (status as VehicleStatus);
export const toApiStatus = (status: VehicleStatus): string => (status === "MAINTENANCE" ? API_MAINTENANCE : status);

// ---------- Fechas ----------

/** La API devuelve fechas en UTC. Si llegan sin la "Z", se agrega para que el navegador no las lea como hora local. */
export const utc = (value: string): string => (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`);

// ---------- Vehículos ----------

export function vehicleFromList(d: ApiVehicleListItem): Vehicle {
  return {
    id: d.id,
    vin: d.vin,
    brand: d.brand,
    model: d.model,
    year: d.year,
    color: d.color ?? "",
    price: d.salePrice,
    branchId: d.branchId,
    branchName: d.branchName,
    status: fromApiStatus(d.status),
    lock: null, // el listado solo dice isLocked; los datos del bloqueo vienen en el detalle
    createdAt: utc(d.createdAt),
    updatedAt: utc(d.createdAt),
  };
}

export function lockFromDetail(d: ApiVehicleDetail): VehicleLock | null {
  if (!d.isLocked || !d.lockedAt || !d.lockedUntil) return null;
  return {
    userId: d.lockedByUserId ?? "",
    userName: d.lockedByName ?? "otra persona",
    lockedAt: utc(d.lockedAt),
    expiresAt: utc(d.lockedUntil),
  };
}

export function vehicleFromDetail(d: ApiVehicleDetail): Vehicle {
  return {
    ...vehicleFromList(d),
    purchasePrice: d.purchasePrice,
    rentDailyRate: d.rentDailyRate,
    lock: lockFromDetail(d),
    updatedAt: utc(d.updatedAt),
  };
}

export function movementFromApi(m: ApiMovement): Movement {
  return {
    id: m.id,
    movementType: m.movementType === "ENTRY" ? "ENTRY" : "TRANSFER",
    date: utc(m.movedAt),
    fromBranchId: m.originBranchId ?? "",
    fromBranchName: m.originBranchName ?? "",
    toBranchId: m.destinationBranchId,
    toBranchName: m.destinationBranchName,
    userName: m.userName ?? "—",
    reason: "", // la API todavía no guarda el motivo
  };
}

// ---------- Sucursales ----------

export function branchFromApi(b: ApiBranch): Branch {
  return {
    id: b.id,
    name: b.name,
    city: "", // la API todavía no tiene ciudad
    address: b.address ?? "",
    isActive: true, // la API todavía no tiene activar/desactivar
    createdAt: utc(b.createdAt),
  };
}

export function branchSummaryFromApi(b: ApiBranch): BranchSummary {
  // La API solo cuenta todas las unidades (vehicleCount); no distingue las vendidas.
  return { ...branchFromApi(b), totalUnits: b.vehicleCount, unsoldUnits: b.vehicleCount };
}

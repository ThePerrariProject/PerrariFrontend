// Tipos del módulo de Inventarios (los que usan las pantallas). La conversión desde y hacia los
// campos de la API (salePrice, IN_MAINTENANCE, lockedUntil…) vive en api-mappers.ts.

/** Estatus que se guarda en la unidad. */
export type VehicleStatus = "AVAILABLE" | "MAINTENANCE" | "SOLD" | "DECOMMISSIONED";

/** Estatus que se muestra: "BLOCKED" no se guarda, sale de tener un bloqueo vigente. */
export type DisplayStatus = VehicleStatus | "BLOCKED";

export interface VehicleLock {
  userId: string;
  userName: string;
  /** Fechas ISO en UTC. */
  lockedAt: string;
  expiresAt: string;
}

export interface Branch {
  id: string;
  name: string;
  /** La API todavía no tiene ciudad: llega vacía (""). */
  city: string;
  address: string;
  isActive: boolean;
  createdAt: string;
}

export interface BranchSummary extends Branch {
  /** Todas las unidades de la sucursal. */
  totalUnits: number;
  /** Unidades que no están vendidas (las que impiden desactivar la sucursal). */
  unsoldUnits: number;
}

export interface Vehicle {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  /** Es opcional en la API: llega vacío ("") cuando no tiene color. */
  color: string;
  /** Precio de venta (salePrice en la API). */
  price: number;
  /** Solo viene en el detalle. */
  purchasePrice?: number;
  /** Solo viene en el detalle. */
  rentDailyRate?: number | null;
  branchId: string;
  branchName: string;
  status: VehicleStatus;
  lock: VehicleLock | null;
  createdAt: string;
  updatedAt: string;
}

export interface Movement {
  id: string;
  /** ENTRY = alta del vehículo en una sucursal (sin origen); TRANSFER = traslado. */
  movementType: "ENTRY" | "TRANSFER";
  date: string;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  userName: string;
  reason: string;
}

export interface VehicleDetail extends Vehicle {
  /** Del más reciente al más antiguo. */
  movements: Movement[];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListVehiclesParams {
  /** Busca por VIN, marca o modelo, sin distinguir mayúsculas. */
  search?: string;
  /** Id de sucursal, o "ALL". */
  branchId?: string;
  status?: DisplayStatus | "ALL";
  /** Año como texto, o "ALL". */
  year?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  pageSize?: number;
}

export interface FilterOptions {
  branches: { id: string; name: string; isActive: boolean }[];
  years: number[];
}

export interface StockByBranch {
  branchId: string;
  branchName: string;
  isActive: boolean;
  total: number;
  counts: Record<DisplayStatus, number>;
}

export interface StockSummary {
  total: number;
  totals: Record<DisplayStatus, number>;
  byBranch: StockByBranch[];
}

export interface CreateVehicleInput {
  vin: string;
  brand: string;
  model: string;
  year: number;
  /** Opcional: puede ir vacío. */
  color: string;
  /** Precio de compra (obligatorio en la API). */
  purchasePrice: number;
  /** Precio de venta. */
  price: number;
  branchId: string;
}

/** El VIN, el precio y la sucursal no se editan aquí (precio y sucursal tienen su propia acción). */
export interface UpdateVehicleInput {
  brand: string;
  model: string;
  year: number;
  color: string;
}

export interface ChangePriceInput {
  price: number;
  /** La API todavía no guarda el motivo (ver features.ts). */
  reason?: string;
}

export interface ChangeStatusInput {
  status: VehicleStatus;
}

export interface TransferInput {
  toBranchId: string;
  /** La API todavía no guarda el motivo (ver features.ts). */
  reason?: string;
}

export interface BranchInput {
  name: string;
  /** La API todavía no tiene ciudad (ver features.ts). */
  city?: string;
  address: string;
}

export type ErrorKind = "validation" | "conflict" | "not_found" | "forbidden" | "server";

/**
 * Error del servicio: tipo, título en español y, en validaciones, un detalle por campo.
 * Por ejemplo: new ServiceError("conflict", "Ya existe un vehículo con ese VIN.", { vin: "El VIN ya está registrado." })
 */
export class ServiceError extends Error {
  kind: ErrorKind;
  title: string;
  fieldErrors?: Record<string, string>;

  constructor(kind: ErrorKind, title: string, fieldErrors?: Record<string, string>) {
    super(title);
    this.kind = kind;
    this.title = title;
    this.fieldErrors = fieldErrors;
  }
}

export const GENERIC_ERROR =
  "No fue posible completar la operación. Verifique la información e inténtelo nuevamente.";

/** Texto seguro para mostrar al usuario a partir de cualquier error. Siempre se muestra como texto, nunca como HTML. */
export function errorTitle(err: unknown): string {
  return err instanceof ServiceError && err.title ? err.title : GENERIC_ERROR;
}

export const isForbidden = (err: unknown) => err instanceof ServiceError && err.kind === "forbidden";
export const isNotFound = (err: unknown) => err instanceof ServiceError && err.kind === "not_found";

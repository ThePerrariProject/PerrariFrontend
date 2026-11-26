// ÚNICO archivo de servicios del módulo de Inventarios.
// Las pantallas solo llaman a estas funciones; ninguna toca los datos de prueba.
//
// Hoy trabajan en memoria con mock-data.ts. Para conectar la API real, se reemplaza el cuerpo de
// cada función por un fetch a NEXT_PUBLIC_API_URL conservando la firma y los tipos. Las reglas de
// negocio de abajo (estatus, bloqueo, sucursal inactiva, vendida) son las que aplicará el backend.
// Los errores se lanzan como ServiceError (tipo, título en español y, en validaciones, fieldErrors).

import { formatTime } from "./format";
import { BRANCH_IDS, seedBranches, seedMovements, seedVehicles, type MovementRow, type VehicleRow } from "./mock-data";
import { getProfile, hasPermission, type Permission } from "./simulated-session";
import { allowedStatusTargets, LOCK_MINUTES } from "./status-rules";
import {
  ServiceError,
  type Branch,
  type BranchInput,
  type BranchSummary,
  type ChangePriceInput,
  type ChangeStatusInput,
  type CreateVehicleInput,
  type DisplayStatus,
  type FilterOptions,
  type ListVehiclesParams,
  type Paged,
  type StockSummary,
  type TransferInput,
  type UpdateVehicleInput,
  type Vehicle,
  type VehicleDetail,
  type VehicleStatus,
} from "./types";
import { statusLabel } from "./dictionaries";
import {
  maxYear,
  MIN_YEAR,
  validateReason,
  validateText,
  validateVin,
} from "./validation";

export { ServiceError } from "./types";

// ---------- Estado en memoria (se reinicia al recargar la página) ----------

interface Db {
  branches: Branch[];
  vehicles: VehicleRow[];
  movements: MovementRow[];
  nextVehicle: number;
  nextBranch: number;
  nextMovement: number;
}

let db: Db | null = null;

/** Se crea al primer uso (siempre desde una acción del navegador, nunca durante el prerenderizado). */
function getDb(): Db {
  if (!db) {
    const now = Date.now();
    const branches = seedBranches(now);
    const vehicles = seedVehicles(now);
    const movements = seedMovements(now, branches);
    db = { branches, vehicles, movements, nextVehicle: vehicles.length + 1, nextBranch: branches.length + 1, nextMovement: movements.length + 1 };
  }
  return db;
}

const DELAY_MS = 450;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, DELAY_MS));
const copy = <T>(value: T): T => structuredClone(value);
const norm = (s: string) => s.trim().toLowerCase();

// ---------- Permisos y reglas ----------

function requirePermission(permission: Permission) {
  if (!hasPermission(permission)) throw new ServiceError("forbidden", "No tiene permiso para realizar esta acción.");
}

const activeLock = (row: VehicleRow, now: number) =>
  row.lock && Date.parse(row.lock.expiresAt) > now ? row.lock : null;

/** Estatus efectivo: un bloqueo vigente en una unidad disponible la vuelve "bloqueada". */
function effectiveStatus(row: VehicleRow, now: number): DisplayStatus {
  return row.status === "AVAILABLE" && activeLock(row, now) ? "BLOCKED" : row.status;
}

const lockedByOther = (row: VehicleRow, now: number) => {
  const lock = activeLock(row, now);
  return lock && lock.userId !== getProfile().userId ? lock : null;
};

const blockedMessage = (userName: string, expiresAt: string, action: string) =>
  `La unidad está bloqueada por ${userName} hasta las ${formatTime(expiresAt)}. No se puede ${action}.`;

const soldError = () =>
  new ServiceError("conflict", "La unidad está vendida y no admite cambios.");

const branchName = (id: string) => getDb().branches.find((b) => b.id === id)?.name ?? "—";

function findRow(id: string): VehicleRow {
  const row = getDb().vehicles.find((v) => v.id === id);
  if (!row) throw new ServiceError("not_found", "No se encontró el vehículo solicitado.");
  return row;
}

function findBranch(id: string): Branch {
  const branch = getDb().branches.find((b) => b.id === id);
  if (!branch) throw new ServiceError("not_found", "No se encontró la sucursal solicitada.");
  return branch;
}

function toVehicle(row: VehicleRow): Vehicle {
  return { ...row, branchName: branchName(row.branchId), lock: row.lock ? { ...row.lock } : null };
}

function validationError(fieldErrors: Record<string, string>) {
  return new ServiceError("validation", "Revise los datos ingresados.", fieldErrors);
}

function validateVehicleFields(input: { brand: string; model: string; year: number; color: string }) {
  const errors: Record<string, string> = {};
  const brand = validateText(input.brand, "la marca", 40);
  if (brand) errors.brand = brand;
  const model = validateText(input.model, "el modelo", 40);
  if (model) errors.model = model;
  const color = validateText(input.color, "el color", 30);
  if (color) errors.color = color;
  if (!Number.isInteger(input.year) || input.year < MIN_YEAR || input.year > maxYear()) {
    errors.year = `El año debe estar entre ${MIN_YEAR} y ${maxYear()}.`;
  }
  return errors;
}

function validatePriceValue(price: number): string | undefined {
  if (!Number.isFinite(price) || price <= 0) return "El precio debe ser mayor que cero.";
  if (Math.round(price * 100) !== price * 100 && Math.abs(Math.round(price * 100) - price * 100) > 1e-6) {
    return "El precio admite como máximo dos decimales.";
  }
  return undefined;
}

// ---------- Vehículos ----------

export async function listarVehiculos(params: ListVehiclesParams = {}): Promise<Paged<Vehicle>> {
  await wait();
  requirePermission("VEHICLES:READ");
  const { search = "", branchId = "ALL", status = "ALL", year = "ALL", minPrice, maxPrice, page = 1, pageSize = 10 } = params;

  // Caso de error simulado: buscar "error" para probar el estado de error del listado.
  if (norm(search) === "error") throw new ServiceError("server", "No fue posible conectar con el servidor.");

  const now = Date.now();
  const tokens = norm(search).split(/\s+/).filter(Boolean);

  const filtered = getDb().vehicles.filter((row) => {
    if (tokens.length) {
      const haystack = `${row.vin} ${row.brand} ${row.model}`.toLowerCase();
      if (!tokens.every((t) => haystack.includes(t))) return false;
    }
    if (branchId !== "ALL" && row.branchId !== branchId) return false;
    if (status !== "ALL" && effectiveStatus(row, now) !== status) return false;
    if (year !== "ALL" && String(row.year) !== year) return false;
    if (minPrice !== undefined && row.price < minPrice) return false;
    if (maxPrice !== undefined && row.price > maxPrice) return false;
    return true;
  });

  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize).map(toVehicle),
    total: filtered.length,
    page,
    pageSize,
  };
}

export async function obtenerOpcionesFiltro(): Promise<FilterOptions> {
  await wait();
  requirePermission("VEHICLES:READ");
  const { branches, vehicles } = getDb();
  return {
    branches: branches.map((b) => ({ id: b.id, name: b.name, isActive: b.isActive })),
    years: [...new Set(vehicles.map((v) => v.year))].sort((a, b) => b - a),
  };
}

export async function obtenerVehiculo(id: string): Promise<VehicleDetail> {
  await wait();
  requirePermission("VEHICLES:READ");
  const row = findRow(id);
  const movements = getDb()
    .movements.filter((m) => m.vehicleId === id)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .map(({ vehicleId: _vehicleId, ...movement }) => {
      void _vehicleId;
      return movement;
    });
  return { ...toVehicle(row), movements: copy(movements) };
}

export async function crearVehiculo(input: CreateVehicleInput): Promise<Vehicle> {
  await wait();
  requirePermission("VEHICLES:CREATE");

  const errors = validateVehicleFields(input);
  const vinError = validateVin(input.vin);
  if (vinError) errors.vin = vinError;
  const priceError = validatePriceValue(input.price);
  if (priceError) errors.price = priceError;
  const branch = getDb().branches.find((b) => b.id === input.branchId);
  if (!branch || !branch.isActive) errors.branchId = "Seleccione una sucursal activa.";
  if (Object.keys(errors).length) throw validationError(errors);

  // Caso de error simulado: un VIN que ya está registrado.
  if (getDb().vehicles.some((v) => v.vin === input.vin.trim())) {
    throw new ServiceError("conflict", "Ya existe un vehículo registrado con ese VIN.", { vin: "El VIN ya está registrado." });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const row: VehicleRow = {
    id: `veh-${String(db.nextVehicle++).padStart(3, "0")}`,
    vin: input.vin.trim(),
    brand: input.brand.trim(),
    model: input.model.trim(),
    year: input.year,
    color: input.color.trim(),
    price: input.price,
    branchId: input.branchId,
    status: "AVAILABLE",
    lock: null,
    createdAt: now,
    updatedAt: now,
  };
  db.vehicles.unshift(row);
  return toVehicle(row);
}

export async function actualizarVehiculo(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
  await wait();
  requirePermission("VEHICLES:UPDATE");
  const row = findRow(id);
  if (row.status === "SOLD") throw soldError();
  const errors = validateVehicleFields(input);
  if (Object.keys(errors).length) throw validationError(errors);

  row.brand = input.brand.trim();
  row.model = input.model.trim();
  row.year = input.year;
  row.color = input.color.trim();
  row.updatedAt = new Date().toISOString();
  return toVehicle(row);
}

export async function cambiarPrecio(id: string, input: ChangePriceInput): Promise<Vehicle> {
  await wait();
  requirePermission("VEHICLES:UPDATE");
  const row = findRow(id);
  if (row.status === "SOLD") throw soldError();

  const errors: Record<string, string> = {};
  const priceError = validatePriceValue(input.price);
  if (priceError) errors.price = priceError;
  else if (input.price === row.price) errors.price = "El nuevo precio debe ser distinto del actual.";
  const reason = validateReason(input.reason);
  if (reason) errors.reason = reason;
  if (Object.keys(errors).length) throw validationError(errors);

  row.price = input.price;
  row.updatedAt = new Date().toISOString();
  return toVehicle(row);
}

export async function cambiarEstatus(id: string, input: ChangeStatusInput): Promise<Vehicle> {
  await wait();
  requirePermission("VEHICLES:UPDATE");
  const row = findRow(id);
  if (row.status === "SOLD") throw soldError();

  const now = Date.now();
  const other = lockedByOther(row, now);
  if (other) throw new ServiceError("conflict", blockedMessage(other.userName, other.expiresAt, "cambiar el estatus"));

  if (!allowedStatusTargets(row.status).includes(input.status)) {
    throw new ServiceError(
      "conflict",
      `No se puede cambiar el estatus de «${statusLabel(row.status)}» a «${statusLabel(input.status)}».`,
      { status: "Seleccione un estatus permitido." },
    );
  }

  row.status = input.status as VehicleStatus;
  // Una unidad que deja de estar disponible ya no puede conservar su bloqueo.
  if (row.status !== "AVAILABLE") row.lock = null;
  row.updatedAt = new Date().toISOString();
  return toVehicle(row);
}

export async function transferirVehiculo(id: string, input: TransferInput): Promise<Vehicle> {
  await wait();
  requirePermission("VEHICLES:UPDATE");
  const row = findRow(id);
  if (row.status === "SOLD") throw soldError();

  const other = lockedByOther(row, Date.now());
  if (other) throw new ServiceError("conflict", blockedMessage(other.userName, other.expiresAt, "transferir"));

  const errors: Record<string, string> = {};
  const destination = getDb().branches.find((b) => b.id === input.toBranchId);
  if (!input.toBranchId || !destination) errors.toBranchId = "Seleccione la sucursal de destino.";
  else if (destination.id === row.branchId) errors.toBranchId = "Seleccione una sucursal distinta de la actual.";
  const reason = validateReason(input.reason);
  if (reason) errors.reason = reason;
  if (Object.keys(errors).length) throw validationError(errors);

  if (destination && !destination.isActive) {
    throw new ServiceError("conflict", "La sucursal de destino está inactiva.", { toBranchId: "Seleccione una sucursal activa." });
  }

  const db = getDb();
  db.movements.push({
    id: `mov-${String(db.nextMovement++).padStart(3, "0")}`,
    vehicleId: row.id,
    date: new Date().toISOString(),
    fromBranchId: row.branchId,
    fromBranchName: branchName(row.branchId),
    toBranchId: input.toBranchId,
    toBranchName: branchName(input.toBranchId),
    userName: getProfile().userName,
    reason: input.reason.trim(),
  });
  row.branchId = input.toBranchId;
  row.updatedAt = new Date().toISOString();
  return toVehicle(row);
}

export async function bloquearVehiculo(id: string): Promise<Vehicle> {
  await wait();
  requirePermission("SALES:CREATE");
  const row = findRow(id);
  if (row.status === "SOLD") throw new ServiceError("conflict", "Una unidad vendida no se puede bloquear.");
  if (row.status !== "AVAILABLE") throw new ServiceError("conflict", "Solo se puede bloquear una unidad disponible.");

  const now = Date.now();
  const current = activeLock(row, now);
  if (current) {
    const own = current.userId === getProfile().userId;
    throw new ServiceError(
      "conflict",
      own
        ? "Usted ya tiene bloqueada esta unidad."
        : `La unidad ya está bloqueada por ${current.userName} hasta las ${formatTime(current.expiresAt)}.`,
    );
  }

  const profile = getProfile();
  row.lock = {
    userId: profile.userId,
    userName: profile.userName,
    lockedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + LOCK_MINUTES * 60_000).toISOString(),
  };
  row.updatedAt = new Date(now).toISOString();
  return toVehicle(row);
}

export async function liberarVehiculo(id: string): Promise<Vehicle> {
  await wait();
  if (!hasPermission("SALES:CREATE") && !hasPermission("VEHICLES:UPDATE")) {
    throw new ServiceError("forbidden", "No tiene permiso para realizar esta acción.");
  }
  const row = findRow(id);
  const current = activeLock(row, Date.now());
  if (!current) throw new ServiceError("conflict", "La unidad no está bloqueada.");

  const own = current.userId === getProfile().userId;
  if (!own && !hasPermission("VEHICLES:UPDATE")) {
    throw new ServiceError("conflict", `La unidad está bloqueada por ${current.userName}. Solo esa persona o un encargado de inventario puede liberarla.`);
  }
  row.lock = null;
  row.updatedAt = new Date().toISOString();
  return toVehicle(row);
}

// ---------- Existencias ----------

export async function obtenerExistencias(): Promise<StockSummary> {
  await wait();
  requirePermission("VEHICLES:READ");
  const now = Date.now();
  const { branches, vehicles } = getDb();
  const empty = (): Record<DisplayStatus, number> => ({ AVAILABLE: 0, BLOCKED: 0, MAINTENANCE: 0, SOLD: 0, DECOMMISSIONED: 0 });

  const totals = empty();
  const byBranch = branches.map((b) => ({ branchId: b.id, branchName: b.name, isActive: b.isActive, total: 0, counts: empty() }));

  for (const row of vehicles) {
    const status = effectiveStatus(row, now);
    totals[status] += 1;
    const entry = byBranch.find((b) => b.branchId === row.branchId);
    if (entry) {
      entry.counts[status] += 1;
      entry.total += 1;
    }
  }
  return { total: vehicles.length, totals, byBranch };
}

// ---------- Sucursales ----------

function summarize(branch: Branch): BranchSummary {
  const units = getDb().vehicles.filter((v) => v.branchId === branch.id);
  return { ...branch, totalUnits: units.length, unsoldUnits: units.filter((v) => v.status !== "SOLD").length };
}

function validateBranch(input: BranchInput, exceptId?: string) {
  const errors: Record<string, string> = {};
  const name = validateText(input.name, "el nombre de la sucursal", 60);
  if (name) errors.name = name;
  else if (input.name.trim().length < 3) errors.name = "El nombre debe tener al menos 3 caracteres.";
  const city = validateText(input.city, "la ciudad", 60);
  if (city) errors.city = city;
  const address = validateText(input.address, "la dirección", 120);
  if (address) errors.address = address;
  if (Object.keys(errors).length) throw validationError(errors);

  if (getDb().branches.some((b) => b.id !== exceptId && norm(b.name) === norm(input.name))) {
    throw new ServiceError("conflict", "Ya existe una sucursal con ese nombre.", { name: "El nombre ya está registrado." });
  }
}

export async function listarSucursales(): Promise<BranchSummary[]> {
  await wait();
  requirePermission("VEHICLES:READ");
  return getDb()
    .branches.map(summarize)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function obtenerSucursal(id: string): Promise<Branch> {
  await wait();
  requirePermission("VEHICLES:READ");
  return copy(findBranch(id));
}

export async function crearSucursal(input: BranchInput): Promise<Branch> {
  await wait();
  requirePermission("VEHICLES:CREATE");
  validateBranch(input);
  const db = getDb();
  const branch: Branch = {
    id: `suc-${String(db.nextBranch++).padStart(3, "0")}`,
    name: input.name.trim(),
    city: input.city.trim(),
    address: input.address.trim(),
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  db.branches.push(branch);
  return copy(branch);
}

export async function actualizarSucursal(id: string, input: BranchInput): Promise<Branch> {
  await wait();
  requirePermission("VEHICLES:UPDATE");
  const branch = findBranch(id);
  validateBranch(input, id);
  branch.name = input.name.trim();
  branch.city = input.city.trim();
  branch.address = input.address.trim();
  return copy(branch);
}

export async function desactivarSucursal(id: string): Promise<Branch> {
  await wait();
  requirePermission("VEHICLES:DELETE");
  const branch = findBranch(id);
  if (!branch.isActive) throw new ServiceError("conflict", "La sucursal ya está inactiva.");
  const unsold = summarize(branch).unsoldUnits;
  if (unsold > 0) {
    throw new ServiceError(
      "conflict",
      `No se puede desactivar la sucursal: tiene ${unsold} ${unsold === 1 ? "unidad que no está vendida" : "unidades que no están vendidas"}. Transfiérala${unsold === 1 ? "" : "s"} antes.`,
    );
  }
  branch.isActive = false;
  return copy(branch);
}

export async function reactivarSucursal(id: string): Promise<Branch> {
  await wait();
  requirePermission("VEHICLES:UPDATE");
  const branch = findBranch(id);
  if (branch.isActive) throw new ServiceError("conflict", "La sucursal ya está activa.");
  branch.isActive = true;
  return copy(branch);
}

// Solo para pruebas: ids de las sucursales de ejemplo.
export { BRANCH_IDS };

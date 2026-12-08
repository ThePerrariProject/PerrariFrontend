import { describe, it, expect } from "vitest";
import {
  API_MAINTENANCE,
  fromApiStatus,
  toApiStatus,
  utc,
  vehicleFromList,
  vehicleFromDetail,
  lockFromDetail,
  movementFromApi,
  branchFromApi,
  branchSummaryFromApi,
} from "../../app/inventarios/_lib/api-mappers";
import type {
  ApiVehicleListItem,
  ApiVehicleDetail,
  ApiMovement,
  ApiBranch,
} from "../../app/inventarios/_lib/api-mappers";

// Datos ficticios. Las fechas de la API llegan en UTC, a veces sin la "Z".
const listItem = (cambios: Partial<ApiVehicleListItem> = {}): ApiVehicleListItem => ({
  id: "veh-1",
  vin: "1HGCM82633A004352",
  brand: "Marca Prueba",
  model: "Modelo Prueba",
  year: 2024,
  color: "Rojo",
  salePrice: 1500000,
  status: "AVAILABLE",
  branchId: "suc-1",
  branchName: "Sucursal Centro",
  isLocked: false,
  createdAt: "2026-03-15T18:30:00",
  ...cambios,
});

const detalle = (cambios: Partial<ApiVehicleDetail> = {}): ApiVehicleDetail => ({
  ...listItem(),
  purchasePrice: 1200000,
  rentDailyRate: 3500,
  lockedAt: null,
  lockedUntil: null,
  lockedByUserId: null,
  lockedByName: null,
  updatedAt: "2026-03-16T10:00:00",
  ...cambios,
});

const movimiento = (cambios: Partial<ApiMovement> = {}): ApiMovement => ({
  id: "mov-1",
  movementType: "TRANSFER",
  originBranchId: "suc-1",
  originBranchName: "Sucursal Centro",
  destinationBranchId: "suc-2",
  destinationBranchName: "Sucursal Norte",
  userId: "usuario-1",
  userName: "Ana Prueba",
  movedAt: "2026-03-15T18:30:00",
  ...cambios,
});

const sucursal = (cambios: Partial<ApiBranch> = {}): ApiBranch => ({
  id: "suc-1",
  name: "Sucursal Centro",
  address: "Calle Falsa 123",
  phone: null,
  vehicleCount: 7,
  createdAt: "2026-01-10T08:00:00",
  ...cambios,
});

describe("utc", () => {
  it("agrega la Z cuando la fecha no trae zona horaria", () => {
    expect(utc("2026-03-15T18:30:00")).toBe("2026-03-15T18:30:00Z");
    expect(utc("2026-03-15T18:30:00.123")).toBe("2026-03-15T18:30:00.123Z");
  });

  it("no cambia una fecha que ya termina en Z", () => {
    expect(utc("2026-03-15T18:30:00Z")).toBe("2026-03-15T18:30:00Z");
  });

  it("no cambia una fecha con desfase explícito", () => {
    expect(utc("2026-03-15T12:30:00-06:00")).toBe("2026-03-15T12:30:00-06:00");
    expect(utc("2026-03-15T18:30:00+00:00")).toBe("2026-03-15T18:30:00+00:00");
  });

  it("la fecha resultante se lee como UTC y no como hora local", () => {
    const fecha = new Date(utc("2026-03-15T18:30:00"));
    expect(fecha.toISOString()).toBe("2026-03-15T18:30:00.000Z");
  });
});

describe("estatus", () => {
  it("convierte los estatus de la API a los de la pantalla", () => {
    expect(fromApiStatus("AVAILABLE")).toBe("AVAILABLE");
    expect(fromApiStatus("SOLD")).toBe("SOLD");
    expect(fromApiStatus("DECOMMISSIONED")).toBe("DECOMMISSIONED");
    expect(fromApiStatus("IN_MAINTENANCE")).toBe("MAINTENANCE");
  });

  it("acepta también la grafía con error de tipeo del backend", () => {
    expect(fromApiStatus("IN_MANTEINANCE")).toBe("MAINTENANCE");
  });

  it("conserva un estatus desconocido en lugar de fallar", () => {
    expect(fromApiStatus("OTRO_ESTATUS")).toBe("OTRO_ESTATUS");
  });

  it("al enviar, mantenimiento usa el valor de la API", () => {
    expect(toApiStatus("MAINTENANCE")).toBe(API_MAINTENANCE);
    expect(API_MAINTENANCE).toBe("IN_MAINTENANCE");
  });

  it("al enviar, los demás estatus no cambian", () => {
    expect(toApiStatus("AVAILABLE")).toBe("AVAILABLE");
    expect(toApiStatus("SOLD")).toBe("SOLD");
  });
});

describe("vehicleFromList", () => {
  it("convierte un vehículo del listado", () => {
    expect(vehicleFromList(listItem())).toEqual({
      id: "veh-1",
      vin: "1HGCM82633A004352",
      brand: "Marca Prueba",
      model: "Modelo Prueba",
      year: 2024,
      color: "Rojo",
      price: 1500000,
      branchId: "suc-1",
      branchName: "Sucursal Centro",
      status: "AVAILABLE",
      lock: null,
      createdAt: "2026-03-15T18:30:00Z",
      updatedAt: "2026-03-15T18:30:00Z",
    });
  });

  it("usa texto vacío cuando no hay color", () => {
    expect(vehicleFromList(listItem({ color: null })).color).toBe("");
  });

  it("no trae datos de bloqueo aunque esté bloqueado (vienen en el detalle)", () => {
    expect(vehicleFromList(listItem({ isLocked: true })).lock).toBeNull();
  });

  it("traduce el estatus de mantenimiento", () => {
    expect(vehicleFromList(listItem({ status: "IN_MAINTENANCE" })).status).toBe("MAINTENANCE");
  });
});

describe("lockFromDetail", () => {
  it("devuelve el bloqueo con fechas en UTC", () => {
    const lock = lockFromDetail(
      detalle({
        isLocked: true,
        lockedAt: "2026-03-15T18:00:00",
        lockedUntil: "2026-03-15T18:05:00",
        lockedByUserId: "usuario-9",
        lockedByName: "Luis Prueba",
      }),
    );
    expect(lock).toEqual({
      userId: "usuario-9",
      userName: "Luis Prueba",
      lockedAt: "2026-03-15T18:00:00Z",
      expiresAt: "2026-03-15T18:05:00Z",
    });
  });

  it("no hay bloqueo si la unidad no está bloqueada", () => {
    expect(
      lockFromDetail(
        detalle({ isLocked: false, lockedAt: "2026-03-15T18:00:00", lockedUntil: "2026-03-15T18:05:00" }),
      ),
    ).toBeNull();
  });

  it("no hay bloqueo si faltan las fechas", () => {
    expect(lockFromDetail(detalle({ isLocked: true, lockedAt: null, lockedUntil: "2026-03-15T18:05:00" }))).toBeNull();
    expect(lockFromDetail(detalle({ isLocked: true, lockedAt: "2026-03-15T18:00:00", lockedUntil: null }))).toBeNull();
  });

  it("usa 'otra persona' cuando no viene el nombre", () => {
    const lock = lockFromDetail(
      detalle({ isLocked: true, lockedAt: "2026-03-15T18:00:00", lockedUntil: "2026-03-15T18:05:00" }),
    );
    expect(lock?.userName).toBe("otra persona");
    expect(lock?.userId).toBe("");
  });
});

describe("vehicleFromDetail", () => {
  it("agrega precio de compra, renta, bloqueo y fecha de actualización", () => {
    const v = vehicleFromDetail(
      detalle({
        isLocked: true,
        lockedAt: "2026-03-15T18:00:00",
        lockedUntil: "2026-03-15T18:05:00",
        lockedByUserId: "usuario-9",
        lockedByName: "Luis Prueba",
      }),
    );
    expect(v.purchasePrice).toBe(1200000);
    expect(v.rentDailyRate).toBe(3500);
    expect(v.price).toBe(1500000);
    expect(v.updatedAt).toBe("2026-03-16T10:00:00Z");
    expect(v.createdAt).toBe("2026-03-15T18:30:00Z");
    expect(v.lock?.userName).toBe("Luis Prueba");
  });

  it("sin bloqueo deja lock en null", () => {
    expect(vehicleFromDetail(detalle()).lock).toBeNull();
  });

  it("conserva una renta diaria vacía", () => {
    expect(vehicleFromDetail(detalle({ rentDailyRate: null })).rentDailyRate).toBeNull();
  });
});

describe("movementFromApi", () => {
  it("convierte un traslado", () => {
    expect(movementFromApi(movimiento())).toEqual({
      id: "mov-1",
      movementType: "TRANSFER",
      date: "2026-03-15T18:30:00Z",
      fromBranchId: "suc-1",
      fromBranchName: "Sucursal Centro",
      toBranchId: "suc-2",
      toBranchName: "Sucursal Norte",
      userName: "Ana Prueba",
      reason: "",
    });
  });

  it("reconoce una entrada, que no tiene sucursal de origen", () => {
    const m = movementFromApi(
      movimiento({ movementType: "ENTRY", originBranchId: null, originBranchName: null }),
    );
    expect(m.movementType).toBe("ENTRY");
    expect(m.fromBranchId).toBe("");
    expect(m.fromBranchName).toBe("");
  });

  it("cualquier otro tipo se muestra como traslado", () => {
    expect(movementFromApi(movimiento({ movementType: "DESCONOCIDO" })).movementType).toBe("TRANSFER");
  });

  it("muestra un guion cuando no viene el nombre de quien lo hizo", () => {
    expect(movementFromApi(movimiento({ userName: null })).userName).toBe("—");
  });
});

describe("branchFromApi", () => {
  it("convierte una sucursal", () => {
    expect(branchFromApi(sucursal())).toEqual({
      id: "suc-1",
      name: "Sucursal Centro",
      city: "",
      address: "Calle Falsa 123",
      isActive: true,
      createdAt: "2026-01-10T08:00:00Z",
    });
  });

  it("usa texto vacío cuando no hay dirección", () => {
    expect(branchFromApi(sucursal({ address: null })).address).toBe("");
  });
});

describe("branchSummaryFromApi", () => {
  it("cuenta todas las unidades de la sucursal", () => {
    const resumen = branchSummaryFromApi(sucursal({ vehicleCount: 12 }));
    expect(resumen.totalUnits).toBe(12);
    expect(resumen.unsoldUnits).toBe(12);
    expect(resumen.name).toBe("Sucursal Centro");
  });

  it("una sucursal sin unidades queda en cero", () => {
    const resumen = branchSummaryFromApi(sucursal({ vehicleCount: 0 }));
    expect(resumen.totalUnits).toBe(0);
    expect(resumen.unsoldUnits).toBe(0);
  });
});

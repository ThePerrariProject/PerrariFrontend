import { describe, it, expect } from "vitest";
import {
  utc,
  clientFromApi,
  vehicleFromApi,
  lockFromApi,
  simulationFromApi,
  quotationFromList,
  quotationFromDetail,
  saleFromList,
  saleFromDetail,
  receiptFromApi,
} from "../../app/ventas/_lib/api-mappers";
import type {
  ApiClientListItem,
  ApiVehicleListItem,
  ApiVehicleDetail,
  ApiQuotationSimulation,
  ApiQuotationListItem,
  ApiQuotationDetail,
  ApiSaleListItem,
  ApiSaleDetail,
  ApiSaleReceipt,
} from "../../app/ventas/_lib/api-mappers";

// Datos ficticios. Las fechas de la API llegan en UTC, a veces sin la "Z".
const ESTADO_COT = "VIGENTE" as ApiQuotationListItem["status"];
const ESTADO_VENTA = "COMPLETADA" as ApiSaleListItem["status"];
const PAGO = "FINANCIAMIENTO" as ApiSaleListItem["paymentMethod"];

const cliente = (c: Partial<ApiClientListItem> = {}): ApiClientListItem => ({
  id: "cli-1",
  name: "Cliente Prueba",
  rfc: "XAXX010101000",
  phone: "8710000000",
  email: "cliente@ejemplo.com",
  isActive: true,
  createdAt: "2026-01-10T08:00:00",
  ...c,
});

const vehiculo = (c: Partial<ApiVehicleListItem> = {}): ApiVehicleListItem => ({
  id: "veh-1",
  vin: "1HGCM82633A004352",
  brand: "Marca Prueba",
  model: "Modelo Prueba",
  year: 2024,
  color: "Rojo",
  salePrice: 220000,
  status: "AVAILABLE",
  branchId: "suc-1",
  branchName: "Sucursal Centro",
  isLocked: false,
  createdAt: "2026-03-15T18:30:00",
  ...c,
});

const detalleVehiculo = (c: Partial<ApiVehicleDetail> = {}): ApiVehicleDetail => ({
  ...vehiculo(),
  lockedAt: null,
  lockedUntil: null,
  lockedByUserId: null,
  lockedByName: null,
  ...c,
});

const simulacion = (c: Partial<ApiQuotationSimulation> = {}): ApiQuotationSimulation => ({
  vehicleId: "veh-1",
  totalAmount: 220000,
  downPayment: 20000,
  amountToFinance: 200000,
  termMonths: 24,
  monthlyPayment: 9418.32,
  annualInterestRate: 0.12,
  ...c,
});

const cotLista = (c: Partial<ApiQuotationListItem> = {}): ApiQuotationListItem => ({
  id: "cot-1",
  quotationNumber: "COT-0001",
  clientId: "cli-1",
  clientName: "Cliente Prueba",
  vehicleId: "veh-1",
  vehicleVin: "1HGCM82633A004352",
  vehicleBrand: "Marca Prueba",
  vehicleModel: "Modelo Prueba",
  totalAmount: 220000,
  downPayment: 20000,
  termMonths: 24,
  validUntil: "2026-04-30",
  status: ESTADO_COT,
  createdAt: "2026-03-15T18:30:00",
  ...c,
});

const cotDetalle = (c: Partial<ApiQuotationDetail> = {}): ApiQuotationDetail => ({
  id: "cot-1",
  quotationNumber: "COT-0001",
  clientId: "cli-1",
  clientName: "Cliente Prueba",
  clientRfc: "XAXX010101000",
  vehicleId: "veh-1",
  vehicleVin: "1HGCM82633A004352",
  vehicleBrand: "Marca Prueba",
  vehicleModel: "Modelo Prueba",
  vehicleYear: 2024,
  vehicleColor: "Rojo",
  userId: "asesor-1",
  advisorName: "Ana Prueba",
  totalAmount: 220000,
  downPayment: 20000,
  amountToFinance: 200000,
  termMonths: 24,
  monthlyPayment: 9418.32,
  annualInterestRate: 0.12,
  validUntil: "2026-04-30",
  status: ESTADO_COT,
  createdAt: "2026-03-15T18:30:00",
  ...c,
});

const ventaLista = (c: Partial<ApiSaleListItem> = {}): ApiSaleListItem => ({
  id: "ven-1",
  saleNumber: "VEN-0001",
  saleDate: "2026-03-15T18:30:00",
  clientId: "cli-1",
  clientName: "Cliente Prueba",
  vehicleId: "veh-1",
  vehicleVin: "1HGCM82633A004352",
  vehicleBrand: "Marca Prueba",
  vehicleModel: "Modelo Prueba",
  advisorId: "asesor-1",
  advisorName: "Ana Prueba",
  paymentMethod: PAGO,
  totalAmount: 220000,
  downPayment: 20000,
  status: ESTADO_VENTA,
  ...c,
});

const ventaDetalle = (c: Partial<ApiSaleDetail> = {}): ApiSaleDetail => ({
  id: "ven-1",
  saleNumber: "VEN-0001",
  saleDate: "2026-03-15T18:30:00",
  clientId: "cli-1",
  clientName: "Cliente Prueba",
  clientRfc: "XAXX010101000",
  vehicleId: "veh-1",
  vehicleVin: "1HGCM82633A004352",
  vehicleBrand: "Marca Prueba",
  vehicleModel: "Modelo Prueba",
  vehicleYear: 2024,
  vehicleColor: "Rojo",
  advisorId: "asesor-1",
  advisorName: "Ana Prueba",
  quotationId: "cot-1",
  quotationNumber: "COT-0001",
  paymentMethod: PAGO,
  totalAmount: 220000,
  downPayment: 20000,
  balanceDue: 200000,
  status: ESTADO_VENTA,
  cancellationReason: null,
  createdAt: "2026-03-15T18:30:00",
  ...c,
});

const comprobante = (c: Partial<ApiSaleReceipt> = {}): ApiSaleReceipt => ({
  saleNumber: "VEN-0001",
  saleDate: "2026-03-15T18:30:00",
  status: ESTADO_VENTA,
  client: { name: "Cliente Prueba", rfc: "XAXX010101000", phone: "8710000000", email: "cliente@ejemplo.com" },
  vehicle: { vin: "1HGCM82633A004352", brand: "Marca Prueba", model: "Modelo Prueba", year: 2024, color: "Rojo" },
  quotationNumber: "COT-0001",
  paymentMethod: PAGO,
  totalAmount: 220000,
  downPayment: 20000,
  balanceDue: 200000,
  advisorName: "Ana Prueba",
  issuedAt: "2026-03-15T19:00:00",
  ...c,
});

describe("utc", () => {
  it("agrega la Z cuando la fecha no trae zona horaria", () => {
    expect(utc("2026-03-15T18:30:00")).toBe("2026-03-15T18:30:00Z");
  });

  it("no cambia una fecha con Z o con desfase", () => {
    expect(utc("2026-03-15T18:30:00Z")).toBe("2026-03-15T18:30:00Z");
    expect(utc("2026-03-15T12:30:00-06:00")).toBe("2026-03-15T12:30:00-06:00");
  });
});

describe("clientFromApi", () => {
  it("convierte un cliente y deja la dirección vacía", () => {
    expect(clientFromApi(cliente())).toEqual({
      id: "cli-1",
      name: "Cliente Prueba",
      rfc: "XAXX010101000",
      phone: "8710000000",
      email: "cliente@ejemplo.com",
      address: "",
    });
  });
});

describe("vehicleFromApi", () => {
  it("convierte un vehículo", () => {
    expect(vehicleFromApi(vehiculo())).toEqual({
      id: "veh-1",
      vin: "1HGCM82633A004352",
      brand: "Marca Prueba",
      model: "Modelo Prueba",
      year: 2024,
      color: "Rojo",
      salePrice: 220000,
      branchName: "Sucursal Centro",
    });
  });

  it("usa texto vacío cuando no hay color", () => {
    expect(vehicleFromApi(vehiculo({ color: null })).color).toBe("");
  });
});

describe("lockFromApi", () => {
  it("devuelve el bloqueo con la fecha de vencimiento en UTC", () => {
    expect(
      lockFromApi(
        detalleVehiculo({
          isLocked: true,
          lockedUntil: "2026-03-15T18:05:00",
          lockedByUserId: "asesor-9",
          lockedByName: "Luis Prueba",
        }),
      ),
    ).toEqual({ userId: "asesor-9", userName: "Luis Prueba", expiresAt: "2026-03-15T18:05:00Z" });
  });

  it("no hay bloqueo si la unidad no está bloqueada", () => {
    expect(
      lockFromApi(detalleVehiculo({ isLocked: false, lockedUntil: "2026-03-15T18:05:00", lockedByUserId: "a" })),
    ).toBeNull();
  });

  it("no hay bloqueo si falta el vencimiento o la persona", () => {
    expect(lockFromApi(detalleVehiculo({ isLocked: true, lockedUntil: null, lockedByUserId: "a" }))).toBeNull();
    expect(
      lockFromApi(detalleVehiculo({ isLocked: true, lockedUntil: "2026-03-15T18:05:00", lockedByUserId: null })),
    ).toBeNull();
  });

  it("usa 'Otro asesor' cuando no viene el nombre", () => {
    const lock = lockFromApi(
      detalleVehiculo({ isLocked: true, lockedUntil: "2026-03-15T18:05:00", lockedByUserId: "asesor-9" }),
    );
    expect(lock?.userName).toBe("Otro asesor");
  });
});

describe("simulationFromApi", () => {
  it("muestra lo que devuelve la API", () => {
    expect(simulationFromApi(simulacion())).toEqual({
      vehicleId: "veh-1",
      total: 220000,
      downPayment: 20000,
      financedAmount: 200000,
      termMonths: 24,
      monthlyPayment: 9418.32,
      annualInterestRate: 0.12,
    });
  });

  it("de contado la mensualidad queda vacía (null)", () => {
    const r = simulationFromApi(simulacion({ termMonths: 0, monthlyPayment: null, amountToFinance: 0 }));
    expect(r.monthlyPayment).toBeNull();
    expect(r.termMonths).toBe(0);
  });

  it("no recalcula la mensualidad: muestra el valor de la API", () => {
    expect(simulationFromApi(simulacion({ monthlyPayment: 1 })).monthlyPayment).toBe(1);
  });
});

describe("quotationFromList", () => {
  it("convierte una cotización del listado", () => {
    const c = quotationFromList(cotLista());
    expect(c.id).toBe("cot-1");
    expect(c.folio).toBe("COT-0001");
    expect(c.date).toBe("2026-03-15T18:30:00Z");
    expect(c.validUntil).toBe("2026-04-30");
    expect(c.client.name).toBe("Cliente Prueba");
    expect(c.vehicle.salePrice).toBe(220000);
    expect(c.total).toBe(220000);
    expect(c.downPayment).toBe(20000);
    expect(c.termMonths).toBe(24);
    expect(c.financedAmount).toBe(200000);
    expect(c.monthlyPayment).toBeNull();
    expect(c.status).toBe(ESTADO_COT);
  });

  it("el monto a financiar nunca es negativo", () => {
    expect(quotationFromList(cotLista({ totalAmount: 100, downPayment: 500 })).financedAmount).toBe(0);
  });
});

describe("quotationFromDetail", () => {
  it("convierte el detalle con los datos del asesor y la mensualidad", () => {
    const c = quotationFromDetail(cotDetalle());
    expect(c.client.rfc).toBe("XAXX010101000");
    expect(c.vehicle.year).toBe(2024);
    expect(c.vehicle.color).toBe("Rojo");
    expect(c.advisorId).toBe("asesor-1");
    expect(c.advisorName).toBe("Ana Prueba");
    expect(c.financedAmount).toBe(200000);
    expect(c.monthlyPayment).toBe(9418.32);
    expect(c.annualInterestRate).toBe(0.12);
    expect(c.date).toBe("2026-03-15T18:30:00Z");
  });

  it("muestra un guion si no hay nombre del asesor y texto vacío si no hay color", () => {
    const c = quotationFromDetail(cotDetalle({ advisorName: null, vehicleColor: null }));
    expect(c.advisorName).toBe("—");
    expect(c.vehicle.color).toBe("");
  });

  it("una cotización de contado conserva la mensualidad vacía", () => {
    expect(quotationFromDetail(cotDetalle({ termMonths: 0, monthlyPayment: null })).monthlyPayment).toBeNull();
  });
});

describe("saleFromList", () => {
  it("convierte una venta del listado", () => {
    const v = saleFromList(ventaLista());
    expect(v.folio).toBe("VEN-0001");
    expect(v.date).toBe("2026-03-15T18:30:00Z");
    expect(v.client.name).toBe("Cliente Prueba");
    expect(v.advisorId).toBe("asesor-1");
    expect(v.advisorName).toBe("Ana Prueba");
    expect(v.paymentMethod).toBe(PAGO);
    expect(v.total).toBe(220000);
    expect(v.financedAmount).toBe(200000);
    expect(v.status).toBe(ESTADO_VENTA);
  });

  it("muestra un guion si no hay nombre del asesor", () => {
    expect(saleFromList(ventaLista({ advisorName: null })).advisorName).toBe("—");
  });

  it("el monto a financiar nunca es negativo", () => {
    expect(saleFromList(ventaLista({ totalAmount: 100, downPayment: 500 })).financedAmount).toBe(0);
  });
});

describe("saleFromDetail", () => {
  it("convierte el detalle con cotización y saldo", () => {
    const v = saleFromDetail(ventaDetalle());
    expect(v.client.rfc).toBe("XAXX010101000");
    expect(v.vehicle.year).toBe(2024);
    expect(v.quotationId).toBe("cot-1");
    expect(v.quotationNumber).toBe("COT-0001");
    expect(v.financedAmount).toBe(200000);
    expect(v.reason).toBeNull();
  });

  it("incluye el motivo cuando la venta fue cancelada", () => {
    const v = saleFromDetail(ventaDetalle({ cancellationReason: "El cliente desistió." }));
    expect(v.reason).toBe("El cliente desistió.");
  });

  it("una venta de contado no tiene saldo por financiar", () => {
    expect(saleFromDetail(ventaDetalle({ downPayment: 220000, balanceDue: 0 })).financedAmount).toBe(0);
  });

  it("acepta una venta sin cotización", () => {
    const v = saleFromDetail(ventaDetalle({ quotationId: null, quotationNumber: null }));
    expect(v.quotationId).toBeNull();
    expect(v.quotationNumber).toBeNull();
  });

  it("muestra un guion sin asesor y texto vacío sin color", () => {
    const v = saleFromDetail(ventaDetalle({ advisorName: null, vehicleColor: null }));
    expect(v.advisorName).toBe("—");
    expect(v.vehicle.color).toBe("");
  });
});

describe("receiptFromApi", () => {
  it("convierte el comprobante con fechas en UTC", () => {
    expect(receiptFromApi(comprobante())).toEqual({
      saleNumber: "VEN-0001",
      saleDate: "2026-03-15T18:30:00Z",
      status: ESTADO_VENTA,
      client: { name: "Cliente Prueba", rfc: "XAXX010101000", phone: "8710000000", email: "cliente@ejemplo.com" },
      vehicle: { vin: "1HGCM82633A004352", brand: "Marca Prueba", model: "Modelo Prueba", year: 2024, color: "Rojo" },
      quotationNumber: "COT-0001",
      paymentMethod: PAGO,
      totalAmount: 220000,
      downPayment: 20000,
      balanceDue: 200000,
      advisorName: "Ana Prueba",
      issuedAt: "2026-03-15T19:00:00Z",
    });
  });

  it("muestra un guion sin asesor y texto vacío sin color", () => {
    const r = receiptFromApi(comprobante({ advisorName: null, vehicle: { vin: "V", brand: "B", model: "M", year: 2020, color: null } }));
    expect(r.advisorName).toBe("—");
    expect(r.vehicle.color).toBe("");
  });

  it("acepta un comprobante sin cotización", () => {
    expect(receiptFromApi(comprobante({ quotationNumber: null })).quotationNumber).toBeNull();
  });
});

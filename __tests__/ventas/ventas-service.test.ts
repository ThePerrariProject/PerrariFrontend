// Pruebas del servicio de Ventas (app/ventas/_lib/ventas-service.ts).
// Sin backend real: MSW responde con datos ficticios. Token ficticio sin "exp".
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import * as svc from "../../app/ventas/_lib/ventas-service";
import { ServiceError } from "../../app/ventas/_lib/types";
import {
  clientFromApi,
  lockFromApi,
  quotationFromDetail,
  quotationFromList,
  receiptFromApi,
  saleFromDetail,
  saleFromList,
  simulationFromApi,
  vehicleFromApi,
} from "../../app/ventas/_lib/api-mappers";

// ---------- Sesión ficticia ----------
const b64 = (obj: object) => btoa(JSON.stringify(obj)).replace(/=+$/, "");
const TOKEN_FALSO = `${b64({ alg: "none", typ: "JWT" })}.${b64({
  sub: "u-prueba",
  permission: ["SALES:READ"],
})}.firma-falsa`;

// Valores que el servicio usa o que vienen de types.ts (no importa su valor exacto aquí).
const cualquiera = (valor: string) => valor as never;
const SESION_EXPIRADA = "Su sesión ha expirado. Ingrese nuevamente.";
const GENERIC_SERVER = "No fue posible completar la operación. Inténtelo más tarde.";

// ---------- Registro de peticiones ----------
type Captura = { method: string; path: string; query: Record<string, string>; body: unknown };
let capturas: Captura[] = [];

async function capturar(request: Request) {
  const url = new URL(request.url);
  let body: unknown = undefined;
  if (request.method !== "GET") {
    const texto = await request.text();
    body = texto ? JSON.parse(texto) : undefined;
  }
  capturas.push({
    method: request.method,
    path: url.pathname,
    query: Object.fromEntries(url.searchParams),
    body,
  });
}

function responder(method: "get" | "post", ruta: string, cuerpo: unknown, status = 200) {
  server.use(
    http[method](`*${ruta}`, async ({ request }) => {
      await capturar(request);
      return HttpResponse.json(cuerpo as never, { status });
    }),
  );
}

function responderSinCuerpo(method: "get" | "post", ruta: string) {
  server.use(
    http[method](`*${ruta}`, async ({ request }) => {
      await capturar(request);
      return new HttpResponse(null, { status: 204 });
    }),
  );
}

// ---------- Datos ficticios ----------
const pagina = <T>(items: T[], extra: Record<string, unknown> = {}) => ({
  items,
  page: 1,
  pageSize: 8,
  totalCount: items.length,
  totalPages: 1,
  ...extra,
});

const ventaLista = () => ({
  id: "s-1",
  saleNumber: "V-0001",
  saleDate: "2026-12-01T16:00:00Z",
  clientId: "c-1",
  clientName: "Cliente Prueba",
  vehicleId: "v-1",
  vehicleVin: "VINPRUEBA0000001",
  vehicleBrand: "Marca Prueba",
  vehicleModel: "Modelo X",
  advisorId: "u-prueba",
  advisorName: "Asesor Prueba",
  paymentMethod: cualquiera("FINANCING"),
  totalAmount: 220000,
  downPayment: 20000,
  status: cualquiera("COMPLETED"),
});

const ventaDetalle = (extra: Record<string, unknown> = {}) => ({
  ...ventaLista(),
  clientRfc: "XAXX010101000",
  vehicleYear: 2025,
  vehicleColor: "Rojo",
  quotationId: "q-1",
  quotationNumber: "C-0001",
  balanceDue: 200000,
  cancellationReason: null,
  createdAt: "2026-12-01T16:00:00Z",
  ...extra,
});

const comprobante = () => ({
  saleNumber: "V-0001",
  saleDate: "2026-12-01T16:00:00Z",
  status: cualquiera("COMPLETED"),
  client: { name: "Cliente Prueba", rfc: "XAXX010101000", phone: "5550000000", email: "cliente@prueba.test" },
  vehicle: { vin: "VINPRUEBA0000001", brand: "Marca Prueba", model: "Modelo X", year: 2025, color: null },
  quotationNumber: null,
  paymentMethod: cualquiera("FINANCING"),
  totalAmount: 220000,
  downPayment: 20000,
  balanceDue: 200000,
  advisorName: "Asesor Prueba",
  issuedAt: "2026-12-01T16:05:00Z",
});

const cotizacionLista = () => ({
  id: "q-1",
  quotationNumber: "C-0001",
  clientId: "c-1",
  clientName: "Cliente Prueba",
  vehicleId: "v-1",
  vehicleVin: "VINPRUEBA0000001",
  vehicleBrand: "Marca Prueba",
  vehicleModel: "Modelo X",
  totalAmount: 100000,
  downPayment: 0,
  termMonths: 12,
  validUntil: "2026-12-15",
  status: cualquiera("ACTIVE"),
  createdAt: "2026-12-01T16:00:00Z",
});

const cotizacionDetalle = (extra: Record<string, unknown> = {}) => ({
  ...cotizacionLista(),
  clientRfc: "XAXX010101000",
  vehicleYear: 2025,
  vehicleColor: "Rojo",
  userId: "u-prueba",
  advisorName: "Asesor Prueba",
  amountToFinance: 100000,
  monthlyPayment: 8884.88,
  annualInterestRate: 12,
  ...extra,
});

const simulacion = () => ({
  vehicleId: "v-1",
  totalAmount: 100000,
  downPayment: 0,
  amountToFinance: 100000,
  termMonths: 12,
  monthlyPayment: 8884.88,
  annualInterestRate: 12,
});

const cliente = () => ({
  id: "c-1",
  name: "Cliente Prueba",
  rfc: "XAXX010101000",
  phone: "5550000000",
  email: "cliente@prueba.test",
  isActive: true,
  createdAt: "2026-11-01T16:00:00Z",
});

const vehiculo = () => ({
  id: "v-1",
  vin: "VINPRUEBA0000001",
  brand: "Marca Prueba",
  model: "Modelo X",
  year: 2025,
  color: "Rojo",
  salePrice: 220000,
  status: "AVAILABLE",
  branchId: "b-1",
  branchName: "Sucursal Prueba",
  isLocked: false,
  createdAt: "2026-11-01T16:00:00Z",
});

const vehiculoBloqueado = () => ({
  ...vehiculo(),
  isLocked: true,
  lockedAt: "2026-12-07T15:00:00Z",
  lockedUntil: "2026-12-07T15:30:00Z",
  lockedByUserId: "u-prueba",
  lockedByName: "Asesor Prueba",
});

// ---------- Servidor simulado ----------
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  capturas = [];
  window.localStorage.setItem("accessToken", TOKEN_FALSO);
});
afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

// ---------- Pruebas ----------
describe("ventas-service: sin sesión", () => {
  it("sin token no llama a la API y pide ingresar de nuevo", async () => {
    window.localStorage.removeItem("accessToken");
    responder("get", "/api/sales", pagina([]));

    const promesa = svc.listarVentas();
    await expect(promesa).rejects.toBeInstanceOf(ServiceError);
    await expect(promesa).rejects.toMatchObject({ kind: "forbidden", title: SESION_EXPIRADA });
    expect(capturas).toHaveLength(0);
  });

  it("con un token que no se puede leer tampoco llama a la API", async () => {
    window.localStorage.setItem("accessToken", "esto-no-es-un-token");
    responder("post", "/api/sales", ventaDetalle());

    await expect(
      svc.cerrarVenta({ clientId: "c-1", vehicleId: "v-1", paymentMethod: cualquiera("FINANCING") } as never),
    ).rejects.toMatchObject({ kind: "forbidden", title: SESION_EXPIRADA });
    expect(capturas).toHaveLength(0);
  });
});

describe("ventas-service: lecturas", () => {
  it("listarVentas sin filtros manda solo page=1 y pageSize=8", async () => {
    responder("get", "/api/sales", pagina([ventaLista()]));

    await svc.listarVentas();

    expect(capturas).toHaveLength(1);
    expect(capturas[0].path).toBe("/api/sales");
    expect(capturas[0].query).toEqual({ page: "1", pageSize: "8" });
  });

  it("listarVentas manda los filtros con datos, recorta la búsqueda y omite 'ALL'", async () => {
    responder("get", "/api/sales", pagina([ventaLista()]));

    await svc.listarVentas({
      search: "  Cliente Prueba  ",
      clientId: "c-1",
      vehicleId: "v-1",
      userId: "u-prueba",
      status: cualquiera("ALL"),
      paymentMethod: cualquiera("FINANCING"),
      dateFrom: "2026-12-01",
      dateTo: "2026-12-07",
      page: 3,
      pageSize: 20,
    });

    expect(capturas[0].query).toEqual({
      search: "Cliente Prueba",
      clientId: "c-1",
      vehicleId: "v-1",
      userId: "u-prueba",
      paymentMethod: "FINANCING",
      from: "2026-12-01",
      to: "2026-12-07",
      page: "3",
      pageSize: "20",
    });
  });

  it("listarVentas manda el estado cuando no es 'ALL' y omite paymentMethod 'ALL'", async () => {
    responder("get", "/api/sales", pagina([]));

    await svc.listarVentas({ status: cualquiera("CANCELLED"), paymentMethod: cualquiera("ALL"), search: "   " });

    expect(capturas[0].query).toEqual({ status: "CANCELLED", page: "1", pageSize: "8" });
  });

  it("listarVentas convierte la respuesta con saleFromList y totalCount pasa a total", async () => {
    const item = ventaLista();
    responder("get", "/api/sales", pagina([item], { page: 2, pageSize: 8, totalCount: 15, totalPages: 2 }));

    const resultado = await svc.listarVentas({ page: 2 });

    expect(resultado).toEqual({ items: [saleFromList(item)], total: 15, page: 2, pageSize: 8 });
  });

  it("listarVentasPorCliente usa la ruta del cliente y no manda clientId, vehicleId ni userId", async () => {
    const item = ventaLista();
    responder("get", "/api/clients/c-9/sales", pagina([item], { totalCount: 1 }));

    const resultado = await svc.listarVentasPorCliente("c-9", {
      clientId: "otro",
      vehicleId: "v-1",
      userId: "u-prueba",
      search: " abc ",
    });

    expect(capturas[0].path).toBe("/api/clients/c-9/sales");
    expect(capturas[0].query).toEqual({ search: "abc", page: "1", pageSize: "8" });
    expect(resultado).toEqual({ items: [saleFromList(item)], total: 1, page: 1, pageSize: 8 });
  });

  it("obtenerVenta pide el detalle y lo convierte con saleFromDetail", async () => {
    const detalle = ventaDetalle();
    responder("get", "/api/sales/s-1", detalle);

    const venta = await svc.obtenerVenta("s-1");

    expect(capturas[0]).toMatchObject({ method: "GET", path: "/api/sales/s-1" });
    expect(venta).toEqual(saleFromDetail(detalle as never));
  });

  it("obtenerComprobante pide el comprobante y lo convierte con receiptFromApi", async () => {
    const datos = comprobante();
    responder("get", "/api/sales/s-1/receipt", datos);

    const resultado = await svc.obtenerComprobante("s-1");

    expect(capturas[0].path).toBe("/api/sales/s-1/receipt");
    expect(resultado).toEqual(receiptFromApi(datos as never));
  });

  it("listarCotizaciones manda filtros, omite 'ALL' y convierte con quotationFromList", async () => {
    const item = cotizacionLista();
    responder("get", "/api/quotations", pagina([item], { totalCount: 1 }));

    const resultado = await svc.listarCotizaciones({
      search: "  C-0001 ",
      clientId: "c-1",
      status: cualquiera("ALL"),
    });

    expect(capturas[0].query).toEqual({ search: "C-0001", clientId: "c-1", page: "1", pageSize: "8" });
    expect(resultado).toEqual({ items: [quotationFromList(item as never)], total: 1, page: 1, pageSize: 8 });
  });

  it("listarCotizaciones manda el estado cuando no es 'ALL'", async () => {
    responder("get", "/api/quotations", pagina([]));

    await svc.listarCotizaciones({ status: cualquiera("EXPIRED"), page: 2, pageSize: 4 });

    expect(capturas[0].query).toEqual({ status: "EXPIRED", page: "2", pageSize: "4" });
  });

  it("obtenerCotizacion pide el detalle y lo convierte con quotationFromDetail", async () => {
    const detalle = cotizacionDetalle();
    responder("get", "/api/quotations/q-1", detalle);

    const resultado = await svc.obtenerCotizacion("q-1");

    expect(capturas[0].path).toBe("/api/quotations/q-1");
    expect(resultado).toEqual(quotationFromDetail(detalle as never));
  });

  it("buscarClientes pide solo clientes activos, 50 por página, y recorta la búsqueda", async () => {
    const item = cliente();
    responder("get", "/api/clients", pagina([item]));

    const resultado = await svc.buscarClientes("  Prueba  ");

    expect(capturas[0].query).toEqual({ search: "Prueba", isActive: "true", page: "1", pageSize: "50" });
    expect(resultado).toEqual([clientFromApi(item)]);
  });

  it("buscarClientes sin texto no manda search", async () => {
    responder("get", "/api/clients", pagina([]));

    const resultado = await svc.buscarClientes();

    expect(capturas[0].query).toEqual({ isActive: "true", page: "1", pageSize: "50" });
    expect(resultado).toEqual([]);
  });

  it("buscarVehiculosDisponibles pide solo vehículos AVAILABLE", async () => {
    const item = vehiculo();
    responder("get", "/api/vehicles", pagina([item]));

    const resultado = await svc.buscarVehiculosDisponibles(" Modelo ");

    expect(capturas[0].query).toEqual({ search: "Modelo", status: "AVAILABLE", page: "1", pageSize: "50" });
    expect(resultado).toEqual([vehicleFromApi(item)]);
  });

  it("buscarVehiculosDisponibles sin texto no manda search", async () => {
    responder("get", "/api/vehicles", pagina([]));

    await svc.buscarVehiculosDisponibles("   ");

    expect(capturas[0].query).toEqual({ status: "AVAILABLE", page: "1", pageSize: "50" });
  });
});

describe("ventas-service: cotizaciones", () => {
  it("simularCotizacion a plazo manda el enganche y convierte con simulationFromApi", async () => {
    const datos = simulacion();
    responder("post", "/api/quotations/simulate", datos);

    const resultado = await svc.simularCotizacion("v-1", 0, 12);

    expect(capturas[0]).toMatchObject({
      method: "POST",
      path: "/api/quotations/simulate",
      body: { vehicleId: "v-1", downPayment: 0, termMonths: 12 },
    });
    expect(resultado).toEqual(simulationFromApi(datos));
  });

  it("simularCotizacion de contado (plazo 0) manda el enganche como null", async () => {
    responder("post", "/api/quotations/simulate", { ...simulacion(), termMonths: 0, monthlyPayment: null });

    await svc.simularCotizacion("v-1", 50000, 0);

    expect(capturas[0].body).toEqual({ vehicleId: "v-1", downPayment: null, termMonths: 0 });
  });

  it("crearCotizacion manda los datos y convierte con quotationFromDetail", async () => {
    const detalle = cotizacionDetalle({ termMonths: 24, totalAmount: 220000 });
    responder("post", "/api/quotations/create", detalle);

    const resultado = await svc.crearCotizacion({
      clientId: "c-1",
      vehicleId: "v-1",
      downPayment: 20000,
      termMonths: 24,
      validUntil: "2026-12-15",
    } as never);

    expect(capturas[0].body).toEqual({
      clientId: "c-1",
      vehicleId: "v-1",
      downPayment: 20000,
      termMonths: 24,
      validUntil: "2026-12-15",
    });
    expect(resultado).toEqual(quotationFromDetail(detalle as never));
  });

  it("crearCotizacion sin enganche ni vigencia manda null en ambos", async () => {
    responder("post", "/api/quotations/create", cotizacionDetalle());

    await svc.crearCotizacion({ clientId: "c-1", vehicleId: "v-1", termMonths: 12, validUntil: "" } as never);

    expect(capturas[0].body).toEqual({
      clientId: "c-1",
      vehicleId: "v-1",
      downPayment: null,
      termMonths: 12,
      validUntil: null,
    });
  });

  it("crearCotizacion de contado (plazo 0) ignora el enganche y manda null", async () => {
    responder("post", "/api/quotations/create", cotizacionDetalle({ termMonths: 0 }));

    await svc.crearCotizacion({
      clientId: "c-1",
      vehicleId: "v-1",
      downPayment: 30000,
      termMonths: 0,
      validUntil: "2026-12-15",
    } as never);

    expect(capturas[0].body).toMatchObject({ downPayment: null, termMonths: 0 });
  });

  it("cancelarCotizacion hace POST a /cancel y convierte el detalle", async () => {
    const detalle = cotizacionDetalle({ status: "CANCELLED" });
    responder("post", "/api/quotations/q-1/cancel", detalle);

    const resultado = await svc.cancelarCotizacion("q-1");

    expect(capturas[0]).toMatchObject({ method: "POST", path: "/api/quotations/q-1/cancel" });
    expect(resultado).toEqual(quotationFromDetail(detalle as never));
  });
});

describe("ventas-service: bloqueo de vehículo", () => {
  it("bloquearVehiculoParaVenta regresa el vehículo con su bloqueo", async () => {
    const detalle = vehiculoBloqueado();
    responder("post", "/api/vehicles/v-1/lock", detalle);

    const resultado = await svc.bloquearVehiculoParaVenta("v-1");

    expect(capturas[0]).toMatchObject({ method: "POST", path: "/api/vehicles/v-1/lock" });
    expect(resultado).toEqual({ ...vehicleFromApi(detalle), lock: lockFromApi(detalle) });
  });

  it("bloquearVehiculoParaVenta con 409 avisa el conflicto con el mensaje del servidor", async () => {
    responder("post", "/api/vehicles/v-1/lock", { title: "El vehículo ya está apartado por otro asesor." }, 409);

    await expect(svc.bloquearVehiculoParaVenta("v-1")).rejects.toMatchObject({
      kind: "conflict",
      title: "El vehículo ya está apartado por otro asesor.",
    });
  });

  it("liberarVehiculoDeVenta hace POST a /unlock y no regresa nada", async () => {
    responderSinCuerpo("post", "/api/vehicles/v-1/unlock");

    await expect(svc.liberarVehiculoDeVenta("v-1")).resolves.toBeUndefined();
    expect(capturas).toHaveLength(1);
    expect(capturas[0]).toMatchObject({ method: "POST", path: "/api/vehicles/v-1/unlock" });
  });
});

describe("ventas-service: cerrar y cancelar venta", () => {
  it("cerrarVenta con financiamiento manda enganche y cotización", async () => {
    const detalle = ventaDetalle();
    responder("post", "/api/sales", detalle);

    const resultado = await svc.cerrarVenta({
      clientId: "c-1",
      vehicleId: "v-1",
      quoteId: "q-1",
      paymentMethod: cualquiera("FINANCING"),
      downPayment: 20000,
    } as never);

    expect(capturas[0].body).toEqual({
      clientId: "c-1",
      vehicleId: "v-1",
      quotationId: "q-1",
      paymentMethod: "FINANCING",
      downPayment: 20000,
    });
    expect(resultado).toEqual(saleFromDetail(detalle as never));
  });

  it("cerrarVenta con financiamiento sin enganche manda 0", async () => {
    responder("post", "/api/sales", ventaDetalle());

    await svc.cerrarVenta({
      clientId: "c-1",
      vehicleId: "v-1",
      quoteId: "",
      paymentMethod: cualquiera("FINANCING"),
    } as never);

    expect(capturas[0].body).toMatchObject({ quotationId: null, downPayment: 0 });
  });

  it("cerrarVenta sin financiamiento manda el enganche como null aunque venga capturado", async () => {
    responder("post", "/api/sales", ventaDetalle({ paymentMethod: "CASH", quotationId: null }));

    await svc.cerrarVenta({
      clientId: "c-1",
      vehicleId: "v-1",
      paymentMethod: cualquiera("CASH"),
      downPayment: 50000,
    } as never);

    expect(capturas[0].body).toEqual({
      clientId: "c-1",
      vehicleId: "v-1",
      quotationId: null,
      paymentMethod: "CASH",
      downPayment: null,
    });
  });

  it("cerrarVenta con 400 reporta el error de quotationId en el campo quoteId", async () => {
    responder(
      "post",
      "/api/sales",
      {
        title: "One or more validation errors occurred.",
        status: 400,
        errors: { QuotationId: ["La cotización ya no está vigente."], ClientId: "Cliente inválido." },
      },
      400,
    );

    await expect(
      svc.cerrarVenta({ clientId: "c-1", vehicleId: "v-1", quoteId: "q-1", paymentMethod: cualquiera("FINANCING") } as never),
    ).rejects.toMatchObject({
      kind: "validation",
      title: "Revise los datos ingresados.",
      fieldErrors: { quoteId: "La cotización ya no está vigente.", clientId: "Cliente inválido." },
    });
  });

  it("cancelarVenta manda el motivo sin espacios al inicio ni al final", async () => {
    const detalle = ventaDetalle({ status: "CANCELLED", cancellationReason: "Cliente desistió" });
    responder("post", "/api/sales/s-1/cancel", detalle);

    const resultado = await svc.cancelarVenta("s-1", { reason: "   Cliente desistió   " } as never);

    expect(capturas[0]).toMatchObject({
      method: "POST",
      path: "/api/sales/s-1/cancel",
      body: { reason: "Cliente desistió" },
    });
    expect(resultado).toEqual(saleFromDetail(detalle as never));
  });
});

describe("ventas-service: errores del servidor", () => {
  it("403 sin mensaje usa el texto de permiso por defecto", async () => {
    responder("post", "/api/sales/s-1/cancel", {}, 403);

    await expect(svc.cancelarVenta("s-1", { reason: "Motivo" } as never)).rejects.toMatchObject({
      kind: "forbidden",
      title: "No tiene permiso para realizar esta acción.",
    });
  });

  it("404 usa el mensaje del servidor", async () => {
    responder("get", "/api/sales/no-existe", { title: "La venta no existe." }, 404);

    await expect(svc.obtenerVenta("no-existe")).rejects.toMatchObject({
      kind: "not_found",
      title: "La venta no existe.",
    });
  });

  it("500 muestra un mensaje genérico sin detalles técnicos", async () => {
    responder("get", "/api/quotations", { title: "NullReferenceException en QuotationService" }, 500);

    const promesa = svc.listarCotizaciones();
    await expect(promesa).rejects.toBeInstanceOf(ServiceError);
    await expect(promesa).rejects.toMatchObject({ kind: "server", title: GENERIC_SERVER });
  });
});

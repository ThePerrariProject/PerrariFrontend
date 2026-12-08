import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import {
  ServiceError,
  listarVehiculos,
  obtenerOpcionesFiltro,
  obtenerVehiculo,
  crearVehiculo,
  actualizarVehiculo,
  cambiarPrecio,
  cambiarEstatus,
  transferirVehiculo,
  bloquearVehiculo,
  liberarVehiculo,
  obtenerExistencias,
  listarSucursales,
  obtenerSucursal,
  crearSucursal,
  actualizarSucursal,
  desactivarSucursal,
  reactivarSucursal,
} from "../../app/inventarios/_lib/inventory-service";

// Todas las peticiones se simulan con MSW; cualquiera no prevista hace fallar la prueba.
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- el cuerpo de cada peticion simulada cambia de forma segun la prueba
type Llamada = { metodo: string; ruta: string; query: URLSearchParams; cuerpo: any };
let llamadas: Llamada[] = [];

// Token ficticio con la persona y los permisos indicados.
function tokenCon(payload: unknown): string {
  const base64url = btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `cabecera-falsa.${base64url}.firma-falsa`;
}
function iniciarSesion(permisos: string[] = [], userId = "usuario-1") {
  window.localStorage.setItem("accessToken", tokenCon({ sub: userId, permission: permisos }));
}

// Servicio simulado: responde lo indicado y registra cada petición.
function servir(metodo: "get" | "post" | "put", ruta: string, estado = 200, cuerpo: unknown = {}) {
  server.use(
    http[metodo](`*${ruta}`, async ({ request }) => {
      const url = new URL(request.url);
      const texto = await request.clone().text();
      llamadas.push({ metodo, ruta: url.pathname, query: url.searchParams, cuerpo: texto ? JSON.parse(texto) : null });
      return HttpResponse.json(cuerpo as Record<string, unknown>, { status: estado });
    }),
  );
}
const veces = (metodo: string, ruta: string) => llamadas.filter((l) => l.metodo === metodo && l.ruta === ruta);

// Datos ficticios. Las fechas de la API llegan en UTC, a veces sin la "Z".
const apiVehiculo = (c: Record<string, unknown> = {}) => ({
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
  purchasePrice: 1200000,
  rentDailyRate: 3500,
  lockedAt: null,
  lockedUntil: null,
  lockedByUserId: null,
  lockedByName: null,
  updatedAt: "2026-03-16T10:00:00",
  ...c,
});
const bloqueadoPor = (userId: string, nombre: string | null = "Luis Prueba") =>
  apiVehiculo({
    isLocked: true,
    lockedAt: "2026-03-15T18:00:00",
    lockedUntil: "2026-03-15T18:05:00",
    lockedByUserId: userId,
    lockedByName: nombre,
  });
const apiSucursal = (c: Record<string, unknown> = {}) => ({
  id: "suc-1",
  name: "Sucursal Centro",
  address: "Calle Falsa 123",
  phone: "8710000000",
  vehicleCount: 7,
  createdAt: "2026-01-10T08:00:00",
  ...c,
});

beforeEach(() => {
  window.localStorage.clear();
  llamadas = [];
});

afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
});

describe("sin sesión", () => {
  it("no llama a la API y pide ingresar de nuevo", async () => {
    await expect(listarVehiculos()).rejects.toMatchObject({
      kind: "forbidden",
      title: "Su sesión ha expirado. Ingrese nuevamente.",
    });
    await expect(bloquearVehiculo("veh-1")).rejects.toBeInstanceOf(ServiceError);
    expect(llamadas).toHaveLength(0);
  });
});

describe("listarVehiculos", () => {
  const pagina = (items: unknown[]) => ({ items, page: 1, pageSize: 10, totalCount: items.length, totalPages: 1 });

  it("devuelve los vehículos convertidos y los datos de paginación", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([apiVehiculo(), apiVehiculo({ id: "veh-2", status: "IN_MAINTENANCE" })]));
    const r = await listarVehiculos();
    expect(r.total).toBe(2);
    expect(r.page).toBe(1);
    expect(r.items.map((v) => v.id)).toEqual(["veh-1", "veh-2"]);
    expect(r.items[0].price).toBe(1500000);
    expect(r.items[1].status).toBe("MAINTENANCE");
  });

  it("sin filtros envía solo la página y el tamaño", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([]));
    await listarVehiculos();
    const q = llamadas[0].query;
    expect(q.get("page")).toBe("1");
    expect(q.get("pageSize")).toBe("10");
    expect(q.has("search")).toBe(false);
    expect(q.has("branchId")).toBe(false);
    expect(q.has("status")).toBe(false);
  });

  it("envía los filtros recortados y el estatus de mantenimiento con el valor de la API", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([]));
    await listarVehiculos({ search: "  ana  ", branchId: "suc-2", status: "MAINTENANCE", page: 3, pageSize: 25 });
    const q = llamadas[0].query;
    expect(q.get("search")).toBe("ana");
    expect(q.get("branchId")).toBe("suc-2");
    expect(q.get("status")).toBe("IN_MAINTENANCE");
    expect(q.get("page")).toBe("3");
    expect(q.get("pageSize")).toBe("25");
  });

  it("el filtro 'bloqueada' no se envía a la API", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([]));
    await listarVehiculos({ status: "BLOCKED" });
    expect(llamadas[0].query.has("status")).toBe(false);
  });

  it("de una unidad bloqueada pide el detalle para saber quién la tiene", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([apiVehiculo({ isLocked: true })]));
    servir("get", "/api/vehicles/veh-1", 200, bloqueadoPor("usuario-9"));
    const r = await listarVehiculos();
    expect(r.items[0].lock?.userName).toBe("Luis Prueba");
    expect(r.items[0].lock?.expiresAt).toBe("2026-03-15T18:05:00Z");
  });

  it("si falla el detalle de una unidad bloqueada, muestra el listado sin datos del bloqueo", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([apiVehiculo({ isLocked: true })]));
    servir("get", "/api/vehicles/veh-1", 500, { title: "Error interno" });
    const r = await listarVehiculos();
    expect(r.items).toHaveLength(1);
    expect(r.items[0].lock).toBeNull();
  });

  it("no pide detalle de las unidades que no están bloqueadas", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 200, pagina([apiVehiculo()]));
    await listarVehiculos();
    expect(llamadas).toHaveLength(1);
  });

  it("un 500 se convierte en un mensaje genérico sin detalles internos", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles", 500, { title: "NullReferenceException" });
    await expect(listarVehiculos()).rejects.toMatchObject({
      kind: "server",
      title: "No fue posible completar la operación. Inténtelo más tarde.",
    });
  });
});

describe("obtenerOpcionesFiltro", () => {
  it("devuelve las sucursales y deja los años vacíos", async () => {
    iniciarSesion();
    servir("get", "/api/branches", 200, [apiSucursal(), apiSucursal({ id: "suc-2", name: "Sucursal Norte" })]);
    const r = await obtenerOpcionesFiltro();
    expect(r.branches).toEqual([
      { id: "suc-1", name: "Sucursal Centro", isActive: true },
      { id: "suc-2", name: "Sucursal Norte", isActive: true },
    ]);
    expect(r.years).toEqual([]);
  });
});

describe("obtenerVehiculo", () => {
  it("junta el detalle con sus movimientos", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 200, apiVehiculo());
    servir("get", "/api/vehicles/veh-1/movements", 200, {
      items: [
        {
          id: "mov-1",
          movementType: "TRANSFER",
          originBranchId: "suc-1",
          originBranchName: "Sucursal Centro",
          destinationBranchId: "suc-2",
          destinationBranchName: "Sucursal Norte",
          userId: "usuario-1",
          userName: "Ana Prueba",
          movedAt: "2026-03-15T18:30:00",
        },
      ],
      page: 1,
      pageSize: 100,
      totalCount: 1,
      totalPages: 1,
    });
    const r = await obtenerVehiculo("veh-1");
    expect(r.id).toBe("veh-1");
    expect(r.purchasePrice).toBe(1200000);
    expect(r.movements).toHaveLength(1);
    expect(r.movements[0].toBranchName).toBe("Sucursal Norte");
    expect(veces("get", "/api/vehicles/veh-1/movements")[0].query.get("pageSize")).toBe("100");
  });

  it("un 404 se muestra como 'no encontrado'", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 404, { title: "Vehículo no encontrado." });
    servir("get", "/api/vehicles/veh-1/movements", 404, { title: "Vehículo no encontrado." });
    await expect(obtenerVehiculo("veh-1")).rejects.toMatchObject({ kind: "not_found" });
  });
});

describe("crearVehiculo", () => {
  const entrada = {
    vin: "  1HGCM82633A004352 ",
    brand: " Marca Prueba ",
    model: " Modelo Prueba ",
    year: 2024,
    color: "  ",
    purchasePrice: 1200000,
    price: 1500000,
    branchId: "suc-1",
  } as never;

  it("envía los datos recortados, con el color vacío como null y el precio como salePrice", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles", 201, apiVehiculo());
    const r = await crearVehiculo(entrada);
    expect(llamadas[0].cuerpo).toEqual({
      vin: "1HGCM82633A004352",
      brand: "Marca Prueba",
      model: "Modelo Prueba",
      year: 2024,
      color: null,
      purchasePrice: 1200000,
      salePrice: 1500000,
      rentDailyRate: null,
      branchId: "suc-1",
    });
    expect(r.id).toBe("veh-1");
  });

  it("un 400 llega con los errores por campo y salePrice se muestra como price", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles", 400, {
      title: "Datos inválidos",
      errors: { SalePrice: ["Precio inválido."], Vin: ["El VIN ya existe."] },
    });
    await expect(crearVehiculo(entrada)).rejects.toMatchObject({
      kind: "validation",
      title: "Datos inválidos",
      fieldErrors: { price: "Precio inválido.", vin: "El VIN ya existe." },
    });
  });

  it("un 409 se muestra como conflicto con el mensaje de la API", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles", 409, { title: "Ya existe un vehículo con ese VIN." });
    await expect(crearVehiculo(entrada)).rejects.toMatchObject({
      kind: "conflict",
      title: "Ya existe un vehículo con ese VIN.",
    });
  });
});

describe("actualizarVehiculo y cambiarPrecio", () => {
  it("actualizar lee el vehículo y reenvía todo, conservando la tarifa de renta y el precio", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 200, apiVehiculo());
    servir("put", "/api/vehicles/veh-1", 200, apiVehiculo({ brand: "Otra Marca" }));
    const r = await actualizarVehiculo("veh-1", { brand: "Otra Marca", model: "Modelo Prueba", year: 2023, color: "Azul" } as never);
    expect(veces("put", "/api/vehicles/veh-1")[0].cuerpo).toEqual({
      brand: "Otra Marca",
      model: "Modelo Prueba",
      year: 2023,
      color: "Azul",
      salePrice: 1500000,
      rentDailyRate: 3500,
    });
    expect(r.brand).toBe("Otra Marca");
  });

  it("un color vacío se envía como null", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 200, apiVehiculo());
    servir("put", "/api/vehicles/veh-1", 200, apiVehiculo());
    await actualizarVehiculo("veh-1", { brand: "M", model: "X", year: 2024, color: "   " } as never);
    expect(veces("put", "/api/vehicles/veh-1")[0].cuerpo.color).toBeNull();
  });

  it("cambiar el precio conserva el resto de los datos", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 200, apiVehiculo());
    servir("put", "/api/vehicles/veh-1", 200, apiVehiculo({ salePrice: 1600000 }));
    const r = await cambiarPrecio("veh-1", { price: 1600000 } as never);
    expect(veces("put", "/api/vehicles/veh-1")[0].cuerpo).toEqual({
      brand: "Marca Prueba",
      model: "Modelo Prueba",
      year: 2024,
      color: "Rojo",
      salePrice: 1600000,
      rentDailyRate: 3500,
    });
    expect(r.price).toBe(1600000);
  });

  it("un 400 en el precio se muestra en el campo price", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 200, apiVehiculo());
    servir("put", "/api/vehicles/veh-1", 400, { title: "Datos inválidos", errors: { SalePrice: ["Debe ser mayor que cero."] } });
    await expect(cambiarPrecio("veh-1", { price: 0 } as never)).rejects.toMatchObject({
      fieldErrors: { price: "Debe ser mayor que cero." },
    });
  });
});

describe("cambiarEstatus", () => {
  it("mantenimiento se envía con el valor que espera la API", async () => {
    iniciarSesion();
    servir("put", "/api/vehicles/veh-1/status", 200, apiVehiculo({ status: "IN_MAINTENANCE" }));
    const r = await cambiarEstatus("veh-1", { status: "MAINTENANCE" } as never);
    expect(llamadas[0].cuerpo).toEqual({ status: "IN_MAINTENANCE" });
    expect(r.status).toBe("MAINTENANCE");
  });

  it("los demás estatus se envían sin cambios", async () => {
    iniciarSesion();
    servir("put", "/api/vehicles/veh-1/status", 200, apiVehiculo({ status: "DECOMMISSIONED" }));
    await cambiarEstatus("veh-1", { status: "DECOMMISSIONED" } as never);
    expect(llamadas[0].cuerpo).toEqual({ status: "DECOMMISSIONED" });
  });

  it("un 403 avisa que no hay permiso", async () => {
    iniciarSesion();
    servir("put", "/api/vehicles/veh-1/status", 403);
    await expect(cambiarEstatus("veh-1", { status: "SOLD" } as never)).rejects.toMatchObject({
      kind: "forbidden",
      title: "No tiene permiso para realizar esta acción.",
    });
  });
});

describe("transferirVehiculo", () => {
  it("envía la sucursal de destino", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles/veh-1/transfer", 200, apiVehiculo({ branchId: "suc-2", branchName: "Sucursal Norte" }));
    const r = await transferirVehiculo("veh-1", { toBranchId: "suc-2" } as never);
    expect(llamadas[0].cuerpo).toEqual({ destinationBranchId: "suc-2" });
    expect(r.branchName).toBe("Sucursal Norte");
  });

  it("un 400 en la sucursal se muestra en el campo toBranchId", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles/veh-1/transfer", 400, {
      title: "Datos inválidos",
      errors: { DestinationBranchId: ["Elija otra sucursal."] },
    });
    await expect(transferirVehiculo("veh-1", { toBranchId: "suc-1" } as never)).rejects.toMatchObject({
      fieldErrors: { toBranchId: "Elija otra sucursal." },
    });
  });
});

describe("bloquearVehiculo", () => {
  it("bloquea y devuelve la unidad con los datos del bloqueo", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles/veh-1/lock", 200, bloqueadoPor("usuario-1", "Ana Prueba"));
    const r = await bloquearVehiculo("veh-1");
    expect(r.lock?.userName).toBe("Ana Prueba");
    expect(r.lock?.expiresAt).toBe("2026-03-15T18:05:00Z");
  });

  it("si otra persona ya la bloqueó, muestra el conflicto de la API", async () => {
    iniciarSesion();
    servir("post", "/api/vehicles/veh-1/lock", 409, { title: "La unidad ya está bloqueada por otra persona." });
    await expect(bloquearVehiculo("veh-1")).rejects.toMatchObject({
      kind: "conflict",
      title: "La unidad ya está bloqueada por otra persona.",
    });
  });
});

describe("liberarVehiculo", () => {
  it("si la unidad no está bloqueada, avisa y no libera nada", async () => {
    iniciarSesion();
    servir("get", "/api/vehicles/veh-1", 200, apiVehiculo());
    await expect(liberarVehiculo("veh-1")).rejects.toMatchObject({
      kind: "conflict",
      title: "La unidad no está bloqueada.",
    });
    expect(llamadas.filter((l) => l.metodo === "post")).toHaveLength(0);
  });

  it("quien la bloqueó la libera con unlock", async () => {
    iniciarSesion([], "usuario-1");
    servir("get", "/api/vehicles/veh-1", 200, bloqueadoPor("usuario-1"));
    servir("post", "/api/vehicles/veh-1/unlock", 204);
    await liberarVehiculo("veh-1");
    expect(veces("post", "/api/vehicles/veh-1/unlock")).toHaveLength(1);
  });

  it("quien la bloqueó no necesita permiso de actualización", async () => {
    iniciarSesion(["VEHICLES:READ"], "usuario-1");
    servir("get", "/api/vehicles/veh-1", 200, bloqueadoPor("usuario-1"));
    servir("post", "/api/vehicles/veh-1/unlock", 204);
    await expect(liberarVehiculo("veh-1")).resolves.toBeTruthy();
  });

  it("con VEHICLES:UPDATE puede liberar el bloqueo de otra persona (force-unlock)", async () => {
    iniciarSesion(["VEHICLES:UPDATE"], "usuario-1");
    servir("get", "/api/vehicles/veh-1", 200, bloqueadoPor("usuario-9"));
    servir("post", "/api/vehicles/veh-1/force-unlock", 204);
    await liberarVehiculo("veh-1");
    expect(veces("post", "/api/vehicles/veh-1/force-unlock")).toHaveLength(1);
  });

  it("sin permiso no puede liberar el bloqueo de otra persona y se le dice quién la tiene", async () => {
    iniciarSesion(["VEHICLES:READ"], "usuario-1");
    servir("get", "/api/vehicles/veh-1", 200, bloqueadoPor("usuario-9", "Luis Prueba"));
    const error = await liberarVehiculo("veh-1").catch((e) => e);
    expect(error).toBeInstanceOf(ServiceError);
    expect(error.kind).toBe("conflict");
    expect(error.title).toContain("Luis Prueba");
    expect(llamadas.filter((l) => l.metodo === "post")).toHaveLength(0);
  });

  it("si no viene el nombre, dice 'otra persona'", async () => {
    iniciarSesion([], "usuario-1");
    servir("get", "/api/vehicles/veh-1", 200, bloqueadoPor("usuario-9", null));
    await expect(liberarVehiculo("veh-1")).rejects.toMatchObject({
      title: expect.stringContaining("otra persona"),
    });
  });
});

describe("existencias", () => {
  it("todavía no está disponible", async () => {
    await expect(obtenerExistencias()).rejects.toMatchObject({
      kind: "conflict",
      title: "El resumen de existencias todavía no está disponible.",
    });
  });
});

describe("sucursales", () => {
  it("listarSucursales las ordena por nombre y cuenta las unidades", async () => {
    iniciarSesion();
    servir("get", "/api/branches", 200, [
      apiSucursal({ id: "suc-2", name: "Sucursal Zona Norte", vehicleCount: 3 }),
      apiSucursal({ id: "suc-1", name: "Sucursal Álamo", vehicleCount: 5 }),
    ]);
    const r = await listarSucursales();
    expect(r.map((s) => s.name)).toEqual(["Sucursal Álamo", "Sucursal Zona Norte"]);
    expect(r[0].totalUnits).toBe(5);
  });

  it("obtenerSucursal devuelve una sucursal", async () => {
    iniciarSesion();
    servir("get", "/api/branches/suc-1", 200, apiSucursal());
    const r = await obtenerSucursal("suc-1");
    expect(r.name).toBe("Sucursal Centro");
    expect(r.address).toBe("Calle Falsa 123");
  });

  it("obtenerSucursal con un 404 muestra 'no encontrado'", async () => {
    iniciarSesion();
    servir("get", "/api/branches/suc-1", 404, { title: "Sucursal no encontrada." });
    await expect(obtenerSucursal("suc-1")).rejects.toMatchObject({ kind: "not_found", title: "Sucursal no encontrada." });
  });

  it("crearSucursal envía el nombre recortado y la dirección vacía como null", async () => {
    iniciarSesion();
    servir("post", "/api/branches", 201, apiSucursal());
    await crearSucursal({ name: "  Sucursal Centro ", address: "   " } as never);
    expect(llamadas[0].cuerpo).toEqual({ name: "Sucursal Centro", address: null, phone: null });
  });

  it("actualizarSucursal conserva el teléfono que ya tenía", async () => {
    iniciarSesion();
    servir("get", "/api/branches/suc-1", 200, apiSucursal({ phone: "8710000000" }));
    servir("put", "/api/branches/suc-1", 200, apiSucursal({ name: "Sucursal Nueva" }));
    const r = await actualizarSucursal("suc-1", { name: " Sucursal Nueva ", address: "Calle Nueva 1" } as never);
    expect(veces("put", "/api/branches/suc-1")[0].cuerpo).toEqual({
      name: "Sucursal Nueva",
      address: "Calle Nueva 1",
      phone: "8710000000",
    });
    expect(r.name).toBe("Sucursal Nueva");
  });

  it("desactivar y reactivar todavía no están disponibles", async () => {
    await expect(desactivarSucursal("suc-1")).rejects.toMatchObject({
      kind: "conflict",
      title: "Desactivar sucursales todavía no está disponible.",
    });
    await expect(reactivarSucursal("suc-1")).rejects.toMatchObject({
      kind: "conflict",
      title: "Reactivar sucursales todavía no está disponible.",
    });
  });
});

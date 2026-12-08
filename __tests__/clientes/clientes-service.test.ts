// Pruebas del servicio de Clientes (app/clientes/_lib/clientes-service.ts).
// Sin backend real: MSW responde con datos ficticios. Token ficticio sin "exp".
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import * as svc from "../../app/clientes/_lib/clientes-service";
import { ServiceError } from "../../app/clientes/_lib/types";
import { buildClientFullName, normalizeRfc } from "../../app/clientes/_lib/dictionaries";

// ---------- Sesión ficticia ----------
const b64 = (obj: object) => btoa(JSON.stringify(obj)).replace(/=+$/, "");
const TOKEN_FALSO = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: "u-prueba" })}.firma-falsa`;

const cualquiera = (valor: string) => valor as never;
const MENSAJE_NO_DISPONIBLE =
  "El historial de compras no está disponible hasta que el módulo de Ventas esté habilitado.";

// ---------- Registro de peticiones ----------
type Metodo = "get" | "post" | "put" | "patch" | "delete";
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

function responder(method: Metodo, ruta: string, cuerpo: unknown, status = 200) {
  server.use(
    http[method](`*${ruta}`, async ({ request }) => {
      await capturar(request);
      return HttpResponse.json(cuerpo as never, { status });
    }),
  );
}

function responderSinCuerpo(method: Metodo, ruta: string) {
  server.use(
    http[method](`*${ruta}`, async ({ request }) => {
      await capturar(request);
      return new HttpResponse(null, { status: 204 });
    }),
  );
}

// ---------- Datos ficticios ----------
const registroPersona = (extra: Record<string, unknown> = {}) => ({
  id: "c-1",
  rfc: "XAXX010101000",
  firstName: "Ana",
  lastName: "Prueba",
  email: "ana@prueba.test",
  phone: "5550000000",
  clientType: "INDIVIDUAL",
  creditStatus: "ACTIVE",
  address: "Calle Ficticia 123",
  isActive: true,
  createdAt: "2026-11-01T16:00:00Z",
  updatedAt: "2026-11-02T16:00:00Z",
  ...extra,
});

const clientePersonaEsperado = () => ({
  id: "c-1",
  rfc: normalizeRfc("XAXX010101000"),
  firstName: "Ana",
  lastName: "Prueba",
  fullName: buildClientFullName({ clientType: "INDIVIDUAL", firstName: "Ana", lastName: "Prueba" }),
  email: "ana@prueba.test",
  phone: "5550000000",
  clientType: "INDIVIDUAL",
  creditStatus: "ACTIVE",
  address: "Calle Ficticia 123",
  isActive: true,
  createdAt: "2026-11-01T16:00:00Z",
  updatedAt: "2026-11-02T16:00:00Z",
});

const paginaClientes = (items: unknown[], extra: Record<string, unknown> = {}) => ({
  items,
  page: 1,
  pageSize: 10,
  totalCount: items.length,
  totalPages: 1,
  ...extra,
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
describe("clientes-service: listarClientes", () => {
  it("sin filtros manda solo page=1 y pageSize=10", async () => {
    responder("get", "/api/clients", paginaClientes([]));

    await svc.listarClientes();

    expect(capturas).toHaveLength(1);
    expect(capturas[0].path).toBe("/api/clients");
    expect(capturas[0].query).toEqual({ page: "1", pageSize: "10" });
  });

  it("manda filtros con datos, recorta la búsqueda y omite 'ALL'", async () => {
    responder("get", "/api/clients", paginaClientes([]));

    await svc.listarClientes({
      search: "  Ana  ",
      clientType: cualquiera("ALL"),
      creditStatus: cualquiera("SUSPENDED"),
      isActive: false,
      page: 2,
      pageSize: 5,
    });

    expect(capturas[0].query).toEqual({
      search: "Ana",
      creditStatus: "SUSPENDED",
      isActive: "false",
      page: "2",
      pageSize: "5",
    });
  });

  it("manda el tipo de cliente cuando no es 'ALL' y omite una búsqueda solo con espacios", async () => {
    responder("get", "/api/clients", paginaClientes([]));

    await svc.listarClientes({ search: "   ", clientType: cualquiera("CORPORATE"), creditStatus: cualquiera("ALL") });

    expect(capturas[0].query).toEqual({ clientType: "CORPORATE", page: "1", pageSize: "10" });
  });

  it("convierte la respuesta y copia los datos de paginación", async () => {
    responder(
      "get",
      "/api/clients",
      paginaClientes([registroPersona()], { page: 2, pageSize: 10, totalCount: 25, totalPages: 3 }),
    );

    const resultado = await svc.listarClientes({ page: 2 });

    expect(resultado).toEqual({
      items: [clientePersonaEsperado()],
      total: 25,
      totalCount: 25,
      page: 2,
      pageSize: 10,
      totalPages: 3,
    });
  });

  it("si la respuesta no trae paginación usa los datos pedidos y el número de elementos", async () => {
    responder("get", "/api/clients", { items: [registroPersona(), registroPersona({ id: "c-2" })] });

    const resultado = await svc.listarClientes({ page: 4, pageSize: 7 });

    expect(resultado).toMatchObject({ total: 2, totalCount: 2, page: 4, pageSize: 7, totalPages: 1 });
  });

  it("si la respuesta no trae items regresa una lista vacía", async () => {
    responder("get", "/api/clients", {});

    const resultado = await svc.listarClientes();

    expect(resultado).toEqual({ items: [], total: 0, totalCount: 0, page: 1, pageSize: 10, totalPages: 1 });
  });
});

describe("clientes-service: conversión de cada cliente", () => {
  it("acepta campos en snake_case, recorta textos y normaliza el RFC", async () => {
    responder("get", "/api/clients/c-2", {
      id: "c-2",
      rfc: " xaxx010101000 ",
      first_name: "  Luis ",
      last_name: " Ficticio  ",
      email: " luis@prueba.test ",
      phone: " 5551111111 ",
      client_type: "INDIVIDUAL",
      credit_status: "ACTIVE",
      address: "  Av. Inventada 1 ",
      is_active: true,
      created_at: "2026-10-01T16:00:00Z",
      updated_at: "2026-10-02T16:00:00Z",
    });

    const cliente = await svc.obtenerCliente("c-2");

    expect(capturas[0]).toMatchObject({ method: "GET", path: "/api/clients/c-2" });
    expect(cliente).toEqual({
      id: "c-2",
      rfc: normalizeRfc(" xaxx010101000 "),
      firstName: "Luis",
      lastName: "Ficticio",
      fullName: buildClientFullName({ clientType: "INDIVIDUAL", firstName: "Luis", lastName: "Ficticio" }),
      email: "luis@prueba.test",
      phone: "5551111111",
      clientType: "INDIVIDUAL",
      creditStatus: "ACTIVE",
      address: "Av. Inventada 1",
      isActive: true,
      createdAt: "2026-10-01T16:00:00Z",
      updatedAt: "2026-10-02T16:00:00Z",
    });
  });

  it("una empresa (CORPORATE) no tiene apellido aunque el servidor lo mande", async () => {
    responder(
      "get",
      "/api/clients/c-3",
      registroPersona({ id: "c-3", clientType: "CORPORATE", firstName: "Autos Ficticios SA", lastName: "Sobrante" }),
    );

    const cliente = await svc.obtenerCliente("c-3");

    expect(cliente.lastName).toBe("");
    expect(cliente.fullName).toBe(
      buildClientFullName({ clientType: "CORPORATE", firstName: "Autos Ficticios SA", lastName: "" }),
    );
  });

  it("sin datos opcionales usa valores por defecto (persona, crédito ACTIVE, textos vacíos)", async () => {
    responder("get", "/api/clients/c-4", { id: "c-4" });

    const cliente = await svc.obtenerCliente("c-4");

    expect(cliente).toMatchObject({
      id: "c-4",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      clientType: "INDIVIDUAL",
      creditStatus: "ACTIVE",
      isActive: true,
      createdAt: "",
      updatedAt: "",
    });
  });

  it("sin isActive, un crédito SUSPENDED se considera inactivo", async () => {
    responder("get", "/api/clients/c-5", { id: "c-5", creditStatus: "SUSPENDED" });

    const cliente = await svc.obtenerCliente("c-5");

    expect(cliente.isActive).toBe(false);
  });
});

describe("clientes-service: crear, actualizar, crédito y baja", () => {
  it("crearCliente (persona) recorta textos, normaliza el RFC y usa valores por defecto", async () => {
    responder("post", "/api/clients", registroPersona(), 201);

    const resultado = await svc.crearCliente({
      clientType: "INDIVIDUAL",
      firstName: "  Ana ",
      lastName: " Prueba ",
      rfc: " xaxx010101000 ",
      email: " ana@prueba.test ",
      phone: " 5550000000 ",
      address: "   ",
    } as never);

    expect(capturas[0]).toMatchObject({ method: "POST", path: "/api/clients" });
    expect(capturas[0].body).toEqual({
      name: buildClientFullName({ clientType: "INDIVIDUAL", firstName: "Ana", lastName: "Prueba" }),
      rfc: normalizeRfc(" xaxx010101000 "),
      firstName: "Ana",
      lastName: "Prueba",
      email: "ana@prueba.test",
      phone: "5550000000",
      clientType: "INDIVIDUAL",
      creditStatus: "ACTIVE",
      address: null,
    });
    expect(resultado).toEqual(clientePersonaEsperado());
  });

  it("crearCliente (empresa) manda el apellido como null", async () => {
    responder("post", "/api/clients", registroPersona({ clientType: "CORPORATE", lastName: null }), 201);

    await svc.crearCliente({
      clientType: "CORPORATE",
      firstName: "Autos Ficticios SA",
      lastName: "No debe enviarse",
      rfc: "AFI010101AAA",
      email: "contacto@ficticio.test",
      phone: "5552222222",
      address: "Parque Industrial Ficticio",
    } as never);

    expect(capturas[0].body).toMatchObject({
      name: buildClientFullName({ clientType: "CORPORATE", firstName: "Autos Ficticios SA", lastName: "" }),
      lastName: null,
      clientType: "CORPORATE",
      address: "Parque Industrial Ficticio",
    });
  });

  it("crearCliente de persona sin apellido manda el apellido como null", async () => {
    responder("post", "/api/clients", registroPersona(), 201);

    await svc.crearCliente({
      clientType: "INDIVIDUAL",
      firstName: "Ana",
      rfc: "XAXX010101000",
      email: "ana@prueba.test",
      phone: "5550000000",
    } as never);

    expect(capturas[0].body).toMatchObject({ lastName: null, address: null, creditStatus: "ACTIVE" });
  });

  it("actualizarCliente hace PUT al cliente y respeta el estatus de crédito indicado", async () => {
    responder("put", "/api/clients/c-1", registroPersona({ creditStatus: "SUSPENDED", isActive: false }));

    const resultado = await svc.actualizarCliente("c-1", {
      clientType: "INDIVIDUAL",
      firstName: "Ana",
      lastName: "Prueba",
      rfc: "XAXX010101000",
      email: "ana@prueba.test",
      phone: "5550000000",
      creditStatus: "SUSPENDED",
    } as never);

    expect(capturas[0]).toMatchObject({ method: "PUT", path: "/api/clients/c-1" });
    expect(capturas[0].body).toMatchObject({ creditStatus: "SUSPENDED" });
    expect(resultado).toMatchObject({ id: "c-1", creditStatus: "SUSPENDED", isActive: false });
  });

  it("cambiarEstatusCredito hace PATCH con el nuevo estatus", async () => {
    responder("patch", "/api/clients/c-1/credit-status", registroPersona({ creditStatus: "SUSPENDED" }));

    const resultado = await svc.cambiarEstatusCredito("c-1", "SUSPENDED" as never);

    expect(capturas[0]).toMatchObject({
      method: "PATCH",
      path: "/api/clients/c-1/credit-status",
      body: { creditStatus: "SUSPENDED" },
    });
    expect(resultado.creditStatus).toBe("SUSPENDED");
  });

  it("actualizarEstatusCredito es la misma función que cambiarEstatusCredito", () => {
    expect(svc.actualizarEstatusCredito).toBe(svc.cambiarEstatusCredito);
  });

  it("darDeBajaCliente hace DELETE y no regresa nada", async () => {
    responderSinCuerpo("delete", "/api/clients/c-1");

    await expect(svc.darDeBajaCliente("c-1")).resolves.toBeUndefined();
    expect(capturas).toHaveLength(1);
    expect(capturas[0]).toMatchObject({ method: "DELETE", path: "/api/clients/c-1" });
  });
});

describe("clientes-service: buscarClientes", () => {
  it("con texto vacío o solo espacios regresa [] sin llamar a la API", async () => {
    responder("get", "/api/clients", paginaClientes([registroPersona()]));

    await expect(svc.buscarClientes("")).resolves.toEqual([]);
    await expect(svc.buscarClientes("    ")).resolves.toEqual([]);
    expect(capturas).toHaveLength(0);
  });

  it("con texto pide 15 resultados y regresa solo los datos de la opción", async () => {
    responder("get", "/api/clients", paginaClientes([registroPersona()]));

    const opciones = await svc.buscarClientes("  Ana ");
    const esperado = clientePersonaEsperado();

    expect(capturas[0].query).toEqual({ search: "Ana", page: "1", pageSize: "15" });
    expect(opciones).toEqual([
      {
        id: esperado.id,
        rfc: esperado.rfc,
        fullName: esperado.fullName,
        email: esperado.email,
        creditStatus: esperado.creditStatus,
        clientType: esperado.clientType,
      },
    ]);
  });
});

describe("clientes-service: historial de compras", () => {
  it("acepta una lista simple y usa folio, total, status y createdAt", async () => {
    responder("get", "/api/clients/c-1/sales", [
      { id: "s-1", folio: "V-0001", total: 220000, status: "COMPLETED", createdAt: "2026-12-01T16:00:00Z" },
    ]);

    const historial = await svc.obtenerComprasDelCliente("c-1");

    expect(capturas[0]).toMatchObject({ method: "GET", path: "/api/clients/c-1/sales" });
    expect(historial).toEqual({
      available: true,
      items: [{ id: "s-1", folio: "V-0001", total: 220000, status: "COMPLETED", createdAt: "2026-12-01T16:00:00Z" }],
    });
  });

  it("acepta respuesta paginada y nombres alternos (code, amount, created_at); status por defecto COMPLETADA", async () => {
    responder("get", "/api/clients/c-1/sales", {
      items: [{ id: "s-2", code: "V-0002", amount: "100000", created_at: "2026-12-02T16:00:00Z" }],
    });

    const historial = await svc.obtenerComprasDelCliente("c-1");

    expect(historial.items).toEqual([
      { id: "s-2", folio: "V-0002", total: 100000, status: "COMPLETADA", createdAt: "2026-12-02T16:00:00Z" },
    ]);
  });

  it("HALLAZGO: con la forma real de Ventas (saleNumber, totalAmount, saleDate) el folio queda igual al id y el total en 0", async () => {
    responder("get", "/api/clients/c-1/sales", {
      items: [
        {
          id: "s-3",
          saleNumber: "V-0003",
          saleDate: "2026-12-03T16:00:00Z",
          totalAmount: 220000,
          status: "COMPLETED",
        },
      ],
      page: 1,
      pageSize: 8,
      totalCount: 1,
      totalPages: 1,
    });

    const historial = await svc.obtenerComprasDelCliente("c-1");

    expect(historial.items).toEqual([
      { id: "s-3", folio: "s-3", total: 0, status: "COMPLETED", createdAt: "" },
    ]);
  });

  it("con 404 avisa que el historial no está disponible", async () => {
    responder("get", "/api/clients/c-1/sales", { title: "No encontrado" }, 404);

    await expect(svc.obtenerComprasDelCliente("c-1")).resolves.toEqual({
      available: false,
      message: MENSAJE_NO_DISPONIBLE,
      items: [],
    });
  });

  it("con 501 también avisa que el historial no está disponible", async () => {
    responder("get", "/api/clients/c-1/sales", { title: "No implementado" }, 501);

    await expect(svc.obtenerComprasDelCliente("c-1")).resolves.toMatchObject({
      available: false,
      message: MENSAJE_NO_DISPONIBLE,
    });
  });

  it("con otro error (500) lanza ServiceError", async () => {
    responder("get", "/api/clients/c-1/sales", { title: "Error interno" }, 500);

    const promesa = svc.obtenerComprasDelCliente("c-1");
    await expect(promesa).rejects.toBeInstanceOf(ServiceError);
    await expect(promesa).rejects.toMatchObject({ status: 500 });
  });
});

describe("clientes-service: errores", () => {
  it("404 lanza ServiceError con el estado y el mensaje del servidor", async () => {
    responder("get", "/api/clients/no-existe", { title: "El cliente no existe." }, 404);

    const promesa = svc.obtenerCliente("no-existe");
    await expect(promesa).rejects.toBeInstanceOf(ServiceError);
    await expect(promesa).rejects.toMatchObject({ status: 404, message: "El cliente no existe." });
  });

  it("sin title usa message, luego detail", async () => {
    responder("put", "/api/clients/c-1", { message: "Mensaje alterno", detail: "Detalle" }, 409);

    await expect(
      svc.actualizarCliente("c-1", registroPersona() as never),
    ).rejects.toMatchObject({ status: 409, message: "Mensaje alterno" });
  });

  it("sin ningún texto usa el mensaje genérico", async () => {
    responder("delete", "/api/clients/c-1", {}, 500);

    await expect(svc.darDeBajaCliente("c-1")).rejects.toMatchObject({
      status: 500,
      message: "No fue posible completar la operación.",
    });
  });

  it("HALLAZGO: un 400 de validación deja el título en inglés; los campos pasan a camelCase", async () => {
    responder(
      "post",
      "/api/clients",
      {
        title: "One or more validation errors occurred.",
        status: 400,
        errors: { Rfc: ["El RFC ya está registrado."], "Input.Email": ["Correo inválido."], Phone: [] },
      },
      400,
    );

    await expect(svc.crearCliente(registroPersona() as never)).rejects.toMatchObject({
      status: 400,
      message: "One or more validation errors occurred.",
      fieldErrors: { rfc: "El RFC ya está registrado.", email: "Correo inválido." },
    });
  });
});

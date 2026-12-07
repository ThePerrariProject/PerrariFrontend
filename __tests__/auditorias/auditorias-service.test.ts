import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatUtcToLocal,
  listarRegistros,
  obtenerRegistro,
  parseAuditJson,
  toServiceError,
  toUtcFilterDate,
} from "../../app/auditorias/_lib/auditorias-service";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => localStorage.setItem("accessToken", "ficticio.e30.firma"));
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

const registro = (action: string, extra: object = {}) => ({
  id: 1,
  tableName: "VEHICLES",
  recordId: 7,
  action,
  oldValues: null,
  newValues: null,
  userId: null,
  username: null,
  ipAddress: null,
  createdAt: "2026-03-10T18:00:00Z",
  ...extra,
});
const cuatro = JSON.stringify({ brand: "A", model: "B", year: 2025, color: "Rojo" });

describe("fechas y valores", () => {
  it("convierte el rango de un día de México a UTC", () => {
    expect(toUtcFilterDate("2026-03-10")).toBe("2026-03-10T06:00:00.000Z");
    expect(toUtcFilterDate("2026-03-10", true)).toBe("2026-03-11T05:59:59.999Z");
    expect(toUtcFilterDate("2026-03-10T12:00:00Z")).toBe("2026-03-10T12:00:00.000Z");
    expect(toUtcFilterDate("  ")).toBeUndefined();
    expect(toUtcFilterDate("no es fecha")).toBeUndefined();
  });

  it("muestra raya o el texto original si no hay fecha válida", () => {
    expect(formatUtcToLocal(null)).toBe("—");
    expect(formatUtcToLocal("no es fecha")).toBe("no es fecha");
  });

  it("distingue valores vacíos, texto y objetos", () => {
    expect(parseAuditJson("")).toEqual({ kind: "empty" });
    expect(parseAuditJson("texto")).toEqual({ kind: "raw", rawText: "texto" });
    expect(parseAuditJson("[1]")).toEqual({ kind: "raw", rawText: "[1]" });
  });

  it("oculta los campos sensibles", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(parseAuditJson('{"passwordHash":"valor-ficticio"}')).toEqual({
      kind: "object",
      data: { passwordHash: "[Oculto por seguridad]" },
    });
  });
});

describe("consultas", () => {
  it("manda los filtros y convierte los registros", async () => {
    let url = new URL("http://prueba");
    server.use(
      http.get("*/api/audit-logs", ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({
          items: [
            registro("INSERT", { newValues: cuatro }),
            registro("DELETE", { oldValues: cuatro }),
            registro("UPDATE", { newValues: cuatro, username: "usuario.prueba", userId: 3 }),
          ],
          totalCount: 45,
        });
      }),
    );
    const res = await listarRegistros({ tableName: " vehicles ", action: "update", recordId: "7", userId: "3", fromDate: "2026-03-10", toDate: "2026-03-10", pageSize: 500 });
    expect(url.searchParams.get("tableName")).toBe("VEHICLES");
    expect(url.searchParams.get("action")).toBe("UPDATE");
    expect(url.searchParams.get("pageSize")).toBe("20");
    expect(res.totalPages).toBe(3);
    expect(res.items[0].summary).toMatch(/^Alta \(.*\.\.\.\)$/);
    expect(res.items[0].username).toBe("Sistema");
    expect(res.items[1].summary).toMatch(/^Baja \(/);
    expect(res.items[2].summary).toMatch(/^Actualizó .*\(\+1 más\)$/);
    expect(res.items[2].username).toBe("usuario.prueba");
  });

  it("resume registros sin detalle", async () => {
    server.use(
      http.get("*/api/audit-logs", () =>
        HttpResponse.json({ data: [registro("INSERT"), registro("DELETE"), registro("UPDATE"), registro("UPDATE", { newValues: "{}" })] }),
      ),
    );
    const res = await listarRegistros();
    expect(res.items.map((i) => i.summary)).toEqual(["Alta de registro", "Baja de registro", "Edición de registro", "Sin cambios registrados"]);
    expect(res.total).toBe(4);
  });

  it("obtiene un registro", async () => {
    server.use(http.get("*/api/audit-logs/1", () => HttpResponse.json(registro("INSERT", { newValues: "{}" }))));
    expect((await obtenerRegistro(1)).summary).toBe("Registro creado");
  });

  it.each([
    [400, "validation"],
    [403, "forbidden"],
    [404, "not_found"],
    [500, "server"],
  ])("un %i se reporta como %s", async (status, code) => {
    server.use(http.get("*/api/audit-logs/1", () => HttpResponse.json({ message: "fallo simulado" }, { status })));
    await expect(obtenerRegistro(1)).rejects.toMatchObject({ code, status });
  });

  it("explica los errores sin respuesta", () => {
    expect(toServiceError(null).message).toBe("No se pudo conectar con el servidor de auditoría.");
    expect(toServiceError(new Error("sin permiso")).code).toBe("forbidden");
    expect(toServiceError({ status: 401 }).message).toMatch(/sesión expiró/);
  });
});

import { describe, it, expect, vi, beforeAll, beforeEach, afterEach, afterAll } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import api from "../../app/routes";

// Todas las peticiones se simulan con MSW; cualquiera no prevista hace fallar la prueba.
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

const AHORA = new Date("2026-03-15T18:00:00Z");
const enSegundos = (iso: string) => Math.floor(Date.parse(iso) / 1000);

// Fabrica un token ficticio con los datos indicados.
function tokenCon(payload: unknown): string {
  const base64url = btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `cabecera-falsa.${base64url}.firma-falsa`;
}
const tokenVigente = tokenCon({ sub: "usuario-1", exp: enSegundos("2026-03-15T19:00:00Z") });
const tokenVencido = tokenCon({ sub: "usuario-1", exp: enSegundos("2026-03-15T17:00:00Z") });

const reemplazar = vi.fn();
let ultimaPeticion: Request | null = null;
let totalPeticiones = 0;

// Servicio simulado que responde lo indicado y guarda la última petición.
function servir(metodo: "get" | "post", ruta: string, estado = 200, cuerpo: unknown = { ok: true }) {
  server.use(
    http[metodo](`*${ruta}`, ({ request }) => {
      ultimaPeticion = request.clone();
      totalPeticiones += 1;
      return HttpResponse.json(cuerpo as Record<string, unknown>, { status: estado });
    }),
  );
}

let llamadasMe = 0;

// Confirmación de identidad que hace el cliente antes de cerrar la sesión ante un 401.
function servirMe(estado: number | "red" = 200) {
  server.use(
    http.get("*/api/auth/me", () => {
      llamadasMe += 1;
      if (estado === "red") return HttpResponse.error();
      return HttpResponse.json({ id: "usuario-1" }, { status: estado });
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(AHORA);
  window.localStorage.clear();
  window.sessionStorage.clear();
  reemplazar.mockClear();
  ultimaPeticion = null;
  totalPeticiones = 0;
  llamadasMe = 0;
  servirMe();
  vi.stubGlobal("location", { pathname: "/ventas", replace: reemplazar });
});

afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("encabezado Authorization", () => {
  it("sin sesión no se envía Authorization", async () => {
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(ultimaPeticion?.headers.get("authorization")).toBeNull();
  });

  it("con un token vigente se envía como Bearer", async () => {
    window.localStorage.setItem("accessToken", tokenVigente);
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(ultimaPeticion?.headers.get("authorization")).toBe(`Bearer ${tokenVigente}`);
    expect(reemplazar).not.toHaveBeenCalled();
  });

  it("un token sin fecha de vencimiento se considera vigente", async () => {
    const sinExp = tokenCon({ sub: "usuario-1" });
    window.localStorage.setItem("accessToken", sinExp);
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(ultimaPeticion?.headers.get("authorization")).toBe(`Bearer ${sinExp}`);
  });

  it("un token vencido no se envía y cierra la sesión", async () => {
    window.localStorage.setItem("accessToken", tokenVencido);
    window.localStorage.setItem("refreshToken", "refresco-ficticio");
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(ultimaPeticion?.headers.get("authorization")).toBeNull();
    expect(window.localStorage.getItem("accessToken")).toBeNull();
    expect(window.localStorage.getItem("refreshToken")).toBeNull();
    expect(reemplazar).toHaveBeenCalledWith("/");
  });

  it("un token ilegible se trata como vencido", async () => {
    window.localStorage.setItem("accessToken", "texto-sin-puntos");
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(ultimaPeticion?.headers.get("authorization")).toBeNull();
    expect(window.localStorage.getItem("accessToken")).toBeNull();
  });

  it("al vencer la sesión también se borran los datos temporales de 2FA", async () => {
    window.localStorage.setItem("accessToken", tokenVencido);
    window.sessionStorage.setItem("twoFactorToken", "temporal-ficticio");
    window.sessionStorage.setItem("recoveryCodes", "codigos-ficticios");
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(window.sessionStorage.getItem("twoFactorToken")).toBeNull();
    expect(window.sessionStorage.getItem("recoveryCodes")).toBeNull();
  });
});

describe("respuesta 401", () => {
  const esperarConfirmacion = async () => {
    await vi.waitFor(() => expect(llamadasMe).toBe(1));
    await new Promise((resolver) => setTimeout(resolver, 30));
  };

  it("con el token vencido cierra la sesión y manda al inicio de sesión", async () => {
    window.localStorage.setItem("accessToken", tokenVencido);
    window.localStorage.setItem("refreshToken", "refresco-ficticio");
    servir("get", "/api/ping", 401, { title: "No autorizado" });
    await expect(api.get("/api/ping")).rejects.toMatchObject({ response: { status: 401 } });
    expect(window.localStorage.getItem("accessToken")).toBeNull();
    expect(window.localStorage.getItem("refreshToken")).toBeNull();
    expect(reemplazar).toHaveBeenCalledWith("/");
  });

  it("sin token cierra la sesión y manda al inicio de sesión", async () => {
    servir("get", "/api/ping", 401);
    await expect(api.get("/api/ping")).rejects.toMatchObject({ response: { status: 401 } });
    expect(reemplazar).toHaveBeenCalledWith("/");
  });

  it("con un token vigente confirma la identidad antes de cerrar la sesión: si la confirmación falla, la cierra", async () => {
    window.localStorage.setItem("accessToken", tokenVigente);
    window.localStorage.setItem("refreshToken", "refresco-ficticio");
    servirMe(401);
    servir("get", "/api/ping", 401, { title: "No autorizado" });
    await expect(api.get("/api/ping")).rejects.toMatchObject({ response: { status: 401 } });
    await vi.waitFor(() => expect(reemplazar).toHaveBeenCalledWith("/"));
    expect(llamadasMe).toBe(1);
    expect(window.localStorage.getItem("accessToken")).toBeNull();
    expect(window.localStorage.getItem("refreshToken")).toBeNull();
  });

  it("con un token vigente conserva la sesión si la identidad se confirma", async () => {
    window.localStorage.setItem("accessToken", tokenVigente);
    servirMe(200);
    servir("get", "/api/ping", 401);
    await expect(api.get("/api/ping")).rejects.toMatchObject({ response: { status: 401 } });
    await esperarConfirmacion();
    expect(window.localStorage.getItem("accessToken")).toBe(tokenVigente);
    expect(reemplazar).not.toHaveBeenCalled();
  });

  it("con un token vigente conserva la sesión si falla la red al confirmar la identidad", async () => {
    window.localStorage.setItem("accessToken", tokenVigente);
    servirMe("red");
    servir("get", "/api/ping", 401);
    await expect(api.get("/api/ping")).rejects.toMatchObject({ response: { status: 401 } });
    await esperarConfirmacion();
    expect(window.localStorage.getItem("accessToken")).toBe(tokenVigente);
    expect(reemplazar).not.toHaveBeenCalled();
  });

  it("no intenta renovar el token: hace una sola petición", async () => {
    window.localStorage.setItem("accessToken", tokenVigente);
    servir("get", "/api/ping", 401);
    await expect(api.get("/api/ping")).rejects.toBeTruthy();
    expect(totalPeticiones).toBe(1);
  });

  it("no redirige si ya está en la pantalla de inicio", async () => {
    vi.stubGlobal("location", { pathname: "/", replace: reemplazar });
    window.localStorage.setItem("accessToken", tokenVigente);
    servir("get", "/api/ping", 401);
    await expect(api.get("/api/ping")).rejects.toBeTruthy();
    expect(reemplazar).not.toHaveBeenCalled();
  });

  it.each(["/api/auth/login", "/api/auth/2fa/verify", "/api/auth/recovery", "/api/auth/forgot-password", "/api/auth/reset-password"])(
    "un 401 en %s no cierra la sesión (es un intento de acceso fallido)",
    async (ruta) => {
      window.localStorage.setItem("accessToken", tokenVigente);
      servir("post", ruta, 401, { title: "Credenciales inválidas" });
      await expect(api.post(ruta, { email: "a@ejemplo.com" })).rejects.toMatchObject({
        response: { status: 401, data: { title: "Credenciales inválidas" } },
      });
      expect(window.localStorage.getItem("accessToken")).toBe(tokenVigente);
      expect(reemplazar).not.toHaveBeenCalled();
    },
  );
});

describe("errores de la API", () => {
  it("un 400 rechaza con el estado y los datos que mandó la API", async () => {
    servir("post", "/api/ping", 400, { title: "Datos inválidos", errors: { Vin: ["Mal."] } });
    await expect(api.post("/api/ping", {})).rejects.toMatchObject({
      isAxiosError: true,
      response: { status: 400, data: { title: "Datos inválidos", errors: { Vin: ["Mal."] } } },
    });
  });

  it.each([403, 404, 409, 422, 500])("un %i rechaza con ese estado", async (estado) => {
    servir("get", "/api/ping", estado, { title: "Detalle" });
    await expect(api.get("/api/ping")).rejects.toMatchObject({ isAxiosError: true, response: { status: estado } });
  });

  it("un 403 no cierra la sesión", async () => {
    window.localStorage.setItem("accessToken", tokenVigente);
    servir("get", "/api/ping", 403);
    await expect(api.get("/api/ping")).rejects.toBeTruthy();
    expect(window.localStorage.getItem("accessToken")).toBe(tokenVigente);
    expect(reemplazar).not.toHaveBeenCalled();
  });

  it("si la respuesta de error no es JSON, entrega el texto", async () => {
    server.use(http.get("*/api/ping", () => new HttpResponse("Servicio no disponible", { status: 500 })));
    await expect(api.get("/api/ping")).rejects.toMatchObject({
      response: { status: 500, data: "Servicio no disponible" },
    });
  });
});

describe("peticiones correctas", () => {
  it("devuelve los datos y el estado", async () => {
    servir("get", "/api/ping", 200, { nombre: "Dato ficticio" });
    const respuesta = await api.get<{ nombre: string }>("/api/ping");
    expect(respuesta.status).toBe(200);
    expect(respuesta.data).toEqual({ nombre: "Dato ficticio" });
  });

  it("una respuesta sin contenido devuelve un objeto vacío", async () => {
    server.use(http.get("*/api/ping", () => new HttpResponse(null, { status: 204 })));
    const respuesta = await api.get("/api/ping");
    expect(respuesta.status).toBe(204);
    expect(respuesta.data).toEqual({});
  });

  it("agrega los parámetros a la dirección y omite los vacíos", async () => {
    servir("get", "/api/ping");
    await api.get("/api/ping", {
      params: { search: "ana perez", page: 2, activo: false, vacio: "", nulo: null, indefinido: undefined } as never,
    });
    const url = new URL(ultimaPeticion!.url);
    expect(url.searchParams.get("search")).toBe("ana perez");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("activo")).toBe("false");
    expect(url.searchParams.has("vacio")).toBe(false);
    expect(url.searchParams.has("nulo")).toBe(false);
    expect(url.searchParams.has("indefinido")).toBe(false);
  });

  it("sin parámetros no agrega signo de interrogación", async () => {
    servir("get", "/api/ping");
    await api.get("/api/ping");
    expect(ultimaPeticion!.url.endsWith("/api/ping")).toBe(true);
  });

  it("envía el cuerpo como JSON", async () => {
    servir("post", "/api/ping");
    await api.post("/api/ping", { nombre: "Dato ficticio", cantidad: 3 });
    expect(ultimaPeticion?.headers.get("content-type")).toContain("application/json");
    expect(await ultimaPeticion?.json()).toEqual({ nombre: "Dato ficticio", cantidad: 3 });
  });
});

describe("seguridad en consola", () => {
  it("no imprime el token, ni en una petición correcta ni en un 401", async () => {
    const espias = [
      vi.spyOn(console, "log").mockImplementation(() => {}),
      vi.spyOn(console, "info").mockImplementation(() => {}),
      vi.spyOn(console, "warn").mockImplementation(() => {}),
      vi.spyOn(console, "error").mockImplementation(() => {}),
      vi.spyOn(console, "debug").mockImplementation(() => {}),
    ];
    window.localStorage.setItem("accessToken", tokenVigente);

    servir("get", "/api/ping");
    await api.get("/api/ping");
    servir("get", "/api/otro", 401);
    await expect(api.get("/api/otro")).rejects.toBeTruthy();

    for (const espia of espias) {
      expect(JSON.stringify(espia.mock.calls)).not.toContain(tokenVigente);
    }
  });
});

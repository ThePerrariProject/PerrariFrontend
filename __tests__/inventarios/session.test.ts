import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  NO_SESSION,
  profileFromToken,
  getSession,
  getServerSession,
  hasPermission,
  subscribeSession,
  notifySessionChanged,
} from "../../app/inventarios/_lib/session";

const CLAIM_ID = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const CLAIM_NAME = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";

// Fabrica un token ficticio: encabezado.datos.firma, con los datos en base64url.
function makeToken(payload: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const base64 = btoa(String.fromCharCode(...bytes));
  const base64url = base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `cabecera-falsa.${base64url}.firma-falsa`;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  window.localStorage.clear();
});

describe("profileFromToken", () => {
  it("sin token no hay sesión", () => {
    expect(profileFromToken(null)).toEqual(NO_SESSION);
    expect(profileFromToken("")).toEqual(NO_SESSION);
  });

  it("un token ilegible no inicia sesión", () => {
    expect(profileFromToken("texto-sin-puntos")).toEqual(NO_SESSION);
    expect(profileFromToken("a.!!!.c")).toEqual(NO_SESSION);
    expect(profileFromToken(makeToken("solo un texto"))).toEqual(NO_SESSION);
  });

  it("lee id, nombre y un solo permiso (llega como texto)", () => {
    const token = makeToken({
      [CLAIM_ID]: "usuario-1",
      [CLAIM_NAME]: "Ana Prueba",
      permission: "VEHICLES:READ",
    });
    expect(profileFromToken(token)).toEqual({
      id: "usuario-1",
      userId: "usuario-1",
      userName: "Ana Prueba",
      permissions: ["VEHICLES:READ"],
    });
  });

  it("lee varios permisos (llegan como arreglo) e ignora los que no son texto", () => {
    const token = makeToken({
      [CLAIM_ID]: "usuario-2",
      permission: ["VEHICLES:READ", 5, null, "SALES:CREATE"],
    });
    expect(profileFromToken(token).permissions).toEqual(["VEHICLES:READ", "SALES:CREATE"]);
  });

  it("sin permisos devuelve una lista vacía", () => {
    expect(profileFromToken(makeToken({ [CLAIM_ID]: "usuario-3" })).permissions).toEqual([]);
  });

  it("usa 'sub' como id cuando no viene el identificador principal", () => {
    const perfil = profileFromToken(makeToken({ sub: "usuario-4" }));
    expect(perfil.id).toBe("usuario-4");
    expect(perfil.userId).toBe("usuario-4");
  });

  it("usa 'unique_name' o 'name' cuando falta el nombre principal", () => {
    expect(profileFromToken(makeToken({ unique_name: "Luis Prueba" })).userName).toBe("Luis Prueba");
    expect(profileFromToken(makeToken({ name: "Marta Prueba" })).userName).toBe("Marta Prueba");
  });

  it("respeta acentos en el nombre", () => {
    expect(profileFromToken(makeToken({ [CLAIM_NAME]: "José Ñandú" })).userName).toBe("José Ñandú");
  });

  it("sin id en el token, el id es 'anon' pero conserva los permisos", () => {
    const perfil = profileFromToken(makeToken({ permission: "SALES:CREATE" }));
    expect(perfil.id).toBe("anon");
    expect(perfil.userId).toBe("");
    expect(perfil.permissions).toEqual(["SALES:CREATE"]);
  });
});

describe("getSession y hasPermission", () => {
  it("sin token guardado no hay sesión", () => {
    expect(getSession()).toEqual(NO_SESSION);
    expect(hasPermission("VEHICLES:READ")).toBe(false);
  });

  it("lee el token guardado en localStorage", () => {
    window.localStorage.setItem(
      "accessToken",
      makeToken({ [CLAIM_ID]: "usuario-5", permission: ["VEHICLES:READ", "VEHICLES:UPDATE"] }),
    );
    expect(getSession().userId).toBe("usuario-5");
    expect(hasPermission("VEHICLES:READ")).toBe(true);
    expect(hasPermission("VEHICLES:UPDATE")).toBe(true);
    expect(hasPermission("VEHICLES:CREATE")).toBe(false);
  });

  it("devuelve el mismo objeto mientras el token no cambie", () => {
    window.localStorage.setItem("accessToken", makeToken({ [CLAIM_ID]: "usuario-6" }));
    expect(getSession()).toBe(getSession());
  });

  it("se actualiza cuando cambia el token y vuelve a 'sin sesión' al quitarlo", () => {
    window.localStorage.setItem("accessToken", makeToken({ [CLAIM_ID]: "usuario-7" }));
    expect(getSession().userId).toBe("usuario-7");

    window.localStorage.setItem("accessToken", makeToken({ [CLAIM_ID]: "usuario-8" }));
    expect(getSession().userId).toBe("usuario-8");

    window.localStorage.removeItem("accessToken");
    expect(getSession()).toEqual(NO_SESSION);
  });

  it("en el servidor siempre devuelve 'sin sesión'", () => {
    expect(getServerSession()).toEqual(NO_SESSION);
  });
});

describe("subscribeSession y notifySessionChanged", () => {
  it("avisa a quien se suscribió cuando el token cambia en la misma pestaña", () => {
    const aviso = vi.fn();
    const cancelar = subscribeSession(aviso);
    notifySessionChanged();
    expect(aviso).toHaveBeenCalledTimes(1);
    cancelar();
  });

  it("deja de avisar después de cancelar la suscripción", () => {
    const aviso = vi.fn();
    const cancelar = subscribeSession(aviso);
    cancelar();
    notifySessionChanged();
    window.dispatchEvent(new StorageEvent("storage", { key: "accessToken" }));
    expect(aviso).not.toHaveBeenCalled();
  });

  it("avisa cuando otra pestaña cambia el token o limpia el almacenamiento", () => {
    const aviso = vi.fn();
    const cancelar = subscribeSession(aviso);
    window.dispatchEvent(new StorageEvent("storage", { key: "accessToken" }));
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(aviso).toHaveBeenCalledTimes(2);
    cancelar();
  });

  it("no avisa por cambios en otras claves", () => {
    const aviso = vi.fn();
    const cancelar = subscribeSession(aviso);
    window.dispatchEvent(new StorageEvent("storage", { key: "otra-clave" }));
    expect(aviso).not.toHaveBeenCalled();
    cancelar();
  });
});
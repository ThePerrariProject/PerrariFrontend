import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  NO_SESSION,
  profileFromToken,
  getProfile,
  hasPermission,
  subscribeProfile,
  notifySalesSessionChanged,
  useSalesPermissions,
} from "../../app/ventas/_lib/session";
import type { SalesPermission } from "../../app/ventas/_lib/types";

const CLAIM_ID = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const CLAIM_NAME = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";
const CLAIM_ROLE = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

// Los permisos son texto; se convierten al tipo solo para que TypeScript no se queje.
const P = (texto: string) => texto as SalesPermission;

// Fabrica un token ficticio: encabezado.datos.firma, con los datos en base64url.
function makeToken(payload: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const base64url = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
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
    const token = makeToken({ [CLAIM_ID]: "asesor-1", [CLAIM_NAME]: "Ana Prueba", permission: "SALES:CREATE" });
    expect(profileFromToken(token)).toEqual({
      id: "asesor-1",
      userId: "asesor-1",
      userName: "Ana Prueba",
      isAdmin: false,
      permissions: ["SALES:CREATE"],
    });
  });

  it("lee varios permisos (llegan como arreglo) e ignora los que no son texto", () => {
    const token = makeToken({ sub: "asesor-2", permission: ["A:READ", 5, null, "B:CREATE"] });
    expect(profileFromToken(token).permissions).toEqual(["A:READ", "B:CREATE"]);
  });

  it("sin permisos devuelve una lista vacía", () => {
    expect(profileFromToken(makeToken({ sub: "asesor-3" })).permissions).toEqual([]);
  });

  it("usa 'sub' como id cuando no viene el identificador principal", () => {
    const perfil = profileFromToken(makeToken({ sub: "asesor-4" }));
    expect(perfil.id).toBe("asesor-4");
    expect(perfil.userId).toBe("asesor-4");
  });

  it("usa 'unique_name' o 'name' cuando falta el nombre principal", () => {
    expect(profileFromToken(makeToken({ unique_name: "Luis Prueba" })).userName).toBe("Luis Prueba");
    expect(profileFromToken(makeToken({ name: "Marta Prueba" })).userName).toBe("Marta Prueba");
  });

  it("sin id en el token, el id es 'anon' pero conserva los permisos", () => {
    const perfil = profileFromToken(makeToken({ permission: "SALES:CREATE" }));
    expect(perfil.id).toBe("anon");
    expect(perfil.userId).toBe("");
    expect(perfil.permissions).toEqual(["SALES:CREATE"]);
  });
});

describe("profileFromToken: administrador", () => {
  it("reconoce el rol ADMIN en el claim de Microsoft (texto)", () => {
    expect(profileFromToken(makeToken({ sub: "u", [CLAIM_ROLE]: "ADMIN" })).isAdmin).toBe(true);
  });

  it("reconoce el rol ADMIN entre varios roles (arreglo)", () => {
    expect(profileFromToken(makeToken({ sub: "u", [CLAIM_ROLE]: ["ASESOR", "ADMIN"] })).isAdmin).toBe(true);
  });

  it("reconoce el rol en el claim 'role'", () => {
    expect(profileFromToken(makeToken({ sub: "u", role: "ADMIN" })).isAdmin).toBe(true);
  });

  it("no distingue mayúsculas de minúsculas", () => {
    expect(profileFromToken(makeToken({ sub: "u", role: "admin" })).isAdmin).toBe(true);
    expect(profileFromToken(makeToken({ sub: "u", role: "Admin" })).isAdmin).toBe(true);
  });

  it("un asesor no es administrador", () => {
    expect(profileFromToken(makeToken({ sub: "u", [CLAIM_ROLE]: "ASESOR" })).isAdmin).toBe(false);
  });

  it("sin roles no es administrador", () => {
    expect(profileFromToken(makeToken({ sub: "u" })).isAdmin).toBe(false);
  });

  it("un permiso llamado ADMIN no convierte a nadie en administrador", () => {
    expect(profileFromToken(makeToken({ sub: "u", permission: "ADMIN" })).isAdmin).toBe(false);
  });
});

describe("getProfile y hasPermission", () => {
  it("sin token guardado no hay sesión", () => {
    expect(getProfile()).toEqual(NO_SESSION);
    expect(hasPermission(P("SALES:CREATE"))).toBe(false);
  });

  it("lee el token guardado en localStorage", () => {
    window.localStorage.setItem("accessToken", makeToken({ sub: "asesor-5", permission: ["SALES:CREATE", "SALES:READ"] }));
    expect(getProfile().userId).toBe("asesor-5");
    expect(hasPermission(P("SALES:CREATE"))).toBe(true);
    expect(hasPermission(P("SALES:READ"))).toBe(true);
    expect(hasPermission(P("SALES:CANCEL"))).toBe(false);
  });

  it("devuelve el mismo objeto mientras el token no cambie", () => {
    window.localStorage.setItem("accessToken", makeToken({ sub: "asesor-6" }));
    expect(getProfile()).toBe(getProfile());
  });

  it("se actualiza cuando cambia el token y vuelve a 'sin sesión' al quitarlo", () => {
    window.localStorage.setItem("accessToken", makeToken({ sub: "asesor-7" }));
    expect(getProfile().userId).toBe("asesor-7");

    window.localStorage.setItem("accessToken", makeToken({ sub: "asesor-8" }));
    expect(getProfile().userId).toBe("asesor-8");

    window.localStorage.removeItem("accessToken");
    expect(getProfile()).toEqual(NO_SESSION);
  });
});

describe("subscribeProfile y notifySalesSessionChanged", () => {
  it("avisa a quien se suscribió cuando el token cambia en la misma pestaña", () => {
    const aviso = vi.fn();
    const cancelar = subscribeProfile(aviso);
    notifySalesSessionChanged();
    expect(aviso).toHaveBeenCalledTimes(1);
    cancelar();
  });

  it("deja de avisar después de cancelar la suscripción", () => {
    const aviso = vi.fn();
    const cancelar = subscribeProfile(aviso);
    cancelar();
    notifySalesSessionChanged();
    window.dispatchEvent(new StorageEvent("storage", { key: "accessToken" }));
    expect(aviso).not.toHaveBeenCalled();
  });

  it("avisa cuando otra pestaña cambia el token o limpia el almacenamiento", () => {
    const aviso = vi.fn();
    const cancelar = subscribeProfile(aviso);
    window.dispatchEvent(new StorageEvent("storage", { key: "accessToken" }));
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(aviso).toHaveBeenCalledTimes(2);
    cancelar();
  });

  it("no avisa por cambios en otras claves", () => {
    const aviso = vi.fn();
    const cancelar = subscribeProfile(aviso);
    window.dispatchEvent(new StorageEvent("storage", { key: "otra-clave" }));
    expect(aviso).not.toHaveBeenCalled();
    cancelar();
  });
});

describe("useSalesPermissions", () => {
  it("sin sesión no concede ningún permiso", () => {
    const { result } = renderHook(() => useSalesPermissions());
    expect(result.current.can(P("SALES:CREATE"))).toBe(false);
    expect(result.current.profile.isAdmin).toBe(false);
  });

  it("concede solo los permisos que trae el token y expone si es administrador", () => {
    window.localStorage.setItem(
      "accessToken",
      makeToken({ sub: "admin-1", permission: ["SALES:CREATE"], [CLAIM_ROLE]: "ADMIN" }),
    );
    const { result } = renderHook(() => useSalesPermissions());
    expect(result.current.can(P("SALES:CREATE"))).toBe(true);
    expect(result.current.can(P("SALES:CANCEL"))).toBe(false);
    expect(result.current.profile.isAdmin).toBe(true);
  });

  it("se actualiza cuando la sesión cambia en la misma pestaña", () => {
    const { result } = renderHook(() => useSalesPermissions());
    expect(result.current.can(P("SALES:CREATE"))).toBe(false);

    act(() => {
      window.localStorage.setItem("accessToken", makeToken({ sub: "a", permission: ["SALES:CREATE"] }));
      notifySalesSessionChanged();
    });
    expect(result.current.can(P("SALES:CREATE"))).toBe(true);

    act(() => {
      window.localStorage.removeItem("accessToken");
      notifySalesSessionChanged();
    });
    expect(result.current.can(P("SALES:CREATE"))).toBe(false);
  });
});

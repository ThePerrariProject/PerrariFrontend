import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePermissions } from "../../app/inventarios/_lib/permissions";
import { notifySessionChanged } from "../../app/inventarios/_lib/session";

// Token ficticio con los permisos indicados.
function tokenCon(...permisos: string[]): string {
  const datos = { permission: permisos, sub: "usuario-prueba" };
  const bytes = new TextEncoder().encode(JSON.stringify(datos));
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

describe("usePermissions", () => {
  it("sin sesión no concede ningún permiso", () => {
    const { result } = renderHook(() => usePermissions());
    expect(result.current.can("VEHICLES:READ")).toBe(false);
    expect(result.current.can("SALES:CREATE")).toBe(false);
  });

  it("concede solo los permisos que trae el token", () => {
    window.localStorage.setItem("accessToken", tokenCon("VEHICLES:READ", "VEHICLES:UPDATE"));
    const { result } = renderHook(() => usePermissions());
    expect(result.current.can("VEHICLES:READ")).toBe(true);
    expect(result.current.can("VEHICLES:UPDATE")).toBe(true);
    expect(result.current.can("VEHICLES:CREATE")).toBe(false);
    expect(result.current.can("SALES:CREATE")).toBe(false);
  });

  it("expone el perfil de la persona en sesión", () => {
    window.localStorage.setItem("accessToken", tokenCon("VEHICLES:READ"));
    const { result } = renderHook(() => usePermissions());
    expect(result.current.profile.userId).toBe("usuario-prueba");
  });

  it("se actualiza cuando la sesión cambia en la misma pestaña", () => {
    const { result } = renderHook(() => usePermissions());
    expect(result.current.can("VEHICLES:CREATE")).toBe(false);

    act(() => {
      window.localStorage.setItem("accessToken", tokenCon("VEHICLES:CREATE"));
      notifySessionChanged();
    });
    expect(result.current.can("VEHICLES:CREATE")).toBe(true);

    act(() => {
      window.localStorage.removeItem("accessToken");
      notifySessionChanged();
    });
    expect(result.current.can("VEHICLES:CREATE")).toBe(false);
  });
});
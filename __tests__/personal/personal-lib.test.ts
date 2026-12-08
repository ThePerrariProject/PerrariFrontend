import { describe, expect, it } from "vitest";
import { ACTION_LABELS, ACTION_ORDER, MODULE_LABELS, MODULE_ORDER, roleLabel } from "../../app/personal/_lib/dictionaries";
import { setFlash, takeFlash } from "../../app/personal/_lib/flash";
import { evaluatePassword, passwordIsValid } from "../../app/personal/_lib/password-rules";

const ctx = { email: "persona@example.com", username: "UsuarioPrueba-2026" };
const fallas = (p: string) => evaluatePassword(p, ctx).filter((r) => !r.ok).map((r) => r.id);

describe("reglas de contraseña", () => {
  it("acepta una contraseña ficticia que cumple todo", () => {
    expect(fallas("Clave-Ficticia-2026")).toEqual([]);
    expect(passwordIsValid("Clave-Ficticia-2026", ctx)).toBe(true);
  });

  it.each([
    ["Corta-1a", "length"],
    ["clave-ficticia-2026", "upper"],
    ["CLAVE-FICTICIA-2026", "lower"],
    ["Clave-Ficticia-Sola", "number"],
    ["ClaveFicticia2026", "symbol"],
    ["usuarioprueba-2026", "identity"],
  ])("detecta lo que falta en %s", (password, regla) => {
    expect(fallas(password)).toContain(regla);
    expect(passwordIsValid(password, ctx)).toBe(false);
  });
});

describe("diccionarios de personal", () => {
  it("traduce el rol y deja igual uno desconocido", () => {
    expect(roleLabel("ADMIN")).toBe("Administrador");
    expect(roleLabel("OTRO_ROL")).toBe("OTRO_ROL");
  });

  it("tiene nombre para cada módulo y acción", () => {
    expect(MODULE_ORDER.every((m) => MODULE_LABELS[m])).toBe(true);
    expect(ACTION_ORDER.every((a) => ACTION_LABELS[a])).toBe(true);
  });
});

describe("mensaje de una sola vez", () => {
  it("se entrega una vez y después se borra", () => {
    setFlash("Usuario creado");
    expect(takeFlash()).toBe("Usuario creado");
    expect(takeFlash()).toBeNull();
  });
});

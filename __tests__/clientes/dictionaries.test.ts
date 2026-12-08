import { describe, expect, it } from "vitest";
import { buildClientFullName, formatLocalDateTime, normalizeRfc, validateClienteForm } from "../../app/clientes/_lib/dictionaries";

const valido = {
  rfc: "XAXX010101000",
  firstName: "Cliente",
  lastName: "Prueba",
  email: "cliente@example.com",
  phone: "0000000000",
  clientType: "INDIVIDUAL" as const,
};

describe("utilidades de clientes", () => {
  it("normaliza el RFC", () => {
    expect(normalizeRfc(" xaxx 010101 000 ")).toBe("XAXX010101000");
  });

  it("arma el nombre según el tipo de cliente", () => {
    expect(buildClientFullName(valido)).toBe("Cliente Prueba");
    expect(buildClientFullName({ clientType: "CORPORATE", firstName: " Empresa ", lastName: "No va" })).toBe("Empresa");
  });

  it("muestra la fecha en hora de México", () => {
    const sinZona = formatLocalDateTime("2026-03-11T02:00:00");
    expect(sinZona).toBe(formatLocalDateTime("2026-03-11T02:00:00Z"));
    expect(sinZona).toMatch(/10 mar/);
  });

  it.each([undefined, null, "", "no es fecha"])("muestra una raya con %s", (fecha) => {
    expect(formatLocalDateTime(fecha)).toBe("—");
  });
});

describe("validación del formulario de cliente", () => {
  it("no marca errores con datos válidos", () => {
    expect(validateClienteForm(valido)).toEqual({});
    expect(validateClienteForm({ ...valido, clientType: "CORPORATE", rfc: "XAX010101000" })).toEqual({});
  });

  it("pide los campos obligatorios", () => {
    const errores = validateClienteForm({ ...valido, rfc: "", firstName: "", email: "", phone: "" });
    expect(Object.keys(errores).sort()).toEqual(["email", "firstName", "phone", "rfc"]);
  });

  it("rechaza formatos y longitudes incorrectas", () => {
    const errores = validateClienteForm({
      ...valido,
      rfc: "ABC",
      firstName: "a".repeat(101),
      lastName: "a".repeat(101),
      email: "correo-sin-arroba",
      phone: "123",
      address: "a".repeat(301),
    });
    expect(Object.keys(errores).sort()).toEqual(["address", "email", "firstName", "lastName", "phone", "rfc"]);
  });

  it("usa los mensajes de persona moral", () => {
    const errores = validateClienteForm({ ...valido, clientType: "CORPORATE", firstName: "" });
    expect(errores.rfc).toMatch(/12 caracteres/);
    expect(errores.firstName).toBe("La denominación social es obligatoria.");
  });
});

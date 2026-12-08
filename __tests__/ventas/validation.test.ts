import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ANNUAL_RATE, calcularMensualidad, validateCotizacion } from "../../app/ventas/_lib/validation";
import type { CreateCotizacionInput } from "../../app/ventas/_lib/types";

// Fijamos la fecha para que "hoy" no cambie con el tiempo.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

// Datos ficticios. Se arma una cotización válida y cada prueba cambia solo lo necesario.
const cotizacion = (cambios: Record<string, unknown> = {}) =>
  ({
    clientId: "cliente-1",
    vehicleId: "vehiculo-1",
    termMonths: 12,
    downPayment: 20000,
    ...cambios,
  }) as unknown as CreateCotizacionInput;

describe("calcularMensualidad", () => {
  it("la tasa anual es del 12 %", () => {
    expect(ANNUAL_RATE).toBe(0.12);
  });

  it("100,000 a 12 meses da 8,884.88", () => {
    expect(calcularMensualidad(100000, 0, 12)).toBe(8884.88);
  });

  it("220,000 a 24 meses da 10,356.16", () => {
    expect(calcularMensualidad(220000, 0, 24)).toBe(10356.16);
  });

  it("el enganche se resta antes de financiar", () => {
    expect(calcularMensualidad(120000, 20000, 12)).toBe(8884.88);
  });

  it("de contado (plazo 0) no hay mensualidad", () => {
    expect(calcularMensualidad(100000, 0, 0)).toBeNull();
  });

  it("si el enganche cubre todo, la mensualidad es 0", () => {
    expect(calcularMensualidad(100000, 100000, 12)).toBe(0);
    expect(calcularMensualidad(100000, 150000, 12)).toBe(0);
  });

  it("un plazo menor que 1 mes da 0", () => {
    expect(calcularMensualidad(100000, 0, 0.5)).toBe(0);
  });

  it("el resultado tiene como máximo dos decimales", () => {
    const resultado = calcularMensualidad(333333, 0, 18) as number;
    expect(Math.round(resultado * 100) / 100).toBe(resultado);
  });
});

describe("validateCotizacion", () => {
  it("una cotización correcta no tiene errores", () => {
    expect(validateCotizacion(cotizacion(), 220000)).toEqual({});
  });

  it("pide cliente y vehículo", () => {
    const errores = validateCotizacion(cotizacion({ clientId: "", vehicleId: "" }), 220000);
    expect(errores.clientId).toBe("Seleccione un cliente.");
    expect(errores.vehicleId).toBe("Seleccione un vehículo.");
  });

  it("con plazo, el enganche no puede ser negativo", () => {
    const errores = validateCotizacion(cotizacion({ downPayment: -1 }), 220000);
    expect(errores.downPayment).toBe("El enganche no puede ser negativo.");
  });

  it("con plazo, un enganche que no es número se rechaza", () => {
    const errores = validateCotizacion(cotizacion({ downPayment: Number.NaN }), 220000);
    expect(errores.downPayment).toBe("El enganche no puede ser negativo.");
  });

  it("con plazo, el enganche debe ser menor al total", () => {
    const mensaje = "El enganche debe ser menor al total cuando hay plazo.";
    expect(validateCotizacion(cotizacion({ downPayment: 220000 }), 220000).downPayment).toBe(mensaje);
    expect(validateCotizacion(cotizacion({ downPayment: 300000 }), 220000).downPayment).toBe(mensaje);
    expect(validateCotizacion(cotizacion({ downPayment: 219999 }), 220000).downPayment).toBeUndefined();
  });

  it("sin enganche escrito se toma como cero", () => {
    expect(validateCotizacion(cotizacion({ downPayment: undefined }), 220000)).toEqual({});
  });

  it("sin plazo (de contado) no se revisa el enganche", () => {
    expect(validateCotizacion(cotizacion({ termMonths: 0, downPayment: 999999 }), 220000)).toEqual({});
  });

  it("el plazo acepta de 0 a 120 meses", () => {
    expect(validateCotizacion(cotizacion({ termMonths: 0 }), 220000).termMonths).toBeUndefined();
    expect(validateCotizacion(cotizacion({ termMonths: 120 }), 220000).termMonths).toBeUndefined();
  });

  it("rechaza un plazo fuera de rango o con decimales", () => {
    const mensaje = "El plazo debe estar entre 0 y 120 meses.";
    expect(validateCotizacion(cotizacion({ termMonths: 121 }), 220000).termMonths).toBe(mensaje);
    expect(validateCotizacion(cotizacion({ termMonths: -1 }), 220000).termMonths).toBe(mensaje);
    expect(validateCotizacion(cotizacion({ termMonths: 12.5 }), 220000).termMonths).toBe(mensaje);
  });

  it("la vigencia no puede estar en el pasado", () => {
    const errores = validateCotizacion(cotizacion({ validUntil: "2026-06-14" }), 220000);
    expect(errores.validUntil).toBe("La vigencia no puede estar en el pasado.");
  });

  it("la vigencia de hoy o futura es válida", () => {
    expect(validateCotizacion(cotizacion({ validUntil: "2026-06-15" }), 220000).validUntil).toBeUndefined();
    expect(validateCotizacion(cotizacion({ validUntil: "2026-12-31" }), 220000).validUntil).toBeUndefined();
  });

  it("la vigencia es opcional", () => {
    expect(validateCotizacion(cotizacion({ validUntil: undefined }), 220000).validUntil).toBeUndefined();
  });

  it("junta varios errores a la vez", () => {
    const errores = validateCotizacion(cotizacion({ clientId: "", termMonths: 200 }), 220000);
    expect(Object.keys(errores).sort()).toEqual(["clientId", "termMonths"]);
  });
});

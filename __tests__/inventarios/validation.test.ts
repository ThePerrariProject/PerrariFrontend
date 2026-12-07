import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  MIN_YEAR,
  VIN_LENGTH,
  maxYear,
  validateVin,
  validateText,
  validateOptionalText,
  validateYear,
  validatePrice,
  validateReason,
  parseFilterPrice,
} from "../../app/inventarios/_lib/validation";

// Fijamos la fecha para que el año máximo no cambie con el tiempo.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("maxYear", () => {
  it("es el año siguiente al actual", () => {
    expect(maxYear()).toBe(2027);
  });
});

describe("validateVin", () => {
  it("acepta un VIN válido", () => {
    expect(validateVin("1HGCM82633A004352")).toBeUndefined();
  });

  it("ignora espacios al inicio y al final", () => {
    expect(validateVin("  1HGCM82633A004352  ")).toBeUndefined();
  });

  it("pide el VIN si está vacío", () => {
    expect(validateVin("   ")).toBe("Ingrese el VIN.");
  });

  it("rechaza símbolos", () => {
    expect(validateVin("1HGCM82633A00435-")).toBe("El VIN solo admite letras y números.");
  });

  it("rechaza las letras I, O y Q", () => {
    expect(validateVin("1HGCM82633A00435I")).toBe("El VIN no puede incluir las letras I, O ni Q.");
    expect(validateVin("1HGCM82633A00435o")).toBe("El VIN no puede incluir las letras I, O ni Q.");
  });

  it("exige 17 caracteres", () => {
    expect(VIN_LENGTH).toBe(17);
    expect(validateVin("1HGCM82633A00435")).toBe("El VIN debe tener 17 caracteres.");
    expect(validateVin("1HGCM82633A0043522")).toBe("El VIN debe tener 17 caracteres.");
  });

  it("exige mayúsculas", () => {
    expect(validateVin("1hgcm82633a004352")).toBe("El VIN debe escribirse en mayúsculas.");
  });
});

describe("validateText", () => {
  it("acepta un texto dentro del límite", () => {
    expect(validateText("Ferrari", "la marca", 10)).toBeUndefined();
  });

  it("pide el dato con el nombre indicado si está vacío", () => {
    expect(validateText("  ", "la marca", 10)).toBe("Ingrese la marca.");
  });

  it("acepta justo el máximo y rechaza uno más", () => {
    expect(validateText("a".repeat(10), "la marca", 10)).toBeUndefined();
    expect(validateText("a".repeat(11), "la marca", 10)).toBe("Máximo 10 caracteres.");
  });
});

describe("validateOptionalText", () => {
  it("permite dejarlo vacío", () => {
    expect(validateOptionalText("", 5)).toBeUndefined();
  });

  it("rechaza lo que pase del máximo", () => {
    expect(validateOptionalText("abcdef", 5)).toBe("Máximo 5 caracteres.");
  });

  it("acepta justo el máximo", () => {
    expect(validateOptionalText("abcde", 5)).toBeUndefined();
  });
});

describe("validateYear", () => {
  it("acepta un año válido y devuelve su valor", () => {
    expect(validateYear("2020")).toEqual({ value: 2020 });
  });

  it("pide el año si está vacío", () => {
    expect(validateYear("")).toEqual({ error: "Ingrese el año." });
  });

  it("exige cuatro dígitos", () => {
    expect(validateYear("20")).toEqual({ error: "El año debe tener cuatro dígitos." });
    expect(validateYear("20a0")).toEqual({ error: "El año debe tener cuatro dígitos." });
  });

  it("acepta los límites: 1950 y el año siguiente", () => {
    expect(MIN_YEAR).toBe(1950);
    expect(validateYear("1950")).toEqual({ value: 1950 });
    expect(validateYear("2027")).toEqual({ value: 2027 });
  });

  it("rechaza años fuera del rango", () => {
    const mensaje = "El año debe estar entre 1950 y 2027.";
    expect(validateYear("1949")).toEqual({ error: mensaje });
    expect(validateYear("2028")).toEqual({ error: mensaje });
  });
});

describe("validatePrice", () => {
  it("acepta enteros y decimales", () => {
    expect(validatePrice("1500000")).toEqual({ value: 1500000 });
    expect(validatePrice("1500.5")).toEqual({ value: 1500.5 });
    expect(validatePrice("1500.55")).toEqual({ value: 1500.55 });
  });

  it("pide el precio si está vacío", () => {
    expect(validatePrice(" ")).toEqual({ error: "Ingrese el precio." });
  });

  it("no acepta comas", () => {
    expect(validatePrice("1,500.00")).toEqual({
      error: "Use punto como separador decimal y no escriba comas.",
    });
  });

  it("solo acepta números", () => {
    expect(validatePrice("abc")).toEqual({ error: "El precio solo admite números." });
    expect(validatePrice("-5")).toEqual({ error: "El precio solo admite números." });
  });

  it("admite como máximo dos decimales", () => {
    expect(validatePrice("10.123")).toEqual({ error: "El precio admite como máximo dos decimales." });
  });

  it("exige que sea mayor que cero", () => {
    expect(validatePrice("0")).toEqual({ error: "El precio debe ser mayor que cero." });
    expect(validatePrice("0.00")).toEqual({ error: "El precio debe ser mayor que cero." });
  });

  it("rechaza precios con más de 10 enteros", () => {
    expect(validatePrice("10000000000")).toEqual({
      error: "El precio admite hasta 10 enteros y 2 decimales.",
    });
    expect(validatePrice("9999999999.99")).toEqual({ value: 9999999999.99 });
  });
});

describe("validateReason", () => {
  it("acepta un motivo dentro del límite", () => {
    expect(validateReason("Cliente solicitó la baja")).toBeUndefined();
  });

  it("pide el motivo si está vacío", () => {
    expect(validateReason("   ")).toBe("Ingrese el motivo.");
  });

  it("acepta 200 caracteres y rechaza 201", () => {
    expect(validateReason("a".repeat(200))).toBeUndefined();
    expect(validateReason("a".repeat(201))).toBe("Máximo 200 caracteres.");
  });
});

describe("parseFilterPrice", () => {
  it("convierte texto válido en número", () => {
    expect(parseFilterPrice("2500")).toBe(2500);
    expect(parseFilterPrice(" 0 ")).toBe(0);
  });

  it("devuelve undefined si está vacío", () => {
    expect(parseFilterPrice("")).toBeUndefined();
  });

  it("devuelve undefined si no es un número o es negativo", () => {
    expect(parseFilterPrice("abc")).toBeUndefined();
    expect(parseFilterPrice("-10")).toBeUndefined();
  });
});
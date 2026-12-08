import { describe, it, expect } from "vitest";
import {
  formatMoney,
  formatDate,
  formatDateTime,
  remainingMs,
  formatCountdown,
} from "../../app/ventas/_lib/format";

describe("formatMoney", () => {
  it("muestra pesos con dos decimales", () => {
    expect(formatMoney(1234.5)).toBe("$1,234.50");
  });

  it("muestra los enteros con .00", () => {
    expect(formatMoney(220000)).toBe("$220,000.00");
  });

  it("muestra cero como $0.00", () => {
    expect(formatMoney(0)).toBe("$0.00");
  });

  it("redondea a dos decimales", () => {
    expect(formatMoney(8884.876)).toBe("$8,884.88");
  });
});

describe("formatDate", () => {
  it("una fecha sin hora se muestra el mismo día, sin corrimientos", () => {
    expect(formatDate("2026-03-15")).toContain("15 mar 2026");
    expect(formatDate("2026-01-01")).toContain("01 ene 2026");
  });

  it("una fecha con hora UTC se muestra en el día local", () => {
    // 03:30 UTC del 16 = 21:30 del 15 en Ciudad de México
    expect(formatDate("2026-03-16T03:30:00Z")).toContain("15 mar 2026");
  });

  it("muestra un guion si la fecha no es válida", () => {
    expect(formatDate("no-es-fecha")).toBe("—");
    expect(formatDate("")).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("convierte una fecha UTC con Z a hora local", () => {
    const texto = formatDateTime("2026-03-15T18:30:00Z");
    expect(texto).toContain("15 mar 2026");
    expect(texto).toContain("12:30");
  });

  it("trata como UTC una fecha con hora pero sin zona", () => {
    const texto = formatDateTime("2026-03-15T18:30:00");
    expect(texto).toContain("15 mar 2026");
    expect(texto).toContain("12:30");
  });

  it("respeta un desfase explícito", () => {
    const texto = formatDateTime("2026-03-15T12:30:00-06:00");
    expect(texto).toContain("15 mar 2026");
    expect(texto).toContain("12:30");
  });

  it("usa el día local cuando en UTC ya cambió de día", () => {
    const texto = formatDateTime("2026-03-16T03:30:00Z");
    expect(texto).toContain("15 mar 2026");
    expect(texto).toContain("9:30");
    expect(texto).not.toContain("16 mar");
  });

  it("muestra un guion si la fecha no es válida", () => {
    expect(formatDateTime("no-es-fecha")).toBe("—");
    expect(formatDateTime("")).toBe("—");
  });
});

describe("remainingMs", () => {
  const AHORA = Date.parse("2026-03-15T18:00:00Z");

  it("devuelve los milisegundos que faltan", () => {
    expect(remainingMs("2026-03-15T18:05:00Z", AHORA)).toBe(5 * 60 * 1000);
  });

  it("nunca devuelve negativos", () => {
    expect(remainingMs("2026-03-15T17:55:00Z", AHORA)).toBe(0);
  });

  it("es cero justo en el vencimiento", () => {
    expect(remainingMs("2026-03-15T18:00:00Z", AHORA)).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("muestra cero como 00:00", () => {
    expect(formatCountdown(0)).toBe("00:00");
  });

  it("muestra minutos y segundos con dos dígitos", () => {
    expect(formatCountdown(65_000)).toBe("01:05");
    expect(formatCountdown(300_000)).toBe("05:00");
  });

  it("redondea hacia arriba los milisegundos sueltos", () => {
    expect(formatCountdown(1)).toBe("00:01");
  });

  it("un valor negativo se muestra como 00:00", () => {
    expect(formatCountdown(-5_000)).toBe("00:00");
  });

  it("no pasa a horas: 60 minutos se muestran como 60:00", () => {
    expect(formatCountdown(3_600_000)).toBe("60:00");
  });
});

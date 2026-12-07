import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { isLocked, formatDate, formatDateTime } from "../../app/personal/_lib/user-utils";

// Fijamos la fecha para que "ahora" no cambie con el tiempo.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-15T18:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("isLocked", () => {
  it("una cuenta sin fecha de bloqueo no está bloqueada", () => {
    expect(isLocked({ lockedUntil: null })).toBe(false);
    expect(isLocked({ lockedUntil: undefined as unknown as null })).toBe(false);
    expect(isLocked({ lockedUntil: "" })).toBe(false);
  });

  it("está bloqueada mientras la fecha sea futura", () => {
    expect(isLocked({ lockedUntil: "2026-03-15T18:05:00Z" })).toBe(true);
  });

  it("deja de estar bloqueada cuando la fecha ya pasó", () => {
    expect(isLocked({ lockedUntil: "2026-03-15T17:55:00Z" })).toBe(false);
  });

  it("no está bloqueada justo en el momento del vencimiento", () => {
    expect(isLocked({ lockedUntil: "2026-03-15T18:00:00Z" })).toBe(false);
  });

  it("una fecha ilegible no bloquea la cuenta", () => {
    expect(isLocked({ lockedUntil: "no-es-fecha" })).toBe(false);
  });

  it("se desbloquea al avanzar el reloj", () => {
    const usuario = { lockedUntil: "2026-03-15T18:05:00Z" };
    expect(isLocked(usuario)).toBe(true);
    vi.setSystemTime(new Date("2026-03-15T18:06:00Z"));
    expect(isLocked(usuario)).toBe(false);
  });
});

describe("formatDate", () => {
  it("muestra la fecha en hora local", () => {
    expect(formatDate("2026-03-15T18:30:00Z")).toContain("15 mar 2026");
  });

  it("usa el día local cuando en UTC ya cambió de día", () => {
    // 03:30 UTC del 16 = 21:30 del 15 en Ciudad de México
    const texto = formatDate("2026-03-16T03:30:00Z");
    expect(texto).toContain("15 mar 2026");
    expect(texto).not.toContain("16 mar");
  });

  it("muestra un guion si la fecha no es válida", () => {
    expect(formatDate("no-es-fecha")).toBe("—");
    expect(formatDate("")).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("convierte una fecha UTC a hora local", () => {
    const texto = formatDateTime("2026-03-15T18:30:00Z");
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

import { describe, it, expect } from "vitest";
import {
  formatMoney,
  formatDateTime,
  formatTime,
  isLockActive,
  remainingMs,
  formatCountdown,
  spokenCountdown,
  displayStatus,
} from "../../app/inventarios/_lib/format";
import type { Vehicle, VehicleLock } from "../../app/inventarios/_lib/types";

// Datos ficticios. Solo importa la fecha de vencimiento del bloqueo.
const NOW = Date.parse("2026-03-15T18:00:00Z");
const lockAt = (iso: string) => ({ expiresAt: iso }) as VehicleLock;
const lockVigente = lockAt("2026-03-15T18:05:00Z"); // vence en 5 minutos
const lockVencido = lockAt("2026-03-15T17:55:00Z"); // venció hace 5 minutos

describe("formatMoney", () => {
  it("muestra pesos con dos decimales", () => {
    expect(formatMoney(1234.5)).toBe("$1,234.50");
  });

  it("muestra cero como $0.00", () => {
    expect(formatMoney(0)).toBe("$0.00");
  });

  it("separa los miles en cantidades grandes", () => {
    expect(formatMoney(1500000)).toBe("$1,500,000.00");
  });

  it("redondea a dos decimales", () => {
    expect(formatMoney(10.456)).toBe("$10.46");
  });
});

describe("formatDateTime", () => {
  it("muestra la fecha en hora local (UTC-6)", () => {
    // 18:30 UTC = 12:30 en Ciudad de México
    expect(formatDateTime("2026-03-15T18:30:00Z")).toContain("15 mar 2026");
  });

  it("usa el día local cuando en UTC ya cambió de día", () => {
    // 03:30 UTC del 16 = 21:30 del 15 en Ciudad de México
    const texto = formatDateTime("2026-03-16T03:30:00Z");
    expect(texto).toContain("15 mar 2026");
    expect(texto).not.toContain("16 mar");
  });

  it("muestra un guion si la fecha no es válida", () => {
    expect(formatDateTime("no-es-fecha")).toBe("—");
  });
});

describe("formatTime", () => {
  it("muestra la hora local en formato de 24 horas", () => {
    expect(formatTime("2026-03-15T18:30:00Z")).toBe("12:30");
  });

  it("convierte de UTC a hora local en la noche", () => {
    expect(formatTime("2026-03-16T03:30:00Z")).toBe("21:30");
  });

  it("muestra un guion si la fecha no es válida", () => {
    expect(formatTime("")).toBe("—");
  });
});

describe("isLockActive", () => {
  it("es falso si no hay bloqueo", () => {
    expect(isLockActive(null, NOW)).toBe(false);
  });

  it("es verdadero mientras no llegue el vencimiento", () => {
    expect(isLockActive(lockVigente, NOW)).toBe(true);
  });

  it("es falso cuando ya venció", () => {
    expect(isLockActive(lockVencido, NOW)).toBe(false);
  });

  it("es falso justo en el momento del vencimiento", () => {
    expect(isLockActive(lockAt("2026-03-15T18:00:00Z"), NOW)).toBe(false);
  });
});

describe("remainingMs", () => {
  it("devuelve los milisegundos que faltan", () => {
    expect(remainingMs(lockVigente, NOW)).toBe(5 * 60 * 1000);
  });

  it("nunca devuelve negativos", () => {
    expect(remainingMs(lockVencido, NOW)).toBe(0);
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
});

describe("spokenCountdown", () => {
  it("dice minutos y segundos en plural", () => {
    expect(spokenCountdown(303_000)).toBe("5 minutos y 3 segundos");
  });

  it("usa el singular para 1 minuto y 1 segundo", () => {
    expect(spokenCountdown(61_000)).toBe("1 minuto y 1 segundo");
  });

  it("omite los minutos cuando no hay", () => {
    expect(spokenCountdown(45_000)).toBe("45 segundos");
    expect(spokenCountdown(1_000)).toBe("1 segundo");
  });
});

describe("displayStatus", () => {
  it("marca como bloqueada una unidad disponible con bloqueo vigente", () => {
    expect(displayStatus({ status: "AVAILABLE", lock: lockVigente }, NOW)).toBe("BLOCKED");
  });

  it("deja disponible la unidad si el bloqueo ya venció", () => {
    expect(displayStatus({ status: "AVAILABLE", lock: lockVencido }, NOW)).toBe("AVAILABLE");
  });

  it("deja disponible la unidad si no hay bloqueo", () => {
    expect(displayStatus({ status: "AVAILABLE", lock: null }, NOW)).toBe("AVAILABLE");
  });

  it("conserva el estatus si la unidad no estaba disponible", () => {
    const otro = "SOLD" as Vehicle["status"];
    expect(displayStatus({ status: otro, lock: lockVigente }, NOW)).toBe(otro);
  });
});
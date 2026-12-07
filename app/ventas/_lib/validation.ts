import type { CreateCotizacionInput } from "./types";

export const ANNUAL_RATE = 0.12;

export function calcularMensualidad(total: number, downPayment: number, termMonths: number) {
  if (termMonths === 0) return null;
  const financed = Math.max(0, total - downPayment);
  if (termMonths < 1) return 0;
  const monthly = ANNUAL_RATE / 12;
  const payment =
    monthly === 0
      ? financed / termMonths
      : financed * (monthly / (1 - Math.pow(1 + monthly, -termMonths)));
  return Math.round(payment * 100) / 100;
}

export function validateCotizacion(input: CreateCotizacionInput, total: number) {
  const fields: Record<string, string> = {};
  if (!input.clientId) fields.clientId = "Seleccione un cliente.";
  if (!input.vehicleId) fields.vehicleId = "Seleccione un vehículo.";
  if (input.termMonths > 0) {
    const down = input.downPayment ?? 0;
    if (!Number.isFinite(down) || down < 0) {
      fields.downPayment = "El enganche no puede ser negativo.";
    } else if (down >= total) {
      fields.downPayment = "El enganche debe ser menor al total cuando hay plazo.";
    }
  }
  if (!Number.isInteger(input.termMonths) || input.termMonths < 0 || input.termMonths > 120) {
    fields.termMonths = "El plazo debe estar entre 0 y 120 meses.";
  }
  if (input.validUntil) {
    const today = new Date().toISOString().slice(0, 10);
    if (input.validUntil < today) {
      fields.validUntil = "La vigencia no puede estar en el pasado.";
    }
  }
  return fields;
}

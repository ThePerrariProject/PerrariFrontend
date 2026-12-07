// Validaciones de los formularios. El servicio simulado las repite, igual que lo hará el backend.

export const MIN_YEAR = 1950;
export const VIN_LENGTH = 17;

/** Año máximo permitido: el año siguiente al actual. Llámalo al validar, no durante el render. */
export const maxYear = () => new Date().getFullYear() + 1;

export function validateVin(raw: string): string | undefined {
  const vin = raw.trim();
  if (!vin) return "Ingrese el VIN.";
  if (!/^[A-Za-z0-9]+$/.test(vin)) return "El VIN solo admite letras y números.";
  if (/[IOQioq]/.test(vin)) return "El VIN no puede incluir las letras I, O ni Q.";
  if (vin.length !== VIN_LENGTH) return `El VIN debe tener ${VIN_LENGTH} caracteres.`;
  if (vin !== vin.toUpperCase()) return "El VIN debe escribirse en mayúsculas.";
  return undefined;
}

export function validateText(raw: string, noun: string, max: number): string | undefined {
  const value = raw.trim();
  if (!value) return `Ingrese ${noun}.`;
  if (value.length > max) return `Máximo ${max} caracteres.`;
  return undefined;
}

/** Texto opcional: puede ir vacío, pero no pasar del máximo. */
export function validateOptionalText(raw: string, max: number): string | undefined {
  return raw.trim().length > max ? `Máximo ${max} caracteres.` : undefined;
}

export function validateYear(raw: string): { value?: number; error?: string } {
  const text = raw.trim();
  if (!text) return { error: "Ingrese el año." };
  if (!/^\d{4}$/.test(text)) return { error: "El año debe tener cuatro dígitos." };
  const value = Number(text);
  const max = maxYear();
  if (value < MIN_YEAR || value > max) return { error: `El año debe estar entre ${MIN_YEAR} y ${max}.` };
  return { value };
}

export function validatePrice(raw: string): { value?: number; error?: string } {
  const text = raw.trim();
  if (!text) return { error: "Ingrese el precio." };
  if (text.includes(",")) return { error: "Use punto como separador decimal y no escriba comas." };
  if (!/^\d+(\.\d+)?$/.test(text)) return { error: "El precio solo admite números." };
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return { error: "El precio admite como máximo dos decimales." };
  const value = Number(text);
  if (!(value > 0)) return { error: "El precio debe ser mayor que cero." };
  if (value >= 10_000_000_000) return { error: "El precio admite hasta 10 enteros y 2 decimales." };
  return { value };
}

export function validateReason(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return "Ingrese el motivo.";
  if (value.length > 200) return "Máximo 200 caracteres.";
  return undefined;
}

/** Convierte el texto de un filtro de precio en número; vacío o inválido = sin filtro. */
export function parseFilterPrice(raw: string): number | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

import type { ClientType, CreditStatus } from "./types";

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  INDIVIDUAL: "Persona física",
  CORPORATE: "Persona moral",
};

export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  ACTIVE: "Activo",
  SUSPENDED: "Suspendido",
  DELINQUENT: "Moroso",
};

export function normalizeRfc(rfc: string): string {
  return (rfc ?? "").replace(/\s+/g, "").toUpperCase();
}

export function buildClientFullName(params: {
  clientType: ClientType;
  firstName: string;
  lastName?: string | null;
}): string {
  const first = (params.firstName ?? "").trim();
  const last = (params.lastName ?? "").trim();

  if (params.clientType === "CORPORATE") {
    return first;
  }

  return [first, last].filter(Boolean).join(" ");
}

function parseDateSafe(rawDate: string): Date {
  const trimmed = rawDate.trim();
  const hasExplicitTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalized = !hasExplicitTz && /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(trimmed)
    ? `${trimmed.replace(" ", "T")}Z`
    : trimmed;
  return new Date(normalized);
}

export function formatLocalDateTime(utcDate?: string | null): string {
  if (!utcDate) return "—";

  const parsed = parseDateSafe(utcDate);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function validateClienteForm(input: {
  rfc: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
  clientType: ClientType;
  address?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const normalizedRfc = normalizeRfc(input.rfc);
  const firstName = (input.firstName ?? "").trim();
  const lastName = (input.lastName ?? "").trim();
  const email = (input.email ?? "").trim();
  const phone = (input.phone ?? "").trim();
  const address = (input.address ?? "").trim();

  const expectedRfcLength = input.clientType === "CORPORATE" ? 12 : 13;
  const rfcRegex =
    input.clientType === "CORPORATE"
      ? /^[A-Z&Ñ]{3}\d{6}[A-Z0-9]{3}$/
      : /^[A-Z&Ñ]{4}\d{6}[A-Z0-9]{3}$/;

  if (!normalizedRfc) {
    errors.rfc = "El RFC es obligatorio.";
  } else if (normalizedRfc.length !== expectedRfcLength || !rfcRegex.test(normalizedRfc)) {
    errors.rfc =
      input.clientType === "CORPORATE"
        ? "El RFC de persona moral debe tener 12 caracteres con formato válido."
        : "El RFC de persona física debe tener 13 caracteres con formato válido.";
  }

  if (!firstName) {
    errors.firstName =
      input.clientType === "CORPORATE"
        ? "La denominación social es obligatoria."
        : "El nombre es obligatorio.";
  } else if (firstName.length > 100) {
    errors.firstName = "No puede exceder los 100 caracteres.";
  }

  if (input.clientType === "INDIVIDUAL" && lastName.length > 100) {
    errors.lastName = "Los apellidos no pueden exceder los 100 caracteres.";
  }

  if (!email) {
    errors.email = "El correo electrónico es obligatorio.";
  } else if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Ingresa un correo electrónico válido (máximo 255 caracteres).";
  }

  const digitsCount = phone.replace(/\D/g, "").length;
  if (!phone) {
    errors.phone = "El teléfono es obligatorio.";
  } else if (!/^\d{10}$/.test(phone) || digitsCount !== 10) {
    errors.phone = "Ingresa un teléfono mexicano válido de 10 dígitos.";
  }

  if (address.length > 300) {
    errors.address = "El domicilio no puede exceder los 300 caracteres.";
  }

  return errors;
}
import { ServiceError } from "./types";

const GENERIC_SERVER = "No fue posible completar la operación. Inténtelo más tarde.";
const ENGLISH_VALIDATION = /^one or more validation errors occurred\.?$/i;

interface ProblemDetails {
  title?: string;
  status?: number;
  errors?: Record<string, string[] | string>;
}

interface HttpErrorLike {
  isAxiosError?: boolean;
  response?: { status?: number; data?: unknown };
}

/** "SalePrice" → "salePrice". */
const camel = (key: string) => key.charAt(0).toLowerCase() + key.slice(1);

/**
 * Convierte un error de la API (ProblemDetails) en el ServiceError que esperan las pantallas.
 * `fieldMap` traduce los campos de la API a los del formulario (por ejemplo salePrice → price).
 */
export function toServiceError(err: unknown, fieldMap: Record<string, string> = {}): ServiceError {
  if (err instanceof ServiceError) return err;

  const http = (err ?? {}) as HttpErrorLike;
  if (!http.isAxiosError) return new ServiceError("server", GENERIC_SERVER);
  if (!http.response) return new ServiceError("server", "No fue posible conectar con el servidor.");

  const status = http.response.status ?? 0;
  const data = (http.response.data && typeof http.response.data === "object" ? http.response.data : {}) as ProblemDetails;
  const title = typeof data.title === "string" && data.title.trim() ? data.title.trim() : "";

  switch (status) {
    case 400: {
      const fieldErrors: Record<string, string> = {};
      for (const [key, value] of Object.entries(data.errors ?? {})) {
        const message = Array.isArray(value) ? value[0] : value;
        if (typeof message === "string" && message) {
          const name = camel(key);
          fieldErrors[fieldMap[name] ?? name] = message;
        }
      }
      const text = !title || ENGLISH_VALIDATION.test(title) ? "Revise los datos ingresados." : title;
      return new ServiceError("validation", text, Object.keys(fieldErrors).length ? fieldErrors : undefined);
    }
    case 401:
      return new ServiceError("forbidden", "Su sesión ha expirado. Ingrese nuevamente.");
    case 403:
      return new ServiceError("forbidden", "No tiene permiso para realizar esta acción.");
    case 404:
      return new ServiceError("not_found", title || "No se encontró el recurso solicitado.");
    case 409:
    case 422:
    case 423:
      return new ServiceError("conflict", title || GENERIC_SERVER);
    default:
      return new ServiceError("server", GENERIC_SERVER);
  }
}

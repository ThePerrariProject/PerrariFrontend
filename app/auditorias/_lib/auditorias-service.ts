import api from "@/app/routes";
import {
  formatFieldValue,
  getActionLabel,
  getFieldLabel,
  getTableLabel,
  isSensitiveField,
} from "./dictionaries";
import type {
  AuditLogFilters,
  AuditLogRawItem,
  AuditLogRecord,
  AuditLogsListResult,
  AuditLogsRawResponse,
  ParsedAuditValues,
  ServiceError,
  ServiceErrorCode,
} from "./types";

const AUDIT_BASE_PATH = "/api/audit-logs";

interface ApiErrorLike {
  isAxiosError?: boolean;
  status?: number;
  response?: {
    status?: number;
    data?: {
      message?: string;
      title?: string;
      detail?: string;
      error?: string;
    };
  };
  message?: string;
}

function buildUrl(
  path: string,
  queryParams?: Record<string, string | number>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (!queryParams) {
    return normalizedPath;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && String(value) !== "") {
      searchParams.set(key, String(value));
    }
  }

  const qs = searchParams.toString();
  return qs ? `${normalizedPath}?${qs}` : normalizedPath;
}

function createServiceError(
  message: string,
  code: ServiceErrorCode,
  status?: number,
  details?: unknown
): ServiceError {
  const err = new Error(message) as ServiceError;
  err.name = "ServiceError";
  err.code = code;
  err.status = status;
  err.details = details;
  return err;
}

function inferStatusFromMessage(message?: string): number | undefined {
  if (!message) return undefined;
  const lower = message.toLowerCase();
  if (lower.includes("401") || lower.includes("unauthorized") || lower.includes("sesión")) {
    return 401;
  }
  if (lower.includes("403") || lower.includes("forbidden") || lower.includes("permiso")) {
    return 403;
  }
  if (lower.includes("404") || lower.includes("not found") || lower.includes("no existe")) {
    return 404;
  }
  if (lower.includes("400") || lower.includes("validation") || lower.includes("inválid")) {
    return 400;
  }
  return undefined;
}

export function toServiceError(error: unknown): ServiceError {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as ServiceError).code === "string"
  ) {
    return error as ServiceError;
  }

  if (typeof error === "object" && error !== null) {
    const errObj = error as ApiErrorLike;
    const data = errObj.response?.data;
    const apiMessage =
      data?.message ??
      data?.detail ??
      data?.title ??
      data?.error ??
      errObj.message ??
      "No se pudo completar la consulta de auditoría.";

    const status =
      errObj.status ??
      errObj.response?.status ??
      inferStatusFromMessage(apiMessage);

    if (status === 401 || status === 403) {
      return createServiceError(
        status === 401
          ? "Tu sesión expiró o no está autorizada."
          : "No tienes permiso para consultar la bitácora de auditoría.",
        "forbidden",
        status,
        data
      );
    }

    if (status === 404) {
      return createServiceError(
        data?.message ?? "El registro de auditoría solicitado no existe.",
        "not_found",
        status,
        data
      );
    }

    if (status === 400) {
      return createServiceError(apiMessage, "validation", status, data);
    }

    if (typeof status === "number") {
      return createServiceError(
        apiMessage || "Ocurrió un error inesperado en el servidor.",
        "server",
        status,
        data
      );
    }
  }

  return createServiceError(
    "No se pudo conectar con el servidor de auditoría.",
    "server"
  );
}

/**
 * Convierte una fecha de filtro (YYYY-MM-DD o ISO local) a UTC.
 * Si es `endOfDay = true`, ajusta a las 23:59:59.999 hora local antes de pasar a ISO UTC
 * para no cortar el último día del rango.
 */
export function toUtcFilterDate(
  dateInput?: string,
  endOfDay = false
): string | undefined {
  if (!dateInput) return undefined;
  const trimmed = dateInput.trim();
  if (!trimmed) return undefined;

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);

    const localDate = endOfDay
      ? new Date(year, month, day, 23, 59, 59, 999)
      : new Date(year, month, day, 0, 0, 0, 0);

    return Number.isNaN(localDate.getTime())
      ? undefined
      : localDate.toISOString();
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export function formatUtcToLocal(utcDateString?: string | null): string {
  if (!utcDateString) return "—";
  const date = new Date(utcDateString);
  if (Number.isNaN(date.getTime())) return utcDateString;

  return date.toLocaleString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function parseAuditJson(
  rawValue: string | null | undefined
): ParsedAuditValues {
  if (
    rawValue === null ||
    rawValue === undefined ||
    String(rawValue).trim() === ""
  ) {
    return { kind: "empty" };
  }

  const text = String(rawValue);

  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      const sanitized: Record<string, unknown> = {};

      for (const [key, val] of Object.entries(record)) {
        if (isSensitiveField(key)) {
          console.warn(
            `[Auditoría] Campo sensible detectado en bitácora y ocultado: "${key}"`
          );
          sanitized[key] = "[Oculto por seguridad]";
        } else {
          sanitized[key] = val;
        }
      }

      return { kind: "object", data: sanitized };
    }

    return { kind: "raw", rawText: text };
  } catch {
    return { kind: "raw", rawText: text };
  }
}

function buildChangeSummary(
  action: string,
  tableName: string,
  oldParsed: ParsedAuditValues,
  newParsed: ParsedAuditValues
): string {
  const upperAction = action.trim().toUpperCase();

  if (upperAction === "INSERT") {
    if (newParsed.kind === "object") {
      const keys = Object.keys(newParsed.data);
      if (keys.length === 0) return "Registro creado";
      const preview = keys
        .slice(0, 3)
        .map(
          (k) =>
            `${getFieldLabel(k)}: ${formatFieldValue(k, newParsed.data[k], tableName)}`
        )
        .join(", ");
      return `Alta (${preview}${keys.length > 3 ? ", ..." : ""})`;
    }
    return "Alta de registro";
  }

  if (upperAction === "DELETE") {
    if (oldParsed.kind === "object") {
      const keys = Object.keys(oldParsed.data);
      if (keys.length === 0) return "Registro eliminado";
      const preview = keys
        .slice(0, 3)
        .map(
          (k) =>
            `${getFieldLabel(k)}: ${formatFieldValue(k, oldParsed.data[k], tableName)}`
        )
        .join(", ");
      return `Baja (${preview}${keys.length > 3 ? ", ..." : ""})`;
    }
    return "Baja de registro";
  }

  if (upperAction === "UPDATE") {
    if (newParsed.kind === "object") {
      const changedKeys = Object.keys(newParsed.data);
      if (changedKeys.length === 0) return "Sin cambios registrados";
      const labels = changedKeys.slice(0, 3).map(getFieldLabel);
      return `Actualizó ${labels.join(", ")}${changedKeys.length > 3 ? ` (+${changedKeys.length - 3} más)` : ""}`;
    }
    return "Edición de registro";
  }

  return upperAction || "Movimiento";
}

function normalizePageSize(pageSize?: number): number {
  if (!pageSize || Number.isNaN(pageSize)) return 20;
  if (pageSize < 1 || pageSize > 100) return 20;
  return Math.floor(pageSize);
}

function mapAuditItem(raw: AuditLogRawItem): AuditLogRecord {
  const oldValuesParsed = parseAuditJson(raw.oldValues);
  const newValuesParsed = parseAuditJson(raw.newValues);
  const hasUser =
    raw.username !== null &&
    raw.username !== undefined &&
    String(raw.username).trim() !== "";

  const userIdStr =
    raw.userId !== null &&
    raw.userId !== undefined &&
    String(raw.userId).trim() !== ""
      ? String(raw.userId)
      : null;

  return {
    id: raw.id,
    tableName: raw.tableName,
    tableLabel: getTableLabel(raw.tableName),
    recordId: String(raw.recordId ?? ""),
    action: (raw.action ?? "").toUpperCase(),
    actionLabel: getActionLabel(raw.action),
    oldValuesRaw: raw.oldValues ?? null,
    newValuesRaw: raw.newValues ?? null,
    oldValuesParsed,
    newValuesParsed,
    userId: userIdStr,
    username: hasUser ? String(raw.username) : "Sistema",
    isSystemUser: !hasUser,
    ipAddress: raw.ipAddress?.trim() || "—",
    createdAtUtc: raw.createdAt,
    createdAtLocal: formatUtcToLocal(raw.createdAt),
    summary: buildChangeSummary(
      raw.action ?? "",
      raw.tableName ?? "",
      oldValuesParsed,
      newValuesParsed
    ),
  };
}

export async function listarRegistros(
  params: AuditLogFilters = {}
): Promise<AuditLogsListResult> {
  try {
    const queryParams: Record<string, string | number> = {};

    if (params.tableName?.trim()) {
      queryParams.tableName = params.tableName.trim().toUpperCase();
    }
    if (params.recordId?.trim()) {
      queryParams.recordId = params.recordId.trim();
    }
    if (params.userId?.trim()) {
      queryParams.userId = params.userId.trim();
    }
    if (params.action?.trim()) {
      queryParams.action = params.action.trim().toUpperCase();
    }

    const fromUtc = toUtcFilterDate(params.fromDate, false);
    const toUtc = toUtcFilterDate(params.toDate, true);

    if (fromUtc) {
      queryParams.fromDate = fromUtc;
    }
    if (toUtc) {
      queryParams.toDate = toUtc;
    }

    const page = params.page && params.page > 0 ? Math.floor(params.page) : 1;
    const pageSize = normalizePageSize(params.pageSize);

    queryParams.page = page;
    queryParams.pageSize = pageSize;

    const url = buildUrl(AUDIT_BASE_PATH, queryParams);
    const response = await api.get<AuditLogsRawResponse>(url);

    const data = response.data ?? {};
    const rawItems = Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.data)
        ? data.data
        : [];

    const totalCount =
      typeof data.totalCount === "number"
        ? data.totalCount
        : typeof data.total === "number"
          ? data.total
          : rawItems.length;

    const currentPage = typeof data.page === "number" ? data.page : page;
    const currentPageSize =
      typeof data.pageSize === "number" ? data.pageSize : pageSize;
    const totalPages =
      typeof data.totalPages === "number"
        ? data.totalPages
        : Math.max(1, Math.ceil(totalCount / Math.max(1, currentPageSize)));

    return {
      items: rawItems.map(mapAuditItem),
      total: totalCount,
      totalCount,
      page: currentPage,
      pageSize: currentPageSize,
      totalPages,
    };
  } catch (error) {
    throw toServiceError(error);
  }
}

export async function obtenerRegistro(
  id: string | number
): Promise<AuditLogRecord> {
  try {
    const url = buildUrl(`${AUDIT_BASE_PATH}/${encodeURIComponent(String(id))}`);
    const response = await api.get<AuditLogRawItem>(url);

    return mapAuditItem(response.data);
  } catch (error) {
    throw toServiceError(error);
  }
}
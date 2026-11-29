export type AuditAction = "INSERT" | "UPDATE" | "DELETE" | string;

export type ServiceErrorCode =
  | "forbidden"
  | "not_found"
  | "validation"
  | "server";

export interface ServiceError extends Error {
  code: ServiceErrorCode;
  status?: number;
  details?: unknown;
}

export interface AuditLogRawItem {
  id: string | number;
  tableName: string;
  recordId: string | number;
  action: AuditAction;
  oldValues: string | null;
  newValues: string | null;
  userId?: string | number | null;
  username?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface AuditLogsRawResponse {
  items?: AuditLogRawItem[];
  data?: AuditLogRawItem[];
  totalCount?: number;
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
}

export interface AuditLogFilters {
  tableName?: string;
  recordId?: string;
  userId?: string;
  action?: string;
  fromDate?: string; // YYYY-MM-DD o ISO local
  toDate?: string;   // YYYY-MM-DD o ISO local
  page?: number;
  pageSize?: number;
}

export type ParsedAuditValues =
  | { kind: "object"; data: Record<string, unknown> }
  | { kind: "raw"; rawText: string }
  | { kind: "empty" };

export interface AuditLogRecord {
  id: string | number;
  tableName: string;
  tableLabel: string;
  recordId: string;
  action: string;
  actionLabel: string;
  oldValuesRaw: string | null;
  newValuesRaw: string | null;
  oldValuesParsed: ParsedAuditValues;
  newValuesParsed: ParsedAuditValues;
  userId: string | null;
  username: string;
  isSystemUser: boolean;
  ipAddress: string;
  createdAtUtc: string;
  createdAtLocal: string;
  summary: string;
}

export interface AuditLogsListResult {
  items: AuditLogRecord[];
  total: number;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
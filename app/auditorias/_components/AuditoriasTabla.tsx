"use client";

import type { AuditLogRecord } from "../_lib/types";

interface AuditoriasTablaProps {
  items: AuditLogRecord[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextPageSize: number) => void;
  onSelectRecord: (record: AuditLogRecord) => void;
  disabled?: boolean;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function getActionBadgeClasses(action: string): string {
  switch (action.toUpperCase()) {
    case "INSERT":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "UPDATE":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "DELETE":
      return "border-rose-200 bg-rose-50 text-rose-800";
    default:
      return "border-zinc-200 bg-zinc-100 text-zinc-700";
  }
}

export default function AuditoriasTabla({
  items,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onSelectRecord,
  disabled = false,
}: AuditoriasTablaProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
          <thead className="bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
            <tr>
              <th className="px-4 py-3">Fecha y hora</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3">Módulo</th>
              <th className="px-4 py-3">ID Registro</th>
              <th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">Resumen del cambio</th>
              <th className="px-4 py-3 text-right">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-800">
            {items.map((item) => (
              <tr
                key={String(item.id)}
                className="transition-colors hover:bg-zinc-50/80"
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-zinc-700">
                  {item.createdAtLocal}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {item.isSystemUser ? (
                    <span className="inline-flex items-center rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                      Sistema
                    </span>
                  ) : (
                    <span className="font-medium text-zinc-900">
                      {item.username}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getActionBadgeClasses(item.action)}`}
                  >
                    {item.actionLabel}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-800">
                  {item.tableLabel}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-zinc-700">
                  {item.recordId || "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-zinc-600">
                  {item.ipAddress}
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-zinc-700">
                  {item.summary}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectRecord(item)}
                    className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-[#982d31] transition-colors hover:border-[#982d31] hover:bg-rose-50/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Ver detalle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Paginación y tamaño de página */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-xs text-zinc-600 sm:flex-row">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Total de registros: <strong className="text-zinc-900">{total}</strong>
          </span>

          <label className="flex items-center gap-1.5">
            <span>Por página:</span>
            <select
              value={pageSize}
              disabled={disabled}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 rounded border border-zinc-300 bg-white px-2 text-xs text-zinc-800 outline-none focus:border-[#982d31]"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="px-2 font-medium text-zinc-800">
            Página {page} de {Math.max(1, totalPages)}
          </span>
          <button
            type="button"
            disabled={disabled || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="rounded border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
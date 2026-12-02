"use client";

import { useState } from "react";
import Link from "next/link";
import type { AuditLogRecord, ParsedAuditValues } from "../_lib/types";
import { formatFieldValue, getFieldLabel } from "../_lib/dictionaries";

interface AuditoriaDetalleModalProps {
  record: AuditLogRecord | null;
  onClose: () => void;
  canViewPersonal?: boolean;
}

interface ComparisonRow {
  fieldKey: string;
  fieldLabel: string;
  oldFormatted: string;
  newFormatted: string;
  changed: boolean;
}

function buildComparisonRows(record: AuditLogRecord): ComparisonRow[] {
  const oldObj =
    record.oldValuesParsed.kind === "object"
      ? record.oldValuesParsed.data
      : undefined;
  const newObj =
    record.newValuesParsed.kind === "object"
      ? record.newValuesParsed.data
      : undefined;

  if (!oldObj && !newObj) {
    return [];
  }

  const keysSet = new Set<string>([
    ...(oldObj ? Object.keys(oldObj) : []),
    ...(newObj ? Object.keys(newObj) : []),
  ]);

  const rows: ComparisonRow[] = [];

  for (const key of keysSet) {
    const hasOld = oldObj !== undefined && Object.prototype.hasOwnProperty.call(oldObj, key);
    const hasNew = newObj !== undefined && Object.prototype.hasOwnProperty.call(newObj, key);

    const oldVal = hasOld ? oldObj?.[key] : undefined;
    const newVal = hasNew ? newObj?.[key] : undefined;

    const oldFormatted = hasOld
      ? formatFieldValue(key, oldVal, record.tableName)
      : "—";
    const newFormatted = hasNew
      ? formatFieldValue(key, newVal, record.tableName)
      : "—";

    const changed =
      record.action === "UPDATE"
        ? JSON.stringify(oldVal ?? null) !== JSON.stringify(newVal ?? null)
        : false;

    rows.push({
      fieldKey: key,
      fieldLabel: getFieldLabel(key),
      oldFormatted,
      newFormatted,
      changed,
    });
  }

  return rows;
}

function RawFallback({
  label,
  parsed,
}: {
  label: string;
  parsed: ParsedAuditValues;
}) {
  if (parsed.kind !== "raw") return null;

  return (
    <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
      <p className="font-semibold">
        {label} (formato no JSON — mostrado tal cual):
      </p>
      <pre className="mt-1 whitespace-pre-wrap break-all font-mono text-[11px]">
        {parsed.rawText}
      </pre>
    </div>
  );
}

export default function AuditoriaDetalleModal({
  record,
  onClose,
  canViewPersonal = false,
}: AuditoriaDetalleModalProps) {
  const [copiedId, setCopiedId] = useState(false);

  if (!record) return null;

  const isInsert = record.action === "INSERT";
  const isDelete = record.action === "DELETE";
  const rows = buildComparisonRows(record);

  async function handleCopyRecordId() {
    if (!record?.recordId) return;
    try {
      await navigator.clipboard.writeText(record.recordId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Detalle del registro de auditoría"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#982d31]">
              Bitácora de auditoría (Solo lectura)
            </span>
            <h2 className="mt-0.5 text-lg font-bold text-zinc-900">
              {record.tableLabel} — {record.actionLabel}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Evento #{String(record.id)} · Fecha local: {record.createdAtLocal}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Cerrar
          </button>
        </div>

        {/* Metadatos */}
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-zinc-50 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="block text-[11px] font-semibold text-zinc-500">
              Responsable
            </span>
            {record.isSystemUser ? (
              <span className="mt-1 inline-block rounded bg-zinc-200 px-2 py-0.5 font-medium text-zinc-700">
                Sistema
              </span>
            ) : canViewPersonal && record.userId ? (
              <Link
                href={`/personal/${encodeURIComponent(record.userId)}`}
                className="mt-1 inline-block font-semibold text-[#982d31] hover:underline"
              >
                {record.username}
              </Link>
            ) : (
              <span className="mt-1 inline-block font-semibold text-zinc-900">
                {record.username}
              </span>
            )}
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-zinc-500">
              ID del registro afectado
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-mono text-zinc-900">
                {record.recordId || "—"}
              </span>
              {record.recordId && (
                <button
                  type="button"
                  onClick={handleCopyRecordId}
                  className="rounded border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  {copiedId ? "Copiado" : "Copiar ID"}
                </button>
              )}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-zinc-500">
              Dirección IP
            </span>
            <span className="mt-1 inline-block font-mono text-zinc-900">
              {record.ipAddress}
            </span>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-zinc-500">
              Módulo / Tabla
            </span>
            <span className="mt-1 inline-block font-medium text-zinc-900">
              {record.tableLabel}{" "}
              <span className="font-mono text-[11px] text-zinc-500">
                ({record.tableName})
              </span>
            </span>
          </div>
        </div>

        {/* Tabla comparativa de valores */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-zinc-800">
            Detalle de valores
          </h3>

          <RawFallback
            label="Valores anteriores"
            parsed={record.oldValuesParsed}
          />
          <RawFallback label="Valores nuevos" parsed={record.newValuesParsed} />

          {rows.length > 0 ? (
            <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-4 py-2.5">Campo</th>
                    {!isInsert && (
                      <th className="px-4 py-2.5">Valor anterior</th>
                    )}
                    {!isDelete && <th className="px-4 py-2.5">Valor nuevo</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((row) => (
                    <tr
                      key={row.fieldKey}
                      className={
                        row.changed ? "bg-amber-50/70" : "bg-white"
                      }
                    >
                      <td className="px-4 py-2.5 font-medium text-zinc-800">
                        {row.fieldLabel}
                        {row.changed && (
                          <span className="ml-2 rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            Modificado
                          </span>
                        )}
                      </td>
                      {!isInsert && (
                        <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-700">
                          {row.oldFormatted}
                        </td>
                      )}
                      {!isDelete && (
                        <td
                          className={`px-4 py-2.5 font-mono text-[11px] ${
                            row.changed
                              ? "font-semibold text-zinc-950"
                              : "text-zinc-700"
                          }`}
                        >
                          {row.newFormatted}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            record.oldValuesParsed.kind !== "raw" &&
            record.newValuesParsed.kind !== "raw" && (
              <p className="mt-3 rounded border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-500">
                No hay detalle de campos registrado para este movimiento.
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
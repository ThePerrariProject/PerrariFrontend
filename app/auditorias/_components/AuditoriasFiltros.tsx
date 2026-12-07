"use client";

import type { AuditLogFilters } from "../_lib/types";
import { ACTION_LABELS, TABLE_LABELS } from "../_lib/dictionaries";

interface AuditoriasFiltrosProps {
  filters: AuditLogFilters;
  onChange: (nextFilters: AuditLogFilters) => void;
  onClear: () => void;
  disabled?: boolean;
}

export default function AuditoriasFiltros({
  filters,
  onChange,
  onClear,
  disabled = false,
}: AuditoriasFiltrosProps) {
  function handleFieldChange<K extends keyof AuditLogFilters>(
    field: K,
    value: AuditLogFilters[K]
  ) {
    onChange({
      ...filters,
      [field]: value,
      page: 1,
    });
  }

  return (
    <section
      aria-label="Filtros de bitácora de auditoría"
      className="rounded-lg border border-zinc-200 bg-white p-4 shadow-xs"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {/* Módulo / Tabla */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filtro-tabla"
            className="text-xs font-semibold text-zinc-700"
          >
            Módulo
          </label>
          <select
            id="filtro-tabla"
            value={filters.tableName ?? ""}
            disabled={disabled}
            onChange={(e) => handleFieldChange("tableName", e.target.value)}
            className="h-9 rounded border border-zinc-300 bg-zinc-50 px-2.5 text-xs text-zinc-800 outline-none focus:border-[#982d31]"
          >
            <option value="">Todos los módulos</option>
            {Object.entries(TABLE_LABELS).map(([tableKey, label]) => (
              <option key={tableKey} value={tableKey}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Acción */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filtro-accion"
            className="text-xs font-semibold text-zinc-700"
          >
            Acción
          </label>
          <select
            id="filtro-accion"
            value={filters.action ?? ""}
            disabled={disabled}
            onChange={(e) => handleFieldChange("action", e.target.value)}
            className="h-9 rounded border border-zinc-300 bg-zinc-50 px-2.5 text-xs text-zinc-800 outline-none focus:border-[#982d31]"
          >
            <option value="">Todas las acciones</option>
            {Object.entries(ACTION_LABELS).map(([actionKey, label]) => (
              <option key={actionKey} value={actionKey}>
                {label} ({actionKey})
              </option>
            ))}
          </select>
        </div>

        {/* ID del registro */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filtro-registro"
            className="text-xs font-semibold text-zinc-700"
          >
            ID de registro
          </label>
          <input
            id="filtro-registro"
            type="text"
            value={filters.recordId ?? ""}
            disabled={disabled}
            placeholder="Ej. 15 o UUID"
            onChange={(e) => handleFieldChange("recordId", e.target.value)}
            className="h-9 rounded border border-zinc-300 bg-zinc-50 px-2.5 text-xs text-zinc-800 outline-none placeholder:text-zinc-400 focus:border-[#982d31]"
          />
        </div>

        {/* ID de usuario */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filtro-usuario"
            className="text-xs font-semibold text-zinc-700"
          >
            ID de usuario
          </label>
          <input
            id="filtro-usuario"
            type="text"
            value={filters.userId ?? ""}
            disabled={disabled}
            placeholder="Ej. 3"
            onChange={(e) => handleFieldChange("userId", e.target.value)}
            className="h-9 rounded border border-zinc-300 bg-zinc-50 px-2.5 text-xs text-zinc-800 outline-none placeholder:text-zinc-400 focus:border-[#982d31]"
          />
        </div>

        {/* Fecha desde */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filtro-desde"
            className="text-xs font-semibold text-zinc-700"
          >
            Desde (fecha local)
          </label>
          <input
            id="filtro-desde"
            type="date"
            value={filters.fromDate ?? ""}
            disabled={disabled}
            onChange={(e) => handleFieldChange("fromDate", e.target.value)}
            className="h-9 rounded border border-zinc-300 bg-zinc-50 px-2.5 text-xs text-zinc-800 outline-none focus:border-[#982d31]"
          />
        </div>

        {/* Fecha hasta */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filtro-hasta"
            className="text-xs font-semibold text-zinc-700"
          >
            Hasta (fecha local)
          </label>
          <input
            id="filtro-hasta"
            type="date"
            value={filters.toDate ?? ""}
            disabled={disabled}
            onChange={(e) => handleFieldChange("toDate", e.target.value)}
            className="h-9 rounded border border-zinc-300 bg-zinc-50 px-2.5 text-xs text-zinc-800 outline-none focus:border-[#982d31]"
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2 border-t border-zinc-100 pt-3">
        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Limpiar filtros
        </button>
      </div>
    </section>
  );
}
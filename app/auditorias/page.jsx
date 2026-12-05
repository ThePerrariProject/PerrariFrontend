"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getMe } from "@/app/routes";
import {
  listarRegistros,
  obtenerRegistro,
  toServiceError,
} from "./_lib/auditorias-service";
import { formatFieldValue, getFieldLabel } from "./_lib/dictionaries";

const DICCIONARIO_MODULOS = {
  USERS: "Usuarios",
  VEHICLES: "Vehículos",
  BRANCHES: "Sucursales",
  ROLES: "Roles y Usuarios",
  SALES: "Ventas",
  CLIENTS: "Clientes",
  INVENTORY: "Inventario",
  PAYMENTS: "Pagos y Facturación",
};

const DICCIONARIO_ACCIONES = {
  INSERT: {
    etiqueta: "Alta",
    clase:
      "bg-[var(--ui-success-chip,#e3f2e8)] dark:bg-[#18392a] text-[var(--ui-success-chip-text,#1b5a34)] dark:text-[#a4e2bf] border-[var(--ui-success-border,#2e7d4f)] dark:border-[#4fb97e]",
  },
  UPDATE: {
    etiqueta: "Edición",
    clase:
      "bg-[var(--ui-warning-chip,#fdf0d0)] dark:bg-[#3e3213] text-[var(--ui-warning-chip-text,#6b4a00)] dark:text-[#f3d68e] border-[var(--ui-warning-border,#b7791f)] dark:border-[#d9a23a]",
  },
  DELETE: {
    etiqueta: "Baja",
    clase:
      "bg-[var(--ui-danger-chip,#fbe0dd)] dark:bg-[#46201e] text-[var(--ui-danger-chip-text,#7a1b12)] dark:text-[#ffc3bd] border-[var(--ui-error-border,#b42318)] dark:border-[#f0766c]",
  },
};

function parseFiltersFromParams(params) {
  const rawPage = Number(params.get("page") || "1");
  const rawPageSize = Number(params.get("pageSize") || "20");

  return {
    tableName: params.get("tableName") || "",
    action: params.get("action") || "",
    userId: params.get("userId") || "",
    recordId: params.get("recordId") || "",
    fromDate: params.get("fromDate") || "",
    toDate: params.get("toDate") || "",
    page: Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1,
    pageSize:
      Number.isFinite(rawPageSize) && rawPageSize >= 1 && rawPageSize <= 100
        ? Math.floor(rawPageSize)
        : 20,
  };
}

function buildQueryFromFilters(filtros) {
  const sp = new URLSearchParams();
  if (filtros.tableName) sp.set("tableName", filtros.tableName);
  if (filtros.action) sp.set("action", filtros.action);
  if (filtros.userId) sp.set("userId", filtros.userId);
  if (filtros.recordId) sp.set("recordId", filtros.recordId);
  if (filtros.fromDate) sp.set("fromDate", filtros.fromDate);
  if (filtros.toDate) sp.set("toDate", filtros.toDate);
  if (filtros.page && filtros.page > 1) sp.set("page", String(filtros.page));
  if (filtros.pageSize && filtros.pageSize !== 20) {
    sp.set("pageSize", String(filtros.pageSize));
  }
  return sp.toString();
}

function tienePermisoAuditoria(roles = []) {
  const upper = roles.map((r) => String(r).trim().toUpperCase());
  return (
    upper.includes("AUDIT:READ") ||
    upper.includes("ADMIN") ||
    upper.includes("SUPERADMIN")
  );
}

function tienePermisoPersonal(roles = []) {
  const upper = roles.map((r) => String(r).trim().toUpperCase());
  return (
    upper.includes("PERSONAL:READ") ||
    upper.includes("USERS:READ") ||
    upper.includes("ADMIN") ||
    upper.includes("SUPERADMIN")
  );
}

function AuditoriasContenido({ filtrosIniciales }) {
  const router = useRouter();

  const [modoVista, setModoVista] = useState("normal");
  const [authChecked, setAuthChecked] = useState(false);
  const [canReadAudit, setCanReadAudit] = useState(true);
  const [canViewPersonal, setCanViewPersonal] = useState(false);

  const [registroSeleccionado, setRegistroSeleccionado] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");
  const [copiado, setCopiado] = useState(false);

  const [filtroModule, setFiltroModule] = useState(filtrosIniciales.tableName);
  const [filtroAction, setFiltroAction] = useState(filtrosIniciales.action);
  const [filtroUsuarioId, setFiltroUsuarioId] = useState(filtrosIniciales.userId);
  const [filtroRegistroId, setFiltroRegistroId] = useState(filtrosIniciales.recordId);
  const [fechaDesde, setFechaDesde] = useState(filtrosIniciales.fromDate);
  const [fechaHasta, setFechaHasta] = useState(filtrosIniciales.toDate);

  const [filtrosAplicados, setFiltrosAplicados] = useState(filtrosIniciales);

  const [registros, setRegistros] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(filtrosIniciales.page);
  const [pageSize, setPageSize] = useState(filtrosIniciales.pageSize);
  const [totalPages, setTotalPages] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [errorConsulta, setErrorConsulta] = useState(null);

  useEffect(() => {
    let active = true;

    async function verificarPermisos() {
      try {
        const me = await getMe();
        if (!active) return;
        const roles = Array.isArray(me?.roles) ? me.roles : [];
        const permitido = tienePermisoAuditoria(roles);
        setCanReadAudit(permitido);
        setCanViewPersonal(tienePermisoPersonal(roles));
        if (!permitido) {
          setModoVista("sin_permiso");
        }
      } catch {
        if (!active) return;
        setCanReadAudit(true);
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    void verificarPermisos();
    return () => {
      active = false;
    };
  }, []);

  const cargarAuditorias = useCallback(async (filtrosConsulta) => {
    setCargando(true);
    setErrorConsulta(null);

    try {
      const data = await listarRegistros(filtrosConsulta);
      setRegistros(data.items);
      setTotal(data.total);
      setPage(data.page);
      setPageSize(data.pageSize);
      setTotalPages(data.totalPages);
    } catch (err) {
      const serviceErr = toServiceError(err);
      if (serviceErr.code === "forbidden") {
        setCanReadAudit(false);
        setModoVista("sin_permiso");
      }
      setErrorConsulta(serviceErr);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    if (modoVista === "sin_permiso" || !canReadAudit) {
      return;
    }

    let cancelled = false;
    async function ejecutarConsulta() {
      if (!cancelled) {
        await cargarAuditorias(filtrosAplicados);
      }
    }

    void ejecutarConsulta();
    return () => {
      cancelled = true;
    };
  }, [authChecked, modoVista, canReadAudit, filtrosAplicados, cargarAuditorias]);

  const aplicarFiltros = (nextFiltros) => {
    setFiltrosAplicados(nextFiltros);
    const qs = buildQueryFromFilters(nextFiltros);
    router.replace(qs ? `/auditorias?${qs}` : "/auditorias", { scroll: false });
  };

  const manejarBuscar = (e) => {
    e.preventDefault();
    aplicarFiltros({
      tableName: filtroModule,
      action: filtroAction,
      userId: filtroUsuarioId.trim(),
      recordId: filtroRegistroId.trim(),
      fromDate: fechaDesde,
      toDate: fechaHasta,
      page: 1,
      pageSize,
    });
  };

  const limpiarFiltros = () => {
    setFiltroModule("");
    setFiltroAction("");
    setFiltroUsuarioId("");
    setFiltroRegistroId("");
    setFechaDesde("");
    setFechaHasta("");
    aplicarFiltros({
      tableName: "",
      action: "",
      userId: "",
      recordId: "",
      fromDate: "",
      toDate: "",
      page: 1,
      pageSize,
    });
  };

  const cambiarPagina = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    aplicarFiltros({
      ...filtrosAplicados,
      page: nextPage,
      pageSize,
    });
  };

  const cambiarTamanoPagina = (nextSize) => {
    aplicarFiltros({
      ...filtrosAplicados,
      page: 1,
      pageSize: nextSize,
    });
  };

  const abrirDetalle = async (reg) => {
    setErrorDetalle("");
    setRegistroSeleccionado(reg);
    setCargandoDetalle(true);

    try {
      const detalleActualizado = await obtenerRegistro(reg.id);
      setRegistroSeleccionado(detalleActualizado);
    } catch (err) {
      const serviceErr = toServiceError(err);
      setErrorDetalle(serviceErr.message);
    } finally {
      setCargandoDetalle(false);
    }
  };

  const copiarIdRegistro = async (id) => {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(String(id));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  const mostrarSinPermiso = modoVista === "sin_permiso" || (authChecked && !canReadAudit);
  const mostrarCargando = !authChecked || (cargando && canReadAudit && modoVista !== "sin_permiso");

  const oldObj =
    registroSeleccionado?.oldValuesParsed?.kind === "object"
      ? registroSeleccionado.oldValuesParsed.data
      : null;
  const newObj =
    registroSeleccionado?.newValuesParsed?.kind === "object"
      ? registroSeleccionado.newValuesParsed.data
      : null;

  const camposComparacion = registroSeleccionado
    ? Array.from(
        new Set([
          ...(oldObj ? Object.keys(oldObj) : []),
          ...(newObj ? Object.keys(newObj) : []),
        ])
      )
    : [];

  return (
    <div className="w-full min-w-0 text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link
                href="/"
                className="hover:text-[var(--ui-text,#111111)] dark:hover:text-[#f2f0f5] underline"
              >
                Inicio
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link
                href="/menu_modulos"
                className="hover:text-[var(--ui-text,#111111)] dark:hover:text-[#f2f0f5] underline"
              >
                Elección
              </Link>
            </li>
            <li>/</li>
            <li className="text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] font-medium">
              Auditorías
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-center gap-2 text-xs bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] px-3 py-1.5 rounded-md border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] shadow-xs w-fit">
          <span className="text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">Vista:</span>
          <button
            type="button"
            disabled={!canReadAudit}
            onClick={() => setModoVista("normal")}
            className={`min-h-[44px] sm:min-h-0 px-2.5 py-1 sm:py-0.5 rounded transition ${
              modoVista === "normal" && canReadAudit
                ? "bg-[var(--ui-primary,#8c2e2e)] text-white font-medium"
                : "text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] hover:bg-[var(--ui-hover,#f5f3f0)] dark:hover:bg-[#2d2b32] disabled:opacity-40"
            }`}
          >
            Historial
          </button>
          <button
            type="button"
            onClick={() => setModoVista("sin_permiso")}
            className={`min-h-[44px] sm:min-h-0 px-2.5 py-1 sm:py-0.5 rounded transition ${
              mostrarSinPermiso
                ? "bg-[var(--ui-primary,#8c2e2e)] text-white font-medium"
                : "text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] hover:bg-[var(--ui-hover,#f5f3f0)] dark:hover:bg-[#2d2b32]"
            }`}
          >
            Sin permiso
          </button>
        </div>
      </div>

      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
          Bitácora de Auditorías
        </h1>
        <p className="text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1] mt-0.5">
          Consulta de solo lectura de movimientos del sistema, responsables y cambios de valores.
        </p>
      </div>

      {mostrarSinPermiso ? (
        <div className="max-w-md mx-auto my-12 sm:my-16 bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] rounded-xl p-6 sm:p-8 text-center shadow-sm">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[var(--ui-error-bg,#fdeceb)] dark:bg-[#3b1d1b] text-[var(--ui-accent,#8c2e2e)] dark:text-[#e8938f] flex items-center justify-center font-bold text-xl">
            !
          </div>
          <h2 className="text-lg font-semibold text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] mb-1">
            Sin permiso
          </h2>
          <p className="text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1] mb-6">
            {errorConsulta?.code === "forbidden"
              ? errorConsulta.message
              : "No tiene permiso (AUDIT:READ) para ver esta sección."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/menu_modulos")}
            className="min-h-[44px] px-4 py-2 bg-[var(--ui-primary,#8c2e2e)] text-white text-sm font-medium rounded-md hover:bg-[var(--ui-primary-hover,#732525)] transition"
          >
            Volver al menú de módulos
          </button>
        </div>
      ) : (
        <>
          <section className="bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] p-4 sm:p-5 rounded-xl border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] shadow-sm mb-6 min-w-0">
            <form
              onSubmit={manejarBuscar}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <label className="text-xs font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] min-w-0">
                Módulo
                <select
                  value={filtroModule}
                  onChange={(e) => setFiltroModule(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] sm:min-h-0 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-3 py-2 text-sm outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
                >
                  <option value="">Todos</option>
                  {Object.entries(DICCIONARIO_MODULOS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] min-w-0">
                Acción
                <select
                  value={filtroAction}
                  onChange={(e) => setFiltroAction(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] sm:min-h-0 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-3 py-2 text-sm outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
                >
                  <option value="">Todas</option>
                  {Object.entries(DICCIONARIO_ACCIONES).map(([value, { etiqueta }]) => (
                    <option key={value} value={value}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] min-w-0">
                ID de usuario
                <input
                  value={filtroUsuarioId}
                  onChange={(e) => setFiltroUsuarioId(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] sm:min-h-0 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-3 py-2 text-sm outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
                  placeholder="UUID o identificador"
                />
              </label>

              <label className="text-xs font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] min-w-0">
                ID de registro
                <input
                  value={filtroRegistroId}
                  onChange={(e) => setFiltroRegistroId(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] sm:min-h-0 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-3 py-2 text-sm outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
                  placeholder="Identificador del registro"
                />
              </label>

              <label className="text-xs font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] min-w-0">
                Desde
                <input
                  type="datetime-local"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] sm:min-h-0 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-3 py-2 text-sm outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
                />
              </label>

              <label className="text-xs font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da] min-w-0">
                Hasta
                <input
                  type="datetime-local"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] sm:min-h-0 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-3 py-2 text-sm outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
                />
              </label>

              <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-[var(--ui-primary,#8c2e2e)] text-white text-sm font-medium rounded-md hover:bg-[var(--ui-primary-hover,#732525)] transition"
                >
                  Buscar
                </button>
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-[var(--ui-chip,#ececec)] dark:bg-[#36343d] text-[var(--ui-chip-text,#4a4a4a)] dark:text-[#d8d5de] text-sm font-medium rounded-md hover:bg-[var(--ui-chip-hover,#dedede)] dark:hover:bg-[#43414b] transition"
                >
                  Limpiar
                </button>
              </div>
            </form>
          </section>

          <section className="bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] rounded-xl border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] shadow-sm overflow-hidden min-w-0">
            {mostrarCargando ? (
              <div className="p-10 text-center text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                Cargando auditorías…
              </div>
            ) : errorConsulta ? (
              <div className="p-10 text-center text-sm text-[var(--ui-error,#b42318)] dark:text-[#ff9087]">
                {errorConsulta.message || "No fue posible cargar las auditorías."}
              </div>
            ) : registros.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                Sin registros para los filtros elegidos
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--ui-border,#e4e2df)] dark:divide-[#3a3841] text-sm">
                  <thead className="bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-xs uppercase tracking-wide text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                    <tr>
                      <th className="px-4 py-3 text-left">Fecha</th>
                      <th className="px-4 py-3 text-left">Módulo</th>
                      <th className="px-4 py-3 text-left">Acción</th>
                      <th className="px-4 py-3 text-left">Usuario</th>
                      <th className="px-4 py-3 text-left">Registro</th>
                      <th className="px-4 py-3 text-right">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ui-row-line,#eeeceb)] dark:divide-[#2f2d35]">
                    {registros.map((registro) => {
                      const accion = DICCIONARIO_ACCIONES[registro.action] || {
                        etiqueta: registro.action || "—",
                        clase:
                          "bg-[var(--ui-chip,#ececec)] dark:bg-[#36343d] text-[var(--ui-chip-text,#4a4a4a)] dark:text-[#d8d5de] border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841]",
                      };
                      return (
                        <tr
                          key={registro.id}
                          className="hover:bg-[var(--ui-hover,#f5f3f0)] dark:hover:bg-[#2d2b32] transition-colors"
                        >
                          <td className="px-4 py-3 whitespace-nowrap text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
                            {registro.createdAtLocal ||
                              (registro.createdAt
                                ? new Date(registro.createdAt).toLocaleString("es-MX")
                                : "—")}
                          </td>
                          <td className="px-4 py-3 text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                            {DICCIONARIO_MODULOS[registro.tableName] || registro.tableName || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${accion.clase}`}
                            >
                              {accion.etiqueta}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
                            {registro.username || registro.userId || "Sistema"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                            {registro.recordId || "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => abrirDetalle(registro)}
                              className="min-h-[44px] sm:min-h-0 px-2 inline-flex items-center text-[var(--ui-accent,#8c2e2e)] dark:text-[#e8938f] hover:underline text-sm font-medium"
                            >
                              Ver
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {!mostrarCargando && !errorConsulta && registros.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] px-4 py-3 text-xs text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                <span>{total} registros</span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center">
                    Por página
                    <select
                      value={pageSize}
                      onChange={(e) => cambiarTamanoPagina(Number(e.target.value))}
                      className="ml-2 min-h-[44px] sm:min-h-0 rounded border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] px-2 py-1"
                    >
                      {[10, 20, 50, 100].map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => cambiarPagina(page - 1)}
                    className="min-h-[44px] sm:min-h-0 px-3 py-1 rounded border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] hover:bg-[var(--ui-hover,#f5f3f0)] dark:hover:bg-[#2d2b32] disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <span className="text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
                    Página {page} de {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => cambiarPagina(page + 1)}
                    className="min-h-[44px] sm:min-h-0 px-3 py-1 rounded border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] hover:bg-[var(--ui-hover,#f5f3f0)] dark:hover:bg-[#2d2b32] disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </section>

          {registroSeleccionado && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] shadow-xl">
                <div className="flex items-center justify-between border-b border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] px-5 py-4">
                  <h2 className="text-lg font-semibold text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                    Detalle del registro
                  </h2>
                  <button
                    type="button"
                    onClick={() => setRegistroSeleccionado(null)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1] hover:bg-[var(--ui-hover,#f5f3f0)] dark:hover:bg-[#2d2b32] hover:text-[var(--ui-text,#111111)] dark:hover:text-[#f2f0f5]"
                    aria-label="Cerrar detalle"
                  >
                    ×
                  </button>
                </div>
                <div className="p-5">
                  {cargandoDetalle ? (
                    <p className="text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                      Cargando detalle…
                    </p>
                  ) : errorDetalle ? (
                    <p className="text-sm text-[var(--ui-error,#b42318)] dark:text-[#ff9087]">
                      {errorDetalle}
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] px-4 py-2.5 text-xs text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
                        <div>
                          <span className="font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
                            Responsable:{" "}
                          </span>
                          {canViewPersonal && registroSeleccionado.userId ? (
                            <Link
                              href={`/personal/${encodeURIComponent(registroSeleccionado.userId)}`}
                              className="font-medium text-[var(--ui-accent,#8c2e2e)] dark:text-[#e8938f] hover:underline"
                            >
                              {registroSeleccionado.username || registroSeleccionado.userId}
                            </Link>
                          ) : (
                            <span className="text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                              {registroSeleccionado.username || registroSeleccionado.userId || "Sistema"}
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
                            ID Registro:{" "}
                          </span>
                          <span className="font-mono text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                            {registroSeleccionado.recordId || "—"}
                          </span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr className="text-left text-xs text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1] border-b border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841]">
                              <th className="px-3 py-2">Campo</th>
                              {registroSeleccionado.action !== "INSERT" && (
                                <th className="px-3 py-2">Antes</th>
                              )}
                              {registroSeleccionado.action !== "DELETE" && (
                                <th className="px-3 py-2">Después</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--ui-row-line,#eeeceb)] dark:divide-[#2f2d35]">
                            {camposComparacion.map((campo) => (
                              <tr key={campo}>
                                <td className="px-3 py-2 font-medium text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
                                  {getFieldLabel(campo)}
                                </td>
                                {registroSeleccionado.action !== "INSERT" && (
                                  <td className="px-3 py-2 text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                                    {formatFieldValue(
                                      campo,
                                      oldObj?.[campo],
                                      registroSeleccionado.tableName
                                    )}
                                  </td>
                                )}
                                {registroSeleccionado.action !== "DELETE" && (
                                  <td className="px-3 py-2 text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                                    {formatFieldValue(
                                      campo,
                                      newObj?.[campo],
                                      registroSeleccionado.tableName
                                    )}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {camposComparacion.length === 0 && (
                          <p className="text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1] mt-2">
                            Sin cambios de valores disponibles.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  {copiado && (
                    <p className="mt-3 text-xs text-[var(--ui-success-text,#1f5a37)] dark:text-[#c1e9d1]">
                      ID copiado
                    </p>
                  )}
                  {registroSeleccionado.recordId && (
                    <button
                      type="button"
                      onClick={() => copiarIdRegistro(registroSeleccionado.recordId)}
                      className="mt-4 min-h-[44px] sm:min-h-0 px-2 text-xs font-medium text-[var(--ui-accent,#8c2e2e)] dark:text-[#e8938f] hover:underline"
                    >
                      Copiar ID del registro
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AuditoriasPageInner() {
  const searchParams = useSearchParams();
  const filtrosIniciales = parseFiltersFromParams(searchParams);
  const queryKey = searchParams.toString();

  return <AuditoriasContenido key={queryKey} filtrosIniciales={filtrosIniciales} />;
}

export default function AuditoriasPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh] flex items-center justify-center text-sm text-[var(--ui-muted,#6f6f6f)] dark:text-[#a8a4b1]">
          Cargando…
        </div>
      }
    >
      <AuditoriasPageInner />
    </Suspense>
  );
}
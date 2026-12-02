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
    clase: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  UPDATE: {
    etiqueta: "Edición",
    clase: "bg-amber-50 text-amber-700 border-amber-200",
  },
  DELETE: {
    etiqueta: "Baja",
    clase: "bg-red-50 text-red-700 border-red-200",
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

  const [modoVista, setModoVista] = useState("normal"); // "normal" | "sin_permiso"
  const [authChecked, setAuthChecked] = useState(false);
  const [canReadAudit, setCanReadAudit] = useState(true);
  const [canViewPersonal, setCanViewPersonal] = useState(false);

  const [registroSeleccionado, setRegistroSeleccionado] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");
  const [copiado, setCopiado] = useState(false);

  // Campos del formulario de filtros
  const [filtroModule, setFiltroModule] = useState(filtrosIniciales.tableName);
  const [filtroAction, setFiltroAction] = useState(filtrosIniciales.action);
  const [filtroUsuarioId, setFiltroUsuarioId] = useState(filtrosIniciales.userId);
  const [filtroRegistroId, setFiltroRegistroId] = useState(filtrosIniciales.recordId);
  const [fechaDesde, setFechaDesde] = useState(filtrosIniciales.fromDate);
  const [fechaHasta, setFechaHasta] = useState(filtrosIniciales.toDate);

  // Filtros activos enviados al backend
  const [filtrosAplicados, setFiltrosAplicados] = useState(filtrosIniciales);

  // Datos y estados de consulta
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
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Barra de navegación superior */}
      <header
        style={{ backgroundColor: "#8C2E2E" }}
        className="text-white border-b border-[#732525] px-6 sm:px-8 py-3 flex items-center justify-between"
      >
        <nav className="flex items-center space-x-6 sm:space-x-8 text-sm font-medium">
          <Link href="/menu_modulos" className="text-red-100 hover:text-white transition">
            Inicio
          </Link>
          {canReadAudit && (
            <span className="text-white font-semibold border-b-2 border-white pb-1">
              Auditorías
            </span>
          )}
        </nav>
        <button
          type="button"
          onClick={() => router.push("/menu_modulos")}
          className="px-3 py-1 bg-[#732525] text-white text-xs rounded-md hover:bg-black/30"
        >
          Volver al menú
        </button>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
        {/* Migas de pan + Selector rápido de prueba para QA */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <nav aria-label="Breadcrumb" className="text-xs text-gray-400">
            <ol className="flex items-center space-x-1.5">
              <li>
                <Link href="/" className="hover:text-gray-600 underline">Inicio</Link>
              </li>
              <li>/</li>
              <li>
                <Link href="/menu_modulos" className="hover:text-gray-600 underline">Elección</Link>
              </li>
              <li>/</li>
              <li className="text-gray-500 font-medium">Auditorías</li>
            </ol>
          </nav>

          {/* Interruptor auxiliar para probar la pantalla de acceso restringido */}
          <div className="flex items-center gap-2 text-xs bg-white px-3 py-1.5 rounded-md border border-gray-200 shadow-xs">
            <span className="text-gray-500">Vista:</span>
            <button
              type="button"
              disabled={!canReadAudit}
              onClick={() => setModoVista("normal")}
              className={`px-2 py-0.5 rounded ${
                modoVista === "normal" && canReadAudit
                  ? "bg-gray-800 text-white font-medium"
                  : "text-gray-600 hover:bg-gray-100 disabled:opacity-40"
              }`}
            >
              Historial
            </button>
            <button
              type="button"
              onClick={() => setModoVista("sin_permiso")}
              className={`px-2 py-0.5 rounded ${
                mostrarSinPermiso
                  ? "bg-gray-800 text-white font-medium"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Sin permiso
            </button>
          </div>
        </div>

        {/* Título de la pantalla */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Bitácora de Auditorías</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Consulta de solo lectura de movimientos del sistema, responsables y cambios de valores.
          </p>
        </div>

        {/* ESTADO DE ACCESO RESTRINGIDO */}
        {mostrarSinPermiso ? (
          <div className="max-w-md mx-auto my-16 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 text-[#8C2E2E] flex items-center justify-center font-bold text-xl">
              !
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Sin permiso</h2>
            <p className="text-sm text-gray-600 mb-6">
              {errorConsulta?.code === "forbidden"
                ? errorConsulta.message
                : "No tiene permiso (AUDIT:READ) para ver esta sección."}
            </p>
            <button
              type="button"
              onClick={() => router.push("/menu_modulos")}
              className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
            >
              Volver al menú de módulos
            </button>
          </div>
        ) : (
          <>
            {/* BARRA DE FILTROS */}
            <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm mb-6">
              <form
                onSubmit={manejarBuscar}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                <label className="text-xs font-medium text-gray-600">
                  Módulo
                  <select
                    value={filtroModule}
                    onChange={(e) => setFiltroModule(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">Todos</option>
                    {Object.entries(DICCIONARIO_MODULOS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-medium text-gray-600">
                  Acción
                  <select
                    value={filtroAction}
                    onChange={(e) => setFiltroAction(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">Todas</option>
                    {Object.entries(DICCIONARIO_ACCIONES).map(([value, { etiqueta }]) => (
                      <option key={value} value={value}>{etiqueta}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-medium text-gray-600">
                  ID de usuario
                  <input
                    value={filtroUsuarioId}
                    onChange={(e) => setFiltroUsuarioId(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder="UUID o identificador"
                  />
                </label>

                <label className="text-xs font-medium text-gray-600">
                  ID de registro
                  <input
                    value={filtroRegistroId}
                    onChange={(e) => setFiltroRegistroId(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Identificador del registro"
                  />
                </label>

                <label className="text-xs font-medium text-gray-600">
                  Desde
                  <input
                    type="datetime-local"
                    value={fechaDesde}
                    onChange={(e) => setFechaDesde(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </label>

                <label className="text-xs font-medium text-gray-600">
                  Hasta
                  <input
                    type="datetime-local"
                    value={fechaHasta}
                    onChange={(e) => setFechaHasta(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </label>

                <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
                  >
                    Buscar
                  </button>
                  <button
                    type="button"
                    onClick={limpiarFiltros}
                    className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200"
                  >
                    Limpiar
                  </button>
                </div>
              </form>
            </section>

            {/* LISTADO */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              {mostrarCargando ? (
                <div className="p-10 text-center text-sm text-gray-500">Cargando auditorías…</div>
              ) : errorConsulta ? (
                <div className="p-10 text-center text-sm text-red-600">
                  {errorConsulta.message || "No fue posible cargar las auditorías."}
                </div>
              ) : registros.length === 0 ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  Sin registros para los filtros elegidos
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-4 py-3 text-left">Fecha</th>
                        <th className="px-4 py-3 text-left">Módulo</th>
                        <th className="px-4 py-3 text-left">Acción</th>
                        <th className="px-4 py-3 text-left">Usuario</th>
                        <th className="px-4 py-3 text-left">Registro</th>
                        <th className="px-4 py-3 text-right">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {registros.map((registro) => {
                        const accion = DICCIONARIO_ACCIONES[registro.action] || {
                          etiqueta: registro.action || "—",
                          clase: "bg-gray-50 text-gray-700 border-gray-200",
                        };
                        return (
                          <tr key={registro.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 whitespace-nowrap">
                              {registro.createdAtLocal ||
                                (registro.createdAt
                                  ? new Date(registro.createdAt).toLocaleString("es-MX")
                                  : "—")}
                            </td>
                            <td className="px-4 py-3">
                              {DICCIONARIO_MODULOS[registro.tableName] || registro.tableName || "—"}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${accion.clase}`}>
                                {accion.etiqueta}
                              </span>
                            </td>
                            <td className="px-4 py-3">{registro.username || registro.userId || "Sistema"}</td>
                            <td className="px-4 py-3 font-mono text-xs">{registro.recordId || "—"}</td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => abrirDetalle(registro)}
                                className="text-[#8C2E2E] hover:underline text-sm"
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
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-gray-200 px-4 py-3 text-xs text-gray-600">
                  <span>{total} registros</span>
                  <div className="flex items-center gap-2">
                    <label>
                      Por página
                      <select
                        value={pageSize}
                        onChange={(e) => cambiarTamanoPagina(Number(e.target.value))}
                        className="ml-2 rounded border border-gray-300 px-2 py-1"
                      >
                        {[10, 20, 50, 100].map((size) => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => cambiarPagina(page - 1)}
                      className="px-2 py-1 rounded border border-gray-300 disabled:opacity-40"
                    >
                      Anterior
                    </button>
                    <span>Página {page} de {totalPages}</span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => cambiarPagina(page + 1)}
                      className="px-2 py-1 rounded border border-gray-300 disabled:opacity-40"
                    >
                      Siguiente
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* DETALLE */}
            {registroSeleccionado && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
                    <h2 className="text-lg font-semibold text-gray-900">Detalle del registro</h2>
                    <button
                      type="button"
                      onClick={() => setRegistroSeleccionado(null)}
                      className="text-gray-500 hover:text-gray-800"
                      aria-label="Cerrar detalle"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-5">
                    {cargandoDetalle ? (
                      <p className="text-sm text-gray-500">Cargando detalle…</p>
                    ) : errorDetalle ? (
                      <p className="text-sm text-red-600">{errorDetalle}</p>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-4 py-2.5 text-xs text-gray-600">
                          <div>
                            <span className="font-medium text-gray-700">Responsable: </span>
                            {canViewPersonal && registroSeleccionado.userId ? (
                              <Link
                                href={`/personal/${encodeURIComponent(registroSeleccionado.userId)}`}
                                className="font-medium text-[#8C2E2E] hover:underline"
                              >
                                {registroSeleccionado.username || registroSeleccionado.userId}
                              </Link>
                            ) : (
                              <span>{registroSeleccionado.username || registroSeleccionado.userId || "Sistema"}</span>
                            )}
                          </div>
                          <div>
                            <span className="font-medium text-gray-700">ID Registro: </span>
                            <span className="font-mono">{registroSeleccionado.recordId || "—"}</span>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="text-left text-xs text-gray-500">
                                <th className="px-3 py-2">Campo</th>
                                {registroSeleccionado.action !== "INSERT" && (
                                  <th className="px-3 py-2">Antes</th>
                                )}
                                {registroSeleccionado.action !== "DELETE" && (
                                  <th className="px-3 py-2">Después</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {camposComparacion.map((campo) => (
                                <tr key={campo}>
                                  <td className="px-3 py-2 font-medium text-gray-700">
                                    {getFieldLabel(campo)}
                                  </td>
                                  {registroSeleccionado.action !== "INSERT" && (
                                    <td className="px-3 py-2">
                                      {formatFieldValue(
                                        campo,
                                        oldObj?.[campo],
                                        registroSeleccionado.tableName
                                      )}
                                    </td>
                                  )}
                                  {registroSeleccionado.action !== "DELETE" && (
                                    <td className="px-3 py-2">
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
                            <p className="text-sm text-gray-500">Sin cambios de valores disponibles.</p>
                          )}
                        </div>
                      </div>
                    )}
                    {copiado && <p className="mt-3 text-xs text-emerald-600">ID copiado</p>}
                    {registroSeleccionado.recordId && (
                      <button
                        type="button"
                        onClick={() => copiarIdRegistro(registroSeleccionado.recordId)}
                        className="mt-4 text-xs text-[#8C2E2E] hover:underline"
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
      </main>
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
    <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA]" />}>
      <AuditoriasPageInner />
    </Suspense>
  );
}
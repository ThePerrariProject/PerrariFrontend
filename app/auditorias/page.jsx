"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/* ============================================================================
 * 1. DICCIONARIOS Y TRADUCCIONES (Frontend)
 * ============================================================================ */
const DICCIONARIO_MODULOS = {
  vehicles: "Vehículos",
  sales: "Ventas",
  user_roles: "Roles y Usuarios",
  clients: "Clientes",
  inventory: "Inventario",
  payments: "Pagos y Facturación",
};

const DICCIONARIO_ACCIONES = {
  INSERT: { etiqueta: "Creación", clase: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  UPDATE: { etiqueta: "Modificación", clase: "bg-amber-50 text-amber-700 border-amber-200" },
  DELETE: { etiqueta: "Eliminación", clase: "bg-red-50 text-red-700 border-red-200" },
};

const DICCIONARIO_CAMPOS = {
  price: "Precio",
  status: "Estado",
  role: "Rol",
  email: "Correo electrónico",
  full_name: "Nombre completo",
  vin: "Número de serie (VIN)",
  model: "Modelo",
  year: "Año",
  total_amount: "Monto total",
  notes: "Observaciones",
};

/* ============================================================================
 * 2. DATOS DE PRUEBA Y CAPA DE DATOS AISLADA
 * Reemplaza el cuerpo de esta función cuando conectes el backend real.
 * ============================================================================ */
const DATOS_AUDITORIAS_MOCK = [
  {
    id: "AUD-1030",
    recordId: "VEH-9042",
    tableName: "vehicles",
    action: "UPDATE",
    oldValues: { price: "$1,450,000.00 MXN", status: "Disponible" },
    newValues: { price: "$1,390,000.00 MXN", status: "Apartado" },
    userName: "Carlos Mendoza",
    ipAddress: "189.203.44.12",
    createdAt: "2026-11-16T22:45:10Z",
  },
  {
    id: "AUD-1029",
    recordId: "SAL-4410",
    tableName: "sales",
    action: "UPDATE",
    oldValues: { status: "En proceso", notes: "Pago inicial recibido" },
    newValues: { status: "Cancelada", notes: "Cancelación solicitada por cliente" },
    userName: "Sofía Ramírez",
    ipAddress: "187.190.12.88",
    createdAt: "2026-11-16T20:15:00Z",
  },
  {
    id: "AUD-1028",
    recordId: "USR-19",
    tableName: "user_roles",
    action: "UPDATE",
    oldValues: { role: "Vendedor Jr", status: "Activo" },
    newValues: { role: "Auditor Interno", status: "Activo" },
    userName: "Sofía Ramírez",
    ipAddress: "187.190.12.88",
    createdAt: "2026-11-16T18:05:33Z",
  },
  {
    id: "AUD-1027",
    recordId: "CLI-8821",
    tableName: "clients",
    action: "INSERT",
    oldValues: null,
    newValues: { full_name: "Grupo Industrial del Norte S.A.", email: "compras@ginorte.mx", phone: "871-712-9900" },
    userName: "Luis Herrera",
    ipAddress: "201.144.89.102",
    createdAt: "2026-11-16T16:40:12Z",
  },
  {
    id: "AUD-1026",
    recordId: "VEH-8810",
    tableName: "vehicles",
    action: "DELETE",
    oldValues: { vin: "ZFF79ALA0H0229182", model: "488 GTB", price: "$4,800,000.00 MXN" },
    newValues: null,
    userName: "Sofía Ramírez",
    ipAddress: "187.190.12.88",
    createdAt: "2026-11-16T14:20:05Z",
  },
];

function obtenerAuditorias(filtros = {}) {
  let resultado = [...DATOS_AUDITORIAS_MOCK];

  if (filtros.module) {
    resultado = resultado.filter((item) => item.tableName === filtros.module);
  }
  if (filtros.action) {
    resultado = resultado.filter((item) => item.action === filtros.action);
  }
  if (filtros.usuario) {
    resultado = resultado.filter((item) => item.userName.toLowerCase().includes(filtros.usuario.toLowerCase()));
  }

  return {
    items: resultado,
    total: resultado.length,
  };
}

/* ============================================================================
 * 3. COMPONENTE PRINCIPAL DE LA VISTA
 * ============================================================================ */
export default function AuditoriasPage() {
  const router = useRouter();

  // Estados visuales y de control
  const [modoVista, setModoVista] = useState("normal"); // "normal" | "sin_permiso"
  const [registroSeleccionado, setRegistroSeleccionado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  // Estados de filtros
  const [filtroModule, setFiltroModule] = useState("");
  const [filtroAction, setFiltroAction] = useState("");
  const [filtroUsuario, setFiltroUsuario] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const [filtrosAplicados, setFiltrosAplicados] = useState({});

  // Obtener datos a través de la función aislada
  const { items: registros, total } = obtenerAuditorias(filtrosAplicados);

  const manejarBuscar = (e) => {
    e.preventDefault();
    setFiltrosAplicados({
      module: filtroModule,
      action: filtroAction,
      usuario: filtroUsuario,
    });
  };

  const limpiarFiltros = () => {
    setFiltroModule("");
    setFiltroAction("");
    setFiltroUsuario("");
    setFechaDesde("");
    setFechaHasta("");
    setFiltrosAplicados({});
  };

  const copiarIdRegistro = (id) => {
    navigator.clipboard.writeText(id);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  // Formato de fecha en zona horaria local (México)
  const formatearFecha = (utcStr) => {
    try {
      return new Intl.DateTimeFormat("es-MX", {
        timeZone: "America/Mexico_City",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date(utcStr));
    } catch {
      return utcStr;
    }
  };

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
          <span className="text-white font-semibold border-b-2 border-white pb-1">
            Auditorías
          </span>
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
              onClick={() => setModoVista("normal")}
              className={`px-2 py-0.5 rounded ${modoVista === "normal" ? "bg-gray-800 text-white font-medium" : "text-gray-600 hover:bg-gray-100"}`}
            >
              Historial
            </button>
            <button
              type="button"
              onClick={() => setModoVista("sin_permiso")}
              className={`px-2 py-0.5 rounded ${modoVista === "sin_permiso" ? "bg-gray-800 text-white font-medium" : "text-gray-600 hover:bg-gray-100"}`}
            >
              Sin permiso
            </button>
          </div>
        </div>

        {/* Título de la pantalla */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Bitácora de Auditorías</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Consulta forense e inmutable de movimientos del sistema.
          </p>
        </div>

        {/* 3. ESTADO DE ACCESO RESTRINGIDO */}
        {modoVista === "sin_permiso" ? (
          <div className="max-w-md mx-auto my-16 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 text-[#8C2E2E] flex items-center justify-center font-bold text-xl">
              !
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Acceso restringido</h2>
            <p className="text-sm text-gray-600 mb-6">No tiene permiso para ver esta sección.</p>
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
            {/* 1. BARRA DE FILTROS */}
            <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm mb-6">
              <form onSubmit={manejarBuscar} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Fecha desde</label>
                  <input
                    type="date"
                    value={fechaDesde}
                    onChange={(e) => setFechaDesde(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Fecha hasta</label>
                  <input
                    type="date"
                    value={fechaHasta}
                    onChange={(e) => setFechaHasta(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Usuario</label>
                  <input
                    type="text"
                    placeholder="Nombre o ID"
                    value={filtroUsuario}
                    onChange={(e) => setFiltroUsuario(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Módulo</label>
                  <select
                    value={filtroModule}
                    onChange={(e) => setFiltroModule(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white"
                  >
                    <option value="">Todos los módulos</option>
                    {Object.entries(DICCIONARIO_MODULOS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Tipo de evento</label>
                  <select
                    value={filtroAction}
                    onChange={(e) => setFiltroAction(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white"
                  >
                    <option value="">Todos los eventos</option>
                    {Object.entries(DICCIONARIO_ACCIONES).map(([key, info]) => (
                      <option key={key} value={key}>{info.etiqueta}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 lg:col-span-5 flex justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={limpiarFiltros}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Limpiar filtros
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525]"
                  >
                    Buscar
                  </button>
                </div>
              </form>
            </section>

            {/* 1. TABLA DE HISTORIAL (Solo lectura) */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              {registros.length === 0 ? (
                <div className="p-12 text-center text-sm text-gray-500">
                  No hay registros con los filtros seleccionados.
                </div>
              ) : (
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                    <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Fecha y hora</th>
                        <th className="py-3 px-4 font-semibold">Usuario</th>
                        <th className="py-3 px-4 font-semibold">Módulo</th>
                        <th className="py-3 px-4 font-semibold">Acción</th>
                        <th className="py-3 px-4 font-semibold">Registro afectado</th>
                        <th className="py-3 px-4 font-semibold">Dirección IP</th>
                        <th className="py-3 px-4 font-semibold text-right">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {registros.map((reg) => {
                        const accionInfo = DICCIONARIO_ACCIONES[reg.action] || {
                          etiqueta: reg.action,
                          clase: "bg-gray-100 text-gray-800 border-gray-300",
                        };

                        return (
                          <tr key={reg.id} className="hover:bg-gray-50/80">
                            <td className="py-3 px-4 font-mono text-xs text-gray-700">
                              {formatearFecha(reg.createdAt)}
                            </td>
                            <td className="py-3 px-4 font-medium text-gray-900">{reg.userName}</td>
                            <td className="py-3 px-4 text-gray-700">
                              {DICCIONARIO_MODULOS[reg.tableName] || reg.tableName}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${accionInfo.clase}`}>
                                {accionInfo.etiqueta}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-gray-700">{reg.recordId}</td>
                            <td className="py-3 px-4 font-mono text-xs text-gray-600">{reg.ipAddress}</td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setRegistroSeleccionado(reg)}
                                className="px-3 py-1.5 text-xs font-medium text-[#8C2E2E] bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
                              >
                                Ver detalle
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Paginación */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
                <span>Mostrando {registros.length} de {total} registros</span>
                <div className="flex gap-2">
                  <button type="button" disabled className="px-3 py-1 bg-white border border-gray-300 rounded opacity-50 cursor-not-allowed">
                    Anterior
                  </button>
                  <button type="button" disabled className="px-3 py-1 bg-white border border-gray-300 rounded opacity-50 cursor-not-allowed">
                    Siguiente
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* ============================================================================
       * 2. VISTA DE DETALLE (MODAL)
       * ============================================================================ */}
      {registroSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setRegistroSeleccionado(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Detalle del registro de auditoría ({registroSeleccionado.id})
              </h2>
              <button
                type="button"
                onClick={() => setRegistroSeleccionado(null)}
                className="text-sm text-gray-500 hover:text-gray-800"
              >
                Cerrar
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Datos Generales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm">
                <div>
                  <span className="block text-xs text-gray-500">Fecha y hora</span>
                  <span className="font-medium">{formatearFecha(registroSeleccionado.createdAt)}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Usuario</span>
                  <span className="font-medium">{registroSeleccionado.userName}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Módulo</span>
                  <span className="font-medium">{DICCIONARIO_MODULOS[registroSeleccionado.tableName]}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Acción</span>
                  <span className="font-medium">{DICCIONARIO_ACCIONES[registroSeleccionado.action]?.etiqueta}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Dirección IP</span>
                  <span className="font-mono">{registroSeleccionado.ipAddress}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Registro afectado</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-medium">{registroSeleccionado.recordId}</span>
                    <button
                      type="button"
                      onClick={() => copiarIdRegistro(registroSeleccionado.recordId)}
                      className="px-2 py-0.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-100"
                    >
                      {copiado ? "Copiado" : "Copiar ID"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Comparación de Valores */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">
                  {registroSeleccionado.action === "INSERT" && "Valores registrados (Creación)"}
                  {registroSeleccionado.action === "DELETE" && "Valores previos (Eliminación)"}
                  {registroSeleccionado.action === "UPDATE" && "Comparación de cambios"}
                </h3>

                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-sm table-fixed">
                    <thead className="bg-gray-100 text-xs uppercase text-gray-700">
                      <tr>
                        <th className="py-2.5 px-4 border-b">Campo</th>
                        {registroSeleccionado.action !== "INSERT" && (
                          <th className="py-2.5 px-4 border-b">Valor anterior</th>
                        )}
                        {registroSeleccionado.action !== "DELETE" && (
                          <th className="py-2.5 px-4 border-b">Valor nuevo</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {Array.from(
                        new Set([
                          ...Object.keys(registroSeleccionado.oldValues || {}),
                          ...Object.keys(registroSeleccionado.newValues || {}),
                        ])
                      ).map((campo) => {
                        const ant = String(registroSeleccionado.oldValues?.[campo] ?? "—");
                        const nvo = String(registroSeleccionado.newValues?.[campo] ?? "—");
                        const modificado = registroSeleccionado.action === "UPDATE" && ant !== nvo;

                        return (
                          <tr key={campo} className={modificado ? "bg-amber-50" : "bg-white"}>
                            <td className="py-2.5 px-4 font-medium break-words">
                              {DICCIONARIO_CAMPOS[campo] || campo}
                              {modificado && (
                                <span className="ml-2 text-[10px] bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded font-semibold">
                                  Modificado
                                </span>
                              )}
                            </td>
                            {registroSeleccionado.action !== "INSERT" && (
                              <td className="py-2.5 px-4 text-gray-600 break-words">{ant}</td>
                            )}
                            {registroSeleccionado.action !== "DELETE" && (
                              <td className={`py-2.5 px-4 break-words ${modificado ? "font-semibold text-gray-900" : ""}`}>
                                {nvo}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setRegistroSeleccionado(null)}
                className="px-4 py-1.5 bg-[#8C2E2E] text-white text-sm rounded-md hover:bg-[#732525]"
              >
                Cerrar detalle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
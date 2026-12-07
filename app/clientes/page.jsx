"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ClientesLayout from "./_components/ClientesLayout";
import {
  listarClientes,
  darDeBajaCliente,
  ServiceError,
} from "./_lib/clientes-service";
import {
  CLIENT_TYPE_LABELS,
  CREDIT_STATUS_LABELS,
  formatLocalDateTime,
} from "./_lib/dictionaries";

const CREDIT_BADGE_STYLES = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SUSPENDED: "bg-amber-50 text-amber-800 border-amber-200",
  DELINQUENT: "bg-red-50 text-red-700 border-red-200",
};

const TYPE_BADGE_STYLES = {
  INDIVIDUAL: "bg-slate-100 text-slate-700 border-slate-200",
  CORPORATE: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

export default function ClientesPage() {
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [busquedaDebounced, setBusquedaDebounced] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("ALL");
  const [creditoFiltro, setCreditoFiltro] = useState("ALL");
  const [pagina, setPagina] = useState(1);
  const [recargaTrigger, setRecargaTrigger] = useState(0);

  const [datos, setDatos] = useState({
    items: [],
    total: 0,
    totalCount: 0,
    page: 1,
    pageSize: 8,
    totalPages: 1,
  });
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [avisoExito, setAvisoExito] = useState("");
  const [eliminandoId, setEliminandoId] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const estado = params.get("exito");
    if (estado !== "creado" && estado !== "actualizado") return;

    let cancelado = false;
    queueMicrotask(() => {
      if (cancelado) return;
      if (estado === "creado") {
        setAvisoExito("Cliente registrado correctamente en el expediente.");
      } else if (estado === "actualizado") {
        setAvisoExito("Los datos del cliente se actualizaron correctamente.");
      }
      router.replace("/clientes", { scroll: false });
    });

    return () => {
      cancelado = true;
    };
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaDebounced(busqueda);
      setPagina(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [busqueda]);

  useEffect(() => {
    let cancelado = false;

    listarClientes({
      search: busquedaDebounced,
      clientType: tipoFiltro,
      creditStatus: creditoFiltro,
      page: pagina,
      pageSize: 8,
    })
      .then((respuesta) => {
        if (cancelado) return;
        setDatos(respuesta);
        setErrorCarga("");
        if (respuesta.items.length > 0) {
          setClienteSeleccionado((prev) =>
            prev && respuesta.items.some((i) => i.id === prev.id)
              ? respuesta.items.find((i) => i.id === prev.id)
              : respuesta.items[0],
          );
        } else {
          setClienteSeleccionado(null);
        }
      })
      .catch((err) => {
        if (cancelado) return;
        if (err instanceof ServiceError) {
          setErrorCarga(err.message);
        } else {
          setErrorCarga("Error al obtener el listado de clientes.");
        }
      })
      .finally(() => {
        if (!cancelado) {
          setCargando(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [busquedaDebounced, tipoFiltro, creditoFiltro, pagina, recargaTrigger]);

  const cargarClientes = useCallback(() => {
    setCargando(true);
    setErrorCarga("");
    setRecargaTrigger((n) => n + 1);
  }, []);

  const formatearTelefono = (tel) => {
    if (!tel) return "—";
    const digits = tel.replace(/\D/g, "");
    if (digits.length !== 10) return tel;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  };

  const puedeCrear = permisos.includes("CLIENTS:CREATE");
  const puedeEditar = permisos.includes("CLIENTS:UPDATE");
  const puedeEliminar = permisos.includes("CLIENTS:DELETE");

  const handleDarDeBaja = async (cliente) => {
    if (!cliente) return;
    const confirmado = window.confirm(
      `¿Confirmas dar de baja al cliente "${cliente.fullName}"?`,
    );
    if (!confirmado) return;

    setEliminandoId(cliente.id);
    setErrorCarga("");
    try {
      await darDeBajaCliente(cliente.id);
      setAvisoExito(`El cliente "${cliente.fullName}" fue dado de baja.`);
      cargarClientes();
    } catch (err) {
      if (err instanceof ServiceError) {
        setErrorCarga(err.message);
      } else {
        setErrorCarga("No fue posible dar de baja al cliente.");
      }
    } finally {
      setEliminandoId("");
    }
  };

  const paginaActual = datos.page ?? 1;
  const totalPaginas = Math.max(1, datos.totalPages ?? 1);
  const totalRegistros = datos.totalCount ?? datos.total ?? 0;

  return (
    <ClientesLayout migas={["Listado"]} onPermisosChange={setPermisos}>
      {/* Encabezado, contador y botón Crear */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Clientes</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Expediente único de datos fiscales, contacto e historial de compras.
            </p>
          </div>
          {!cargando && !errorCarga && (
            <span className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-600 shadow-xs shrink-0">
              Total clientes: <strong className="text-gray-900 font-bold">{totalRegistros}</strong>
            </span>
          )}
        </div>

        {puedeCrear && (
          <Link
            href="/clientes/nuevo"
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525] shadow-xs transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8C2E2E] shrink-0"
          >
            + Nuevo cliente
          </Link>
        )}
      </div>

      {/* Aviso de éxito */}
      {avisoExito && (
        <div
          role="status"
          className="mb-5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between gap-3"
        >
          <span>{avisoExito}</span>
          <button
            type="button"
            onClick={() => setAvisoExito("")}
            className="min-h-[44px] sm:min-h-0 px-2 text-xs font-semibold text-emerald-700 hover:underline shrink-0"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Buscador y filtros */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="relative flex-1 w-full lg:max-w-md">
          <label htmlFor="buscador-clientes" className="sr-only">
            Buscar cliente por nombre o RFC
          </label>
          <input
            id="buscador-clientes"
            type="search"
            placeholder="Buscar por nombre o RFC..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full min-h-[44px] sm:min-h-[38px] border border-gray-300 rounded-md pl-3.5 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
          />
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          <div className="w-full sm:w-auto">
            <label htmlFor="filtro-tipo-cliente" className="sr-only">
              Filtrar por tipo de cliente
            </label>
            <select
              id="filtro-tipo-cliente"
              value={tipoFiltro}
              onChange={(e) => {
                setTipoFiltro(e.target.value);
                setPagina(1);
              }}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] border border-gray-300 rounded-md px-3 py-2 text-xs sm:text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
            >
              <option value="ALL">Todos los tipos</option>
              <option value="INDIVIDUAL">{CLIENT_TYPE_LABELS.INDIVIDUAL}</option>
              <option value="CORPORATE">{CLIENT_TYPE_LABELS.CORPORATE}</option>
            </select>
          </div>

          <div className="w-full sm:w-auto">
            <label htmlFor="filtro-estatus-credito" className="sr-only">
              Filtrar por estatus crediticio
            </label>
            <select
              id="filtro-estatus-credito"
              value={creditoFiltro}
              onChange={(e) => {
                setCreditoFiltro(e.target.value);
                setPagina(1);
              }}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] border border-gray-300 rounded-md px-3 py-2 text-xs sm:text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
            >
              <option value="ALL">Todo estatus crediticio</option>
              <option value="ACTIVE">{CREDIT_STATUS_LABELS.ACTIVE}</option>
              <option value="SUSPENDED">{CREDIT_STATUS_LABELS.SUSPENDED}</option>
              <option value="DELINQUENT">{CREDIT_STATUS_LABELS.DELINQUENT}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Distribución de 2 columnas */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Columna izquierda (2/3): Tabla principal */}
        <div className="xl:col-span-2 min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {cargando ? (
            <div role="status" className="p-12 text-center">
              <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
              <p className="text-sm text-gray-500">Cargando clientes...</p>
            </div>
          ) : errorCarga ? (
            <div role="alert" className="p-12 text-center max-w-md mx-auto">
              <p className="text-sm font-semibold text-red-700 mb-1">No se pudo cargar el listado</p>
              <p className="text-xs text-gray-600 mb-4">{errorCarga}</p>
              <button
                type="button"
                onClick={cargarClientes}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-2 text-xs font-medium bg-[#8C2E2E] text-white rounded-md hover:bg-[#732525]"
              >
                Reintentar
              </button>
            </div>
          ) : datos.items.length === 0 ? (
            <div className="p-12 text-center max-w-md mx-auto">
              <h2 className="text-base font-semibold text-gray-900 mb-1">
                No se encontraron clientes
              </h2>
              <p className="text-sm text-gray-500 mb-5">
                {busqueda || tipoFiltro !== "ALL" || creditoFiltro !== "ALL"
                  ? "No hay coincidencias con los filtros actuales. Intenta con otro nombre, RFC o filtro."
                  : "Aún no hay clientes registrados en el sistema."}
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3">
                {(busqueda || tipoFiltro !== "ALL" || creditoFiltro !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusqueda("");
                      setBusquedaDebounced("");
                      setTipoFiltro("ALL");
                      setCreditoFiltro("ALL");
                      setPagina(1);
                    }}
                    className="min-h-[44px] sm:min-h-[36px] px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Limpiar filtros
                  </button>
                )}
                {puedeCrear && (
                  <Link
                    href="/clientes/nuevo"
                    className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525]"
                  >
                    Registrar nuevo cliente
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                  <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Nombre</th>
                      <th className="py-3 px-4 font-semibold">RFC</th>
                      <th className="py-3 px-4 font-semibold">Tipo</th>
                      <th className="py-3 px-4 font-semibold">Crédito</th>
                      <th className="py-3 px-4 font-semibold">Teléfono</th>
                      <th className="py-3 px-4 font-semibold">Correo</th>
                      <th className="py-3 px-4 font-semibold">Fecha de alta</th>
                      <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {datos.items.map((cliente) => {
                      const seleccionado = clienteSeleccionado?.id === cliente.id;
                      return (
                        <tr
                          key={cliente.id}
                          onClick={() => setClienteSeleccionado(cliente)}
                          className={`cursor-pointer transition ${
                            seleccionado ? "bg-red-50/40" : "hover:bg-gray-50/80"
                          }`}
                        >
                          <td className="py-3 px-4 font-medium text-gray-900">
                            <Link
                              href={`/clientes/${cliente.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:text-[#8C2E2E] hover:underline"
                            >
                              {cliente.fullName}
                            </Link>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-700">
                            {cliente.rfc}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full border font-medium ${
                                TYPE_BADGE_STYLES[cliente.clientType] ??
                                "bg-gray-100 text-gray-700 border-gray-200"
                              }`}
                            >
                              {CLIENT_TYPE_LABELS[cliente.clientType] ?? cliente.clientType}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full border font-medium ${
                                CREDIT_BADGE_STYLES[cliente.creditStatus] ??
                                "bg-gray-100 text-gray-700 border-gray-200"
                              }`}
                            >
                              {CREDIT_STATUS_LABELS[cliente.creditStatus] ?? cliente.creditStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-600">
                            {formatearTelefono(cliente.phone)}
                          </td>
                          <td className="py-3 px-4 text-gray-600">{cliente.email}</td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-600">
                            {formatLocalDateTime(cliente.createdAt)}
                          </td>
                          <td
                            className="py-3 px-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Link
                                href={`/clientes/${cliente.id}`}
                                className="min-h-[44px] sm:min-h-[30px] inline-flex items-center px-2.5 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                              >
                                Ver detalle
                              </Link>
                              {puedeEditar && (
                                <Link
                                  href={`/clientes/${cliente.id}/editar`}
                                  className="min-h-[44px] sm:min-h-[30px] inline-flex items-center px-2.5 py-1 text-xs font-medium text-[#8C2E2E] bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
                                >
                                  Editar
                                </Link>
                              )}
                              {puedeEliminar && cliente.isActive !== false && (
                                <button
                                  type="button"
                                  disabled={eliminandoId === cliente.id}
                                  onClick={() => handleDarDeBaja(cliente)}
                                  className="min-h-[44px] sm:min-h-[30px] inline-flex items-center px-2.5 py-1 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-50"
                                >
                                  {eliminandoId === cliente.id ? "Baja..." : "Dar de baja"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
                <span>
                  Página {paginaActual} de {totalPaginas} ({totalRegistros} registros)
                </span>
                <div className="flex w-full sm:w-auto gap-2">
                  <button
                    type="button"
                    disabled={paginaActual <= 1}
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                    className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[34px] px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={paginaActual >= totalPaginas}
                    onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                    className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[34px] px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Columna derecha (1/3): Panel de Detalles del cliente */}
        <aside
          aria-label="Vista rápida del cliente"
          className="min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-gray-100">
            <h2 className="text-base font-bold text-gray-900">Detalles del cliente</h2>
            {clienteSeleccionado && (
              <Link
                href={`/clientes/${clienteSeleccionado.id}`}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center text-xs font-medium text-[#8C2E2E] hover:underline shrink-0"
              >
                Abrir expediente
              </Link>
            )}
          </div>

          {!clienteSeleccionado ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              Selecciona un cliente de la tabla para ver su resumen fiscal y de crédito.
            </p>
          ) : (
            <div className="space-y-5 text-xs">
              <dl className="space-y-2.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Cliente</dt>
                  <dd className="font-semibold text-gray-900 text-right break-words">
                    {clienteSeleccionado.fullName}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Tipo</dt>
                  <dd className="font-medium text-gray-800 text-right">
                    {CLIENT_TYPE_LABELS[clienteSeleccionado.clientType] ??
                      clienteSeleccionado.clientType}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Estatus crediticio</dt>
                  <dd className="font-semibold text-gray-900 text-right">
                    {CREDIT_STATUS_LABELS[clienteSeleccionado.creditStatus] ??
                      clienteSeleccionado.creditStatus}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">RFC</dt>
                  <dd className="font-mono font-semibold text-gray-900 text-right">
                    {clienteSeleccionado.rfc}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Teléfono</dt>
                  <dd className="font-mono text-gray-800 text-right">
                    {formatearTelefono(clienteSeleccionado.phone)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Correo</dt>
                  <dd className="text-gray-800 break-all text-right">
                    {clienteSeleccionado.email}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Domicilio</dt>
                  <dd className="text-gray-800 text-right break-words">
                    {clienteSeleccionado.address || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500 shrink-0">Fecha de alta</dt>
                  <dd className="font-mono text-gray-800 text-right">
                    {formatLocalDateTime(clienteSeleccionado.createdAt)}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-gray-100">
                <h3 className="font-bold text-gray-900 mb-2">Historial de compras</h3>
                <p className="text-gray-500 bg-gray-50 p-3 rounded-md text-center">
                  Consulta el historial completo dentro del{" "}
                  <Link
                    href={`/clientes/${clienteSeleccionado.id}`}
                    className="text-[#8C2E2E] font-medium hover:underline"
                  >
                    expediente del cliente
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </ClientesLayout>
  );
}
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ClientesLayout from "./_components/ClientesLayout";
import { listarClientes } from "./_services/clientesService";

export default function ClientesPage() {
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [forzarError, setForzarError] = useState(false);

  const [datos, setDatos] = useState({ items: [], total: 0, pagina: 1, totalPaginas: 1 });
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [avisoExito, setAvisoExito] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const estado = params.get("exito");
    if (estado === "creado") {
      setAvisoExito("Cliente registrado correctamente en el expediente.");
    } else if (estado === "actualizado") {
      setAvisoExito("Los datos del cliente se actualizaron correctamente.");
    }
  }, []);

  const cargarClientes = useCallback(async () => {
    setCargando(true);
    setErrorCarga("");
    try {
      const respuesta = await listarClientes({
        busqueda,
        pagina,
        porPagina: 8,
        simularError: forzarError,
      });
      setDatos(respuesta);
      if (respuesta.items.length > 0) {
        setClienteSeleccionado((prev) =>
          prev && respuesta.items.some((i) => i.id === prev.id)
            ? respuesta.items.find((i) => i.id === prev.id)
            : respuesta.items[0]
        );
      } else {
        setClienteSeleccionado(null);
      }
    } catch (err) {
      setErrorCarga(err.message || "Error al obtener el listado de clientes.");
    } finally {
      setCargando(false);
    }
  }, [busqueda, pagina, forzarError]);

  useEffect(() => {
    cargarClientes();
  }, [cargarClientes]);

  const handleBusquedaChange = (e) => {
    setBusqueda(e.target.value);
    setPagina(1);
  };

  const formatearTelefono = (tel) => {
    if (!tel || tel.length !== 10) return tel;
    return `(${tel.slice(0, 3)}) ${tel.slice(3, 6)}-${tel.slice(6)}`;
  };

  const formatearMoneda = (monto) =>
    new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(monto);

  const puedeCrear = permisos.includes("CLIENTS:CREATE");
  const puedeEditar = permisos.includes("CLIENTS:UPDATE");

  return (
    <ClientesLayout migas={["Listado"]} onPermisosChange={setPermisos}>
      {/* Encabezado, contador y botón Crear */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Expediente único de datos fiscales, contacto e historial de compras.
            </p>
          </div>
          {!cargando && !errorCarga && (
            <span className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs text-gray-600 shadow-xs">
              Total clientes: <strong className="text-gray-900 font-bold">{datos.total}</strong>
            </span>
          )}
        </div>

        {puedeCrear && (
          <Link
            href="/clientes/nuevo"
            className="inline-flex items-center justify-center px-4 py-2.5 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525] shadow-xs transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8C2E2E]"
          >
            + Nuevo cliente
          </Link>
        )}
      </div>

      {/* Aviso de éxito */}
      {avisoExito && (
        <div
          role="status"
          className="mb-5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between"
        >
          <span>{avisoExito}</span>
          <button
            type="button"
            onClick={() => {
              setAvisoExito("");
              router.replace("/clientes");
            }}
            className="text-xs font-semibold text-emerald-700 hover:underline ml-4"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Buscador y control QA de error */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="buscador-clientes" className="sr-only">
            Buscar cliente por nombre o RFC
          </label>
          <input
            id="buscador-clientes"
            type="search"
            placeholder="Buscar por nombre o RFC (ej. VIGA840519)..."
            value={busqueda}
            onChange={handleBusquedaChange}
            className="w-full border border-gray-300 rounded-md pl-3.5 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-gray-500 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={forzarError}
            onChange={(e) => setForzarError(e.target.checked)}
            className="rounded border-gray-300 text-[#8C2E2E] focus:ring-[#8C2E2E]"
          />
          Simular error de red
        </label>
      </div>

      {/* Distribución de 2 columnas */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Columna izquierda (2/3): Tabla principal */}
        <div className="xl:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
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
                onClick={() => {
                  setForzarError(false);
                  cargarClientes();
                }}
                className="px-4 py-2 text-xs font-medium bg-[#8C2E2E] text-white rounded-md hover:bg-[#732525]"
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
                {busqueda
                  ? `No hay coincidencias para "${busqueda}". Intenta con otro nombre o RFC.`
                  : "Aún no hay clientes registrados en el sistema."}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Limpiar búsqueda
                  </button>
                )}
                {puedeCrear && (
                  <Link
                    href="/clientes/nuevo"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525]"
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
                              {cliente.nombre}
                            </Link>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-700">
                            {cliente.rfc}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-600">
                            {formatearTelefono(cliente.telefono)}
                          </td>
                          <td className="py-3 px-4 text-gray-600">{cliente.correo}</td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-600">
                            {cliente.fechaAlta}
                          </td>
                          <td
                            className="py-3 px-4 text-right space-x-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              href={`/clientes/${cliente.id}`}
                              className="inline-block px-2.5 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                            >
                              Ver detalle
                            </Link>
                            {puedeEditar && (
                              <Link
                                href={`/clientes/${cliente.id}/editar`}
                                className="inline-block px-2.5 py-1 text-xs font-medium text-[#8C2E2E] bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
                              >
                                Editar
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-600">
                <span>
                  Página {datos.pagina} de {datos.totalPaginas} ({datos.total} registros)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={datos.pagina <= 1}
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={datos.pagina >= datos.totalPaginas}
                    onClick={() => setPagina((p) => Math.min(datos.totalPaginas, p + 1))}
                    className="px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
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
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
        >
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
            <h2 className="text-base font-bold text-gray-900">Detalles del cliente</h2>
            {clienteSeleccionado && (
              <Link
                href={`/clientes/${clienteSeleccionado.id}`}
                className="text-xs font-medium text-[#8C2E2E] hover:underline"
              >
                Abrir expediente
              </Link>
            )}
          </div>

          {!clienteSeleccionado ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              Selecciona un cliente de la tabla para ver su resumen fiscal y compras.
            </p>
          ) : (
            <div className="space-y-5 text-xs">
              <dl className="space-y-2.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">Cliente</dt>
                  <dd className="font-semibold text-gray-900 text-right">{clienteSeleccionado.nombre}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">ID</dt>
                  <dd className="font-mono text-gray-800">{clienteSeleccionado.id}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">RFC</dt>
                  <dd className="font-mono font-semibold text-gray-900">{clienteSeleccionado.rfc}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">Teléfono</dt>
                  <dd className="font-mono text-gray-800">{formatearTelefono(clienteSeleccionado.telefono)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">Correo</dt>
                  <dd className="text-gray-800 break-all text-right">{clienteSeleccionado.correo}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">Fecha de alta</dt>
                  <dd className="font-mono text-gray-800">{clienteSeleccionado.fechaAlta}</dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-gray-100">
                <h3 className="font-bold text-gray-900 mb-2.5">Unidades compradas</h3>
                {clienteSeleccionado.compras.length === 0 ? (
                  <p className="text-gray-500 bg-gray-50 p-3 rounded-md text-center">
                    Sin compras registradas.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {clienteSeleccionado.compras.map((c) => (
                      <li
                        key={c.id}
                        className="p-2.5 rounded-md bg-gray-50 border border-gray-100 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-gray-900">{c.vehiculo}</p>
                          <p className="text-[11px] text-gray-500 font-mono">{c.fechaCompra}</p>
                        </div>
                        <span className="font-mono font-semibold text-gray-900">
                          {formatearMoneda(c.monto)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </ClientesLayout>
  );
}
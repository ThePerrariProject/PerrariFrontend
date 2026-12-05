"use client";

import React, { Suspense, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ClientesLayout from "../_components/ClientesLayout";
import {
  obtenerCliente,
  obtenerComprasDelCliente,
  actualizarEstatusCredito,
  darDeBajaCliente,
  ServiceError,
} from "../_lib/clientes-service";
import {
  CLIENT_TYPE_LABELS,
  CREDIT_STATUS_LABELS,
  formatLocalDateTime,
} from "../_lib/dictionaries";

const CREDIT_BADGE_STYLES = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SUSPENDED: "bg-amber-50 text-amber-800 border-amber-200",
  DELINQUENT: "bg-red-50 text-red-700 border-red-200",
};

const TYPE_BADGE_STYLES = {
  INDIVIDUAL: "bg-slate-100 text-slate-700 border-slate-200",
  CORPORATE: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

function formatearMoneda(monto) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(monto) || 0);
}

function FallbackDetalleCliente() {
  return (
    <ClientesLayout migas={["Expediente"]}>
      <div role="status" className="p-10 text-center">
        <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
        <p className="text-sm text-gray-500">Cargando expediente del cliente...</p>
      </div>
    </ClientesLayout>
  );
}

function DetalleClienteContenido() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [compras, setCompras] = useState({ available: true, items: [], message: "" });
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [recargaTrigger, setRecargaTrigger] = useState(0);

  const [nuevoEstatus, setNuevoEstatus] = useState("ACTIVE");
  const [actualizandoCredito, setActualizandoCredito] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState("");
  const [errorAccion, setErrorAccion] = useState("");

  useEffect(() => {
    let cancelado = false;

    if (!id) {
      Promise.resolve().then(() => {
        if (cancelado) return;
        setNoEncontrado(true);
        setCargando(false);
      });
      return () => {
        cancelado = true;
      };
    }

    Promise.all([obtenerCliente(id), obtenerComprasDelCliente(id)])
      .then(([dataCliente, dataCompras]) => {
        if (cancelado) return;
        setCliente(dataCliente);
        setNuevoEstatus(dataCliente.creditStatus ?? "ACTIVE");
        setCompras(dataCompras);
        setErrorCarga("");
        setNoEncontrado(false);
      })
      .catch((err) => {
        if (cancelado) return;
        if (err instanceof ServiceError) {
          if (err.kind === "not_found" || err.status === 404) {
            setNoEncontrado(true);
          } else {
            setErrorCarga(err.message);
          }
        } else {
          setErrorCarga("No fue posible cargar el expediente del cliente.");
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
  }, [id, recargaTrigger]);

  const cargarExpediente = useCallback(() => {
    setCargando(true);
    setErrorCarga("");
    setNoEncontrado(false);
    setRecargaTrigger((n) => n + 1);
  }, []);

  const puedeEditar = permisos.includes("CLIENTS:UPDATE");
  const puedeEliminar = permisos.includes("CLIENTS:DELETE");

  const handleActualizarCredito = async (e) => {
    e.preventDefault();
    if (!cliente) return;

    setActualizandoCredito(true);
    setErrorAccion("");
    setMensajeEstado("");

    try {
      const actualizado = await actualizarEstatusCredito(cliente.id, nuevoEstatus);
      setCliente(actualizado);
      setNuevoEstatus(actualizado.creditStatus);
      setMensajeEstado(
        `Estatus crediticio actualizado a "${CREDIT_STATUS_LABELS[actualizado.creditStatus] ?? actualizado.creditStatus}".`,
      );
    } catch (err) {
      if (err instanceof ServiceError) {
        setErrorAccion(err.message);
      } else {
        setErrorAccion("No fue posible actualizar el estatus crediticio.");
      }
    } finally {
      setActualizandoCredito(false);
    }
  };

  const handleDarDeBaja = async () => {
    if (!cliente) return;
    const confirmado = window.confirm(
      `¿Confirmas dar de baja al cliente "${cliente.fullName}"?`,
    );
    if (!confirmado) return;

    setEliminando(true);
    setErrorAccion("");
    try {
      await darDeBajaCliente(cliente.id);
      router.push("/clientes");
      router.refresh();
    } catch (err) {
      if (err instanceof ServiceError) {
        setErrorAccion(err.message);
      } else {
        setErrorAccion("No fue posible dar de baja al cliente.");
      }
      setEliminando(false);
    }
  };

  const tituloMiga = cliente?.fullName || cliente?.firstName || id || "Expediente";

  return (
    <ClientesLayout migas={[tituloMiga]} onPermisosChange={setPermisos}>
      {cargando ? (
        <div role="status" className="p-10 text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Cargando expediente del cliente...</p>
        </div>
      ) : noEncontrado || !cliente ? (
        <div
          role="alert"
          className="w-full max-w-md mx-auto my-10 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 text-center shadow-sm"
        >
          <h1 className="text-lg font-bold text-gray-900 mb-1">Cliente no encontrado</h1>
          <p className="text-sm text-gray-600 mb-6 break-words">
            El expediente <span className="font-mono font-semibold">{id}</span> no existe o fue removido.
          </p>
          <button
            type="button"
            onClick={() => router.push("/clientes")}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Volver al listado
          </button>
        </div>
      ) : errorCarga ? (
        <div
          role="alert"
          className="w-full max-w-md mx-auto my-10 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 text-center shadow-sm"
        >
          <h1 className="text-lg font-bold text-red-700 mb-1">Error al cargar el expediente</h1>
          <p className="text-sm text-gray-600 mb-6 break-words">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarExpediente}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <div className="space-y-6 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 break-words">
                  {cliente.fullName}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-medium shrink-0 ${
                    TYPE_BADGE_STYLES[cliente.clientType] ??
                    "bg-gray-100 text-gray-700 border-gray-200"
                  }`}
                >
                  {CLIENT_TYPE_LABELS[cliente.clientType] ?? cliente.clientType}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-medium shrink-0 ${
                    CREDIT_BADGE_STYLES[cliente.creditStatus] ??
                    "bg-gray-100 text-gray-700 border-gray-200"
                  }`}
                >
                  {CREDIT_STATUS_LABELS[cliente.creditStatus] ?? cliente.creditStatus}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 font-mono break-all">
                RFC: {cliente.rfc} · ID: {cliente.id}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
              <Link
                href="/clientes"
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Volver al listado
              </Link>
              {puedeEditar && (
                <Link
                  href={`/clientes/${cliente.id}/editar`}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525]"
                >
                  Editar expediente
                </Link>
              )}
              {puedeEliminar && cliente.isActive !== false && (
                <button
                  type="button"
                  disabled={eliminando}
                  onClick={handleDarDeBaja}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-50"
                >
                  {eliminando ? "Dando de baja..." : "Dar de baja"}
                </button>
              )}
            </div>
          </div>

          {mensajeEstado && (
            <div
              role="status"
              className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
            >
              {mensajeEstado}
            </div>
          )}

          {errorAccion && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              {errorAccion}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <section className="lg:col-span-2 min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6">
              <h2 className="text-base font-bold text-gray-900 pb-3 mb-4 border-b border-gray-100">
                Datos fiscales y de contacto
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">Nombre o denominación</dt>
                  <dd className="font-semibold text-gray-900 break-words">
                    {cliente.fullName}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">RFC</dt>
                  <dd className="font-mono font-semibold text-gray-900">{cliente.rfc}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">Teléfono</dt>
                  <dd className="font-mono text-gray-800">{cliente.phone || "—"}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">Correo electrónico</dt>
                  <dd className="text-gray-800 break-all">{cliente.email || "—"}</dd>
                </div>
                <div className="sm:col-span-2 min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">Domicilio</dt>
                  <dd className="text-gray-800 break-words">{cliente.address || "—"}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">Fecha de alta</dt>
                  <dd className="font-mono text-xs text-gray-700">
                    {formatLocalDateTime(cliente.createdAt)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500 mb-0.5">Última actualización</dt>
                  <dd className="font-mono text-xs text-gray-700">
                    {formatLocalDateTime(cliente.updatedAt)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6">
              <h2 className="text-base font-bold text-gray-900 pb-3 mb-4 border-b border-gray-100">
                Estatus crediticio
              </h2>
              <p className="text-xs text-gray-500 mb-4">
                Estado actual:{" "}
                <strong className="text-gray-900">
                  {CREDIT_STATUS_LABELS[cliente.creditStatus] ?? cliente.creditStatus}
                </strong>
              </p>

              {puedeEditar ? (
                <form onSubmit={handleActualizarCredito} className="space-y-4">
                  <div>
                    <label
                      htmlFor="estatus-credito-select"
                      className="block text-xs font-medium text-gray-700 mb-1.5"
                    >
                      Cambiar estatus de crédito
                    </label>
                    <select
                      id="estatus-credito-select"
                      value={nuevoEstatus}
                      disabled={actualizandoCredito}
                      onChange={(e) => setNuevoEstatus(e.target.value)}
                      className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
                    >
                      <option value="ACTIVE">{CREDIT_STATUS_LABELS.ACTIVE}</option>
                      <option value="SUSPENDED">{CREDIT_STATUS_LABELS.SUSPENDED}</option>
                      <option value="DELINQUENT">{CREDIT_STATUS_LABELS.DELINQUENT}</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={actualizandoCredito || nuevoEstatus === cliente.creditStatus}
                    className="w-full min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {actualizandoCredito ? "Actualizando..." : "Actualizar crédito"}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-md">
                  No cuentas con permiso para modificar el estatus crediticio.
                </p>
              )}
            </section>
          </div>

          <section className="min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">Historial de compras</h2>
            </div>

            {!compras.available ? (
              <div className="p-6 sm:p-8 text-center text-sm text-gray-500">
                {compras.message ||
                  "El historial de compras no está disponible en este momento."}
              </div>
            ) : compras.items.length === 0 ? (
              <div className="p-6 sm:p-8 text-center text-sm text-gray-500">
                Este cliente aún no registra compras en el sistema.
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                  <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Folio</th>
                      <th className="py-3 px-4 font-semibold">Fecha</th>
                      <th className="py-3 px-4 font-semibold">Estatus</th>
                      <th className="py-3 px-4 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {compras.items.map((venta) => (
                      <tr key={venta.id} className="hover:bg-gray-50/70">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-900">
                          {venta.folio}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-gray-600">
                          {formatLocalDateTime(venta.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-700">{venta.status}</td>
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-900 text-right">
                          {formatearMoneda(venta.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </ClientesLayout>
  );
}

export default function DetalleClientePage() {
  return (
    <Suspense fallback={<FallbackDetalleCliente />}>
      <DetalleClienteContenido />
    </Suspense>
  );
}
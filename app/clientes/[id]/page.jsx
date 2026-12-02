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

function DetalleClienteContenido() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [noEncontrado, setNoEncontrado] = useState(false);

  const [compras, setCompras] = useState([]);
  const [cargandoCompras, setCargandoCompras] = useState(true);
  const [avisoCompras, setAvisoCompras] = useState("");
  const [errorCompras, setErrorCompras] = useState("");

  const [guardandoCredito, setGuardandoCredito] = useState(false);
  const [dandoBaja, setDandoBaja] = useState(false);
  const [mensajeAccion, setMensajeAccion] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [recargaTrigger, setRecargaTrigger] = useState(0);

  const cargarCompras = useCallback(async (clientId, esCancelado = () => false) => {
    try {
      const resultado = await obtenerComprasDelCliente(clientId);
      if (esCancelado()) return;

      if (!resultado?.available) {
        setCompras([]);
        setAvisoCompras(
          resultado?.message ||
            "El historial de compras aún no está disponible porque el endpoint de Ventas no está habilitado.",
        );
        return;
      }
      setCompras(Array.isArray(resultado.items) ? resultado.items : []);
    } catch (err) {
      if (esCancelado()) return;
      setCompras([]);
      if (err instanceof ServiceError) {
        if (err.kind === "not_found" || err.status === 404 || err.status === 501) {
          setAvisoCompras(
            "El historial de compras no está disponible en este momento.",
          );
        } else {
          setErrorCompras(err.message);
        }
      } else {
        setErrorCompras("No fue posible consultar el historial de compras.");
      }
    } finally {
      if (!esCancelado()) {
        setCargandoCompras(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    if (!id) {
      Promise.resolve().then(() => {
        if (cancelado) return;
        setNoEncontrado(true);
        setCargando(false);
        setCargandoCompras(false);
      });
      return () => {
        cancelado = true;
      };
    }

    obtenerCliente(id)
      .then(async (res) => {
        if (cancelado) return;
        setCliente(res);
        setErrorCarga("");
        setNoEncontrado(false);
        setCargando(false);
        await cargarCompras(id, () => cancelado);
      })
      .catch((err) => {
        if (cancelado) return;
        setCargandoCompras(false);
        if (err instanceof ServiceError) {
          if (err.kind === "not_found" || err.status === 404) {
            setNoEncontrado(true);
          } else {
            setErrorCarga(err.message);
          }
        } else {
          setErrorCarga("No fue posible cargar el expediente del cliente.");
        }
        setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [id, recargaTrigger, cargarCompras]);

  const cargarExpediente = useCallback(() => {
    setCargando(true);
    setCargandoCompras(true);
    setErrorCarga("");
    setAvisoCompras("");
    setErrorCompras("");
    setNoEncontrado(false);
    setRecargaTrigger((n) => n + 1);
  }, []);

  const puedeEditar = permisos.includes("CLIENTS:UPDATE");
  const puedeEliminar = permisos.includes("CLIENTS:DELETE");

  const formatearMoneda = (monto) => {
    const valor = Number(monto ?? 0);
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
    }).format(Number.isNaN(valor) ? 0 : valor);
  };

  const formatearTelefono = (tel) => {
    if (!tel) return "—";
    const digits = tel.replace(/\D/g, "");
    if (digits.length !== 10) return tel;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  };

  const handleCambioCredito = async (nuevoEstatus) => {
    if (!cliente || nuevoEstatus === cliente.creditStatus) return;
    setGuardandoCredito(true);
    setMensajeAccion("");
    setErrorAccion("");

    try {
      const actualizado = await actualizarEstatusCredito(cliente.id, nuevoEstatus);
      setCliente(actualizado);
      setMensajeAccion(
        `Estatus crediticio actualizado a "${CREDIT_STATUS_LABELS[actualizado.creditStatus] ?? actualizado.creditStatus}".`,
      );
      router.refresh();
    } catch (err) {
      if (err instanceof ServiceError) {
        setErrorAccion(err.message);
      } else {
        setErrorAccion("No fue posible actualizar el estatus crediticio.");
      }
    } finally {
      setGuardandoCredito(false);
    }
  };

  const handleBajaCliente = async () => {
    if (!cliente) return;
    const confirmado = window.confirm(
      `¿Confirmas dar de baja al cliente "${cliente.fullName}"?`,
    );
    if (!confirmado) return;

    setDandoBaja(true);
    setMensajeAccion("");
    setErrorAccion("");

    try {
      await darDeBajaCliente(cliente.id);
      const refrescado = await obtenerCliente(cliente.id);
      setCliente(refrescado);
      setMensajeAccion("El cliente fue dado de baja correctamente.");
      router.refresh();
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.kind === "not_found" || err.status === 404) {
          router.push("/clientes");
          router.refresh();
          return;
        }
        setErrorAccion(err.message);
      } else {
        setErrorAccion("No fue posible dar de baja al cliente.");
      }
    } finally {
      setDandoBaja(false);
    }
  };

  const migaNombre = cliente?.fullName || cliente?.firstName || id || "Detalle";

  return (
    <ClientesLayout
      migas={[migaNombre]}
      onPermisosChange={setPermisos}
    >
      {cargando ? (
        <div className="p-12 text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Cargando expediente del cliente...</p>
        </div>
      ) : noEncontrado || !cliente ? (
        <div
          role="alert"
          className="max-w-md mx-auto my-12 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm"
        >
          <h1 className="text-lg font-bold text-gray-900 mb-1">Cliente no encontrado</h1>
          <p className="text-sm text-gray-600 mb-6">
            No se encontró ningún expediente con el identificador{" "}
            <span className="font-mono font-semibold">{id}</span>.
          </p>
          <button
            type="button"
            onClick={() => router.push("/clientes")}
            className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Volver al listado
          </button>
        </div>
      ) : errorCarga ? (
        <div
          role="alert"
          className="max-w-md mx-auto my-12 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm"
        >
          <h1 className="text-lg font-bold text-red-700 mb-1">Error al cargar el expediente</h1>
          <p className="text-sm text-gray-600 mb-6">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarExpediente}
            className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-gray-900">{cliente.fullName}</h1>
                <span className="px-2.5 py-0.5 text-xs font-mono bg-gray-200 text-gray-700 rounded-full">
                  {cliente.id}
                </span>
                <span
                  className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                    CREDIT_BADGE_STYLES[cliente.creditStatus] ??
                    "bg-gray-100 text-gray-700 border-gray-200"
                  }`}
                >
                  {CREDIT_STATUS_LABELS[cliente.creditStatus] ?? cliente.creditStatus}
                </span>
                <span
                  className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                    cliente.isActive !== false
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-gray-100 text-gray-600 border-gray-300"
                  }`}
                >
                  {cliente.isActive !== false ? "Activo" : "Inactivo"}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Expediente único registrado el {formatLocalDateTime(cliente.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/clientes"
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Volver al listado
              </Link>
              {puedeEditar && (
                <Link
                  href={`/clientes/${cliente.id}/editar`}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525]"
                >
                  Editar datos
                </Link>
              )}
              {puedeEliminar && cliente.isActive !== false && (
                <button
                  type="button"
                  onClick={handleBajaCliente}
                  disabled={dandoBaja}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-700 rounded-md hover:bg-red-800 disabled:opacity-50"
                >
                  {dandoBaja ? "Dando de baja..." : "Dar de baja"}
                </button>
              )}
            </div>
          </div>

          {mensajeAccion && (
            <div
              role="status"
              className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
            >
              {mensajeAccion}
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

          <section
            aria-labelledby="titulo-datos-fiscales"
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
          >
            <h2
              id="titulo-datos-fiscales"
              className="text-base font-bold text-gray-900 pb-3 mb-4 border-b border-gray-100"
            >
              Datos fiscales, contacto y crédito
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">RFC</dt>
                <dd className="mt-1 font-mono font-semibold text-gray-900">{cliente.rfc}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Tipo de cliente</dt>
                <dd className="mt-1 text-gray-800">
                  {CLIENT_TYPE_LABELS[cliente.clientType] ??
                    (cliente.rfc?.length === 12 ? "Persona Moral" : "Persona Física")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Teléfono</dt>
                <dd className="mt-1 font-mono text-gray-800">
                  {formatearTelefono(cliente.phone)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Correo electrónico</dt>
                <dd className="mt-1 text-gray-800 break-all">{cliente.email || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-gray-500 uppercase">Domicilio</dt>
                <dd className="mt-1 text-gray-800">{cliente.address || "No registrado"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">
                  Última actualización
                </dt>
                <dd className="mt-1 font-mono text-xs text-gray-700">
                  {formatLocalDateTime(cliente.updatedAt)}
                </dd>
              </div>
              <div>
                <label
                  htmlFor="detalle-estatus-credito"
                  className="block text-xs font-medium text-gray-500 uppercase"
                >
                  Estatus crediticio
                </label>
                {puedeEditar ? (
                  <select
                    id="detalle-estatus-credito"
                    value={cliente.creditStatus}
                    disabled={guardandoCredito}
                    onChange={(e) => handleCambioCredito(e.target.value)}
                    className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
                  >
                    <option value="ACTIVE">{CREDIT_STATUS_LABELS.ACTIVE}</option>
                    <option value="SUSPENDED">{CREDIT_STATUS_LABELS.SUSPENDED}</option>
                    <option value="DELINQUENT">{CREDIT_STATUS_LABELS.DELINQUENT}</option>
                  </select>
                ) : (
                  <dd className="mt-1 font-medium text-gray-800">
                    {CREDIT_STATUS_LABELS[cliente.creditStatus] ?? cliente.creditStatus}
                  </dd>
                )}
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="titulo-historial-compras"
            className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 id="titulo-historial-compras" className="text-base font-bold text-gray-900">
                Historial de compras
              </h2>
              {!cargandoCompras && !avisoCompras && !errorCompras && (
                <span className="text-xs font-medium text-gray-500">
                  {compras.length} {compras.length === 1 ? "registro" : "registros"}
                </span>
              )}
            </div>

            {cargandoCompras ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Consultando historial de compras...
              </div>
            ) : avisoCompras ? (
              <div className="p-8 text-center text-sm text-gray-500">
                {avisoCompras}
              </div>
            ) : errorCompras ? (
              <div
                role="alert"
                className="p-8 text-center text-sm text-red-700"
              >
                {errorCompras}
              </div>
            ) : compras.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Este cliente no tiene compras registradas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Compra</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Fecha</th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {compras.map((compra, index) => (
                      <tr key={compra.id ?? compra.saleId ?? index}>
                        <td className="px-6 py-3 font-mono text-gray-900">
                          {compra.id ?? compra.saleId ?? `#${index + 1}`}
                        </td>
                        <td className="px-6 py-3 text-gray-700">
                          {formatLocalDateTime(
                            compra.createdAt ?? compra.date ?? compra.purchaseDate,
                          )}
                        </td>
                        <td className="px-6 py-3 text-right font-semibold text-gray-900">
                          {formatearMoneda(
                            compra.total ?? compra.totalAmount ?? compra.amount,
                          )}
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
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-gray-500">
          Cargando expediente del cliente...
        </div>
      }
    >
      <DetalleClienteContenido />
    </Suspense>
  );
}
"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ClientesLayout from "../_components/ClientesLayout";
import { obtenerCliente } from "../_services/clientesService";

function DetalleClienteContenido() {
  const { id } = useParams();
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    obtenerCliente(id).then((res) => {
      if (activo) {
        setCliente(res);
        setCargando(false);
      }
    });
    return () => {
      activo = false;
    };
  }, [id]);

  const puedeEditar = permisos.includes("CLIENTS:UPDATE");

  const formatearMoneda = (monto) =>
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
    }).format(monto);

  const formatearTelefono = (tel) => {
    if (!tel || tel.length !== 10) return tel;
    return `(${tel.slice(0, 3)}) ${tel.slice(3, 6)}-${tel.slice(6)}`;
  };

  return (
    <ClientesLayout
      migas={[cliente ? cliente.nombre : id]}
      onPermisosChange={setPermisos}
    >
      {cargando ? (
        <div className="p-12 text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Cargando expediente del cliente...</p>
        </div>
      ) : !cliente ? (
        <div
          role="alert"
          className="max-w-md mx-auto my-12 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm"
        >
          <h1 className="text-lg font-bold text-gray-900 mb-1">Cliente no encontrado</h1>
          <p className="text-sm text-gray-600 mb-6">
            No se encontró ningún expediente con el identificador <span className="font-mono font-semibold">{id}</span>.
          </p>
          <button
            type="button"
            onClick={() => router.push("/clientes")}
            className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Volver al listado
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-gray-900">{cliente.nombre}</h1>
                <span className="px-2.5 py-0.5 text-xs font-mono bg-gray-200 text-gray-700 rounded-full">
                  {cliente.id}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Expediente único registrado el {cliente.fechaAlta}
              </p>
            </div>

            <div className="flex items-center gap-3">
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
            </div>
          </div>

          <section
            aria-labelledby="titulo-datos-fiscales"
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
          >
            <h2
              id="titulo-datos-fiscales"
              className="text-base font-bold text-gray-900 pb-3 mb-4 border-b border-gray-100"
            >
              Datos fiscales y de contacto
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">RFC</dt>
                <dd className="mt-1 font-mono font-semibold text-gray-900">{cliente.rfc}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Tipo de contribuyente</dt>
                <dd className="mt-1 text-gray-800">
                  {cliente.rfc.length === 12 ? "Persona Moral" : "Persona Física"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Teléfono</dt>
                <dd className="mt-1 font-mono text-gray-800">{formatearTelefono(cliente.telefono)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Correo electrónico</dt>
                <dd className="mt-1 text-gray-800 break-all">{cliente.correo}</dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="titulo-historial-compras"
            className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 id="titulo-historial-compras" className="text-base font-bold text-gray-900">
                Historial de unidades compradas
              </h2>
              <span className="text-xs font-medium text-gray-500">
                {cliente.compras.length} {cliente.compras.length === 1 ? "unidad" : "unidades"}
              </span>
            </div>

            {cliente.compras.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-gray-700">
                  Sin compras registradas
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Este cliente aún no tiene unidades adquiridas vinculadas a su expediente.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                  <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                    <tr>
                      <th className="py-3 px-6 font-semibold">Folio</th>
                      <th className="py-3 px-6 font-semibold">Vehículo (Marca, modelo y año)</th>
                      <th className="py-3 px-6 font-semibold">Fecha de compra</th>
                      <th className="py-3 px-6 font-semibold text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {cliente.compras.map((compra) => (
                      <tr key={compra.id} className="hover:bg-gray-50/80">
                        <td className="py-3.5 px-6 font-mono text-xs text-gray-600">
                          {compra.id}
                        </td>
                        <td className="py-3.5 px-6 font-medium text-gray-900">
                          {compra.vehiculo}
                        </td>
                        <td className="py-3.5 px-6 font-mono text-xs text-gray-700">
                          {compra.fechaCompra}
                        </td>
                        <td className="py-3.5 px-6 font-mono font-semibold text-gray-900 text-right">
                          {formatearMoneda(compra.monto)}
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
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-sm text-gray-600">
          Cargando expediente del cliente...
        </div>
      }
    >
      <DetalleClienteContenido />
    </Suspense>
  );
}
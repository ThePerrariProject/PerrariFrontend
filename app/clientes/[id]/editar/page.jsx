"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import ClientesLayout from "../../_components/ClientesLayout";
import ClienteForm from "../../_components/ClienteForm";
import { obtenerCliente, actualizarCliente } from "../../_services/clientesService";

function EditarClienteContenido() {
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

  const handleActualizar = async (datosForm) => {
    await actualizarCliente(id, datosForm);
    router.push("/clientes?exito=actualizado");
  };

  return (
    <ClientesLayout
      migas={[cliente ? cliente.nombre : id, "Editar"]}
      onPermisosChange={setPermisos}
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Editar Cliente</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Actualiza la información fiscal o de contacto del expediente.
        </p>
      </div>

      {cargando ? (
        <div className="p-10 text-sm text-gray-500">Cargando datos del cliente...</div>
      ) : !cliente ? (
        <div
          role="alert"
          className="max-w-md mx-auto my-12 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm"
        >
          <h2 className="text-lg font-bold text-gray-900 mb-1">Cliente no encontrado</h2>
          <p className="text-sm text-gray-600 mb-6">
            El expediente <span className="font-mono font-semibold">{id}</span> no existe o fue removido.
          </p>
          <button
            type="button"
            onClick={() => router.push("/clientes")}
            className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Volver al listado
          </button>
        </div>
      ) : permisos.length > 0 && !puedeEditar ? (
        <div
          role="alert"
          className="max-w-md bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm"
        >
          <p className="text-sm font-semibold text-gray-900 mb-1">Sin permiso de edición</p>
          <p className="text-xs text-gray-600 mb-4">
            No cuentas con el permiso <code className="bg-gray-100 px-1 rounded">CLIENTS:UPDATE</code>.
          </p>
          <button
            type="button"
            onClick={() => router.push(`/clientes/${id}`)}
            className="px-4 py-2 text-xs font-medium bg-[#8C2E2E] text-white rounded-md hover:bg-[#732525]"
          >
            Volver al expediente
          </button>
        </div>
      ) : (
        <ClienteForm
          valoresIniciales={cliente}
          textoBotonGuardar="Guardar cambios"
          onSubmit={handleActualizar}
          onCancelar={() => router.push("/clientes")}
        />
      )}
    </ClientesLayout>
  );
}

export default function EditarClientePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center text-sm text-gray-600">
          Cargando editor de cliente...
        </div>
      }
    >
      <EditarClienteContenido />
    </Suspense>
  );
}
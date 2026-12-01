"use client";

import React, { Suspense, useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import ClientesLayout from "../../_components/ClientesLayout";
import ClienteForm from "../../_components/ClienteForm";
import {
  obtenerCliente,
  actualizarCliente,
  ServiceError,
} from "../../_lib/clientes-service";

function EditarClienteContenido() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
  const [permisosCargados, setPermisosCargados] = useState(false);
  const [cliente, setCliente] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [recargaTrigger, setRecargaTrigger] = useState(0);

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

    obtenerCliente(id)
      .then((data) => {
        if (cancelado) return;
        setCliente(data);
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
          setErrorCarga("No fue posible cargar los datos del cliente.");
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

  const handlePermisosChange = useCallback((nuevosPermisos) => {
    setPermisos(Array.isArray(nuevosPermisos) ? nuevosPermisos : []);
    setPermisosCargados(true);
  }, []);

  const puedeEditar = permisos.includes("CLIENTS:UPDATE");

  const handleActualizar = async (datosForm) => {
    if (!id) {
      throw new ServiceError(400, "Identificador de cliente inválido.");
    }

    try {
      await actualizarCliente(id, datosForm);
      router.push("/clientes?exito=actualizado");
      router.refresh();
    } catch (err) {
      if (err instanceof ServiceError) {
        throw err;
      }
      throw new ServiceError(500, "No fue posible actualizar los datos del cliente.");
    }
  };

  const tituloMiga = cliente?.fullName || cliente?.firstName || id || "Cliente";

  return (
    <ClientesLayout
      migas={[tituloMiga, "Editar"]}
      onPermisosChange={handlePermisosChange}
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Editar Cliente</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Actualiza la información fiscal o de contacto del expediente.
        </p>
      </div>

      {cargando ? (
        <div role="status" className="p-10 text-sm text-gray-500">
          Cargando datos del cliente...
        </div>
      ) : noEncontrado || !cliente ? (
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
      ) : errorCarga ? (
        <div
          role="alert"
          className="max-w-md mx-auto my-12 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm"
        >
          <h2 className="text-lg font-bold text-red-700 mb-1">Error al cargar el expediente</h2>
          <p className="text-sm text-gray-600 mb-6">{errorCarga}</p>
          <button
            type="button"
            onClick={cargarExpediente}
            className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Reintentar
          </button>
        </div>
      ) : !permisosCargados ? (
        <div role="status" className="p-10 text-sm text-gray-500">
          Verificando permisos...
        </div>
      ) : !puedeEditar ? (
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
          key={cliente.id}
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
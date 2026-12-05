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

function FallbackEditarCliente() {
  return (
    <ClientesLayout migas={["Cliente", "Editar"]}>
      <div role="status" className="p-10 text-center">
        <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
        <p className="text-sm text-gray-500">Cargando datos del cliente...</p>
      </div>
    </ClientesLayout>
  );
}

function EditarClienteContenido() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();

  const [permisos, setPermisos] = useState([]);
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
        if (err instanceof ServiceError && (err.kind === "not_found" || err.status === 404)) {
          setNoEncontrado(true);
        } else if (err instanceof ServiceError) {
          setErrorCarga(err.message);
        } else {
          setErrorCarga("No fue posible cargar la información del cliente.");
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

  const reintentarCarga = useCallback(() => {
    setCargando(true);
    setErrorCarga("");
    setNoEncontrado(false);
    setRecargaTrigger((n) => n + 1);
  }, []);

  const puedeEditar = permisos.includes("CLIENTS:UPDATE");

  const handleActualizar = async (datos) => {
    if (!id) return;
    await actualizarCliente(id, datos);
    router.push("/clientes?exito=actualizado");
    router.refresh();
  };

  return (
    <ClientesLayout
      migas={[cliente?.fullName || id || "Cliente", "Editar"]}
      onPermisosChange={setPermisos}
    >
      <div className="mb-6 min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Editar cliente</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          Actualiza los datos fiscales, de contacto o estatus crediticio del expediente.
        </p>
      </div>

      {cargando ? (
        <div role="status" className="p-10 text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-4 border-gray-200 border-t-[#8C2E2E] rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Cargando datos del cliente...</p>
        </div>
      ) : noEncontrado ? (
        <div
          role="alert"
          className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm"
        >
          <h2 className="text-base font-bold text-gray-900 mb-1">Cliente no encontrado</h2>
          <p className="text-sm text-gray-600 mb-5 break-words">
            No se encontró el expediente con identificador{" "}
            <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{id}</code>.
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
          className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm"
        >
          <h2 className="text-base font-bold text-red-700 mb-1">Error al cargar el cliente</h2>
          <p className="text-sm text-gray-600 mb-5 break-words">{errorCarga}</p>
          <button
            type="button"
            onClick={reintentarCarga}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Reintentar
          </button>
        </div>
      ) : !puedeEditar ? (
        <div
          role="alert"
          className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm"
        >
          <h2 className="text-base font-bold text-gray-900 mb-1">Sin permiso de edición</h2>
          <p className="text-sm text-gray-600 mb-5">
            Tu usuario no cuenta con el permiso{" "}
            <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">CLIENTS:UPDATE</code> para
            editar clientes.
          </p>
          <button
            type="button"
            onClick={() => router.push(`/clientes/${id}`)}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Volver al detalle
          </button>
        </div>
      ) : (
        <ClienteForm
          valoresIniciales={cliente}
          textoBotonGuardar="Guardar cambios"
          onSubmit={handleActualizar}
          onCancelar={() => router.push(`/clientes/${id}`)}
        />
      )}
    </ClientesLayout>
  );
}

export default function EditarClientePage() {
  return (
    <Suspense fallback={<FallbackEditarCliente />}>
      <EditarClienteContenido />
    </Suspense>
  );
}
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import ClientesLayout from "../_components/ClientesLayout";
import ClienteForm from "../_components/ClienteForm";
import { crearCliente } from "../_lib/clientes-service";

export default function NuevoClientePage() {
  const router = useRouter();
  const [permisos, setPermisos] = useState([]);

  const puedeCrear = permisos.includes("CLIENTS:CREATE");

  const handleCrear = async (datos) => {
    await crearCliente(datos);
    router.push("/clientes?exito=creado");
    router.refresh();
  };

  return (
    <ClientesLayout migas={["Nuevo cliente"]} onPermisosChange={setPermisos}>
      <div className="mb-6 min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Registrar cliente</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          Captura los datos fiscales, de contacto y estatus crediticio del cliente.
        </p>
      </div>

      {!puedeCrear ? (
        <div
          role="alert"
          className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm"
        >
          <h2 className="text-base font-bold text-gray-900 mb-1">Sin permiso de creación</h2>
          <p className="text-sm text-gray-600 mb-5">
            Tu usuario no cuenta con el permiso{" "}
            <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">CLIENTS:CREATE</code> para
            registrar nuevos clientes.
          </p>
          <button
            type="button"
            onClick={() => router.push("/clientes")}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
          >
            Volver al listado
          </button>
        </div>
      ) : (
        <ClienteForm
          textoBotonGuardar="Registrar cliente"
          onSubmit={handleCrear}
          onCancelar={() => router.push("/clientes")}
        />
      )}
    </ClientesLayout>
  );
}
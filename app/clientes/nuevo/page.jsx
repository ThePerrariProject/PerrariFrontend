"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import ClientesLayout from "../_components/ClientesLayout";
import ClienteForm from "../_components/ClienteForm";
import { crearCliente } from "../_services/clientesService";

export default function NuevoClientePage() {
  const router = useRouter();
  const [permisos, setPermisos] = useState([]);

  const puedeCrear = permisos.includes("CLIENTS:CREATE");

  const handleCrear = async (datosForm) => {
    await crearCliente(datosForm);
    router.push("/clientes?exito=creado");
  };

  return (
    <ClientesLayout migas={["Nuevo cliente"]} onPermisosChange={setPermisos}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Registrar Nuevo Cliente</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Captura los datos fiscales y de contacto para abrir su expediente único.
        </p>
      </div>

      {permisos.length > 0 && !puedeCrear ? (
        <div
          role="alert"
          className="max-w-md bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm"
        >
          <p className="text-sm font-semibold text-gray-900 mb-1">Sin permiso de creación</p>
          <p className="text-xs text-gray-600 mb-4">
            No cuentas con el permiso <code className="bg-gray-100 px-1 rounded">CLIENTS:CREATE</code>.
          </p>
          <button
            type="button"
            onClick={() => router.push("/clientes")}
            className="px-4 py-2 text-xs font-medium bg-[#8C2E2E] text-white rounded-md hover:bg-[#732525]"
          >
            Volver al listado
          </button>
        </div>
      ) : (
        <ClienteForm
          textoBotonGuardar="Guardar cliente"
          onSubmit={handleCrear}
          onCancelar={() => router.push("/clientes")}
        />
      )}
    </ClientesLayout>
  );
}
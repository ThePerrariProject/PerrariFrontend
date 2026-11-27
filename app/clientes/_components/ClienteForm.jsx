"use client";

import React, { useState } from "react";
import { validarDatosCliente } from "../_services/clientesService";

export default function ClienteForm({
  valoresIniciales = { nombre: "", rfc: "", telefono: "", correo: "" },
  textoBotonGuardar = "Guardar cliente",
  onSubmit,
  onCancelar,
}) {
  const [form, setForm] = useState({
    nombre: valoresIniciales.nombre || "",
    rfc: valoresIniciales.rfc || "",
    telefono: valoresIniciales.telefono || "",
    correo: valoresIniciales.correo || "",
  });

  const [erroresCampos, setErroresCampos] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);

  const handleChange = (campo, valor) => {
    let valorProcesado = valor;
    if (campo === "rfc") {
      valorProcesado = valor.toUpperCase().replace(/[^A-ZÑ&0-9]/g, "").slice(0, 13);
    } else if (campo === "telefono") {
      valorProcesado = valor.replace(/\D/g, "").slice(0, 10);
    }

    setForm((prev) => ({ ...prev, [campo]: valorProcesado }));

    if (erroresCampos[campo]) {
      setErroresCampos((prev) => {
        const copia = { ...prev };
        delete copia[campo];
        return copia;
      });
    }
    if (errorGeneral) setErrorGeneral("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorGeneral("");

    const validacion = validarDatosCliente(form);
    if (Object.keys(validacion).length > 0) {
      setErroresCampos(validacion);
      return;
    }

    setEnviando(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setErrorGeneral(err.message || "Ocurrió un error al guardar el cliente.");
      setEnviando(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8 max-w-2xl"
    >
      {errorGeneral && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
        >
          <span className="font-bold text-red-600">Error:</span>
          <span>{errorGeneral}</span>
        </div>
      )}

      <div className="space-y-5">
        <div>
          <label
            htmlFor="cliente-nombre"
            className="block text-sm font-medium text-gray-800 mb-1"
          >
            Nombre completo o razón social <span className="text-red-600">*</span>
          </label>
          <input
            id="cliente-nombre"
            name="nombre"
            type="text"
            required
            disabled={enviando}
            placeholder="Ej. Alejandro Villarreal Garza o Grupo Industrial S.A."
            value={form.nombre}
            onChange={(e) => handleChange("nombre", e.target.value)}
            aria-invalid={Boolean(erroresCampos.nombre)}
            aria-describedby={erroresCampos.nombre ? "error-nombre" : undefined}
            className={`w-full rounded-md border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
              erroresCampos.nombre
                ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                : "border-gray-300 focus:ring-[#8C2E2E]"
            }`}
          />
          {erroresCampos.nombre && (
            <p id="error-nombre" className="mt-1.5 text-xs text-red-600 font-medium">
              {erroresCampos.nombre}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="cliente-rfc"
              className="block text-sm font-medium text-gray-800"
            >
              RFC <span className="text-red-600">*</span>
            </label>
            <span className="text-xs text-gray-400">
              {form.rfc.length}/13 caracteres (12 moral, 13 física)
            </span>
          </div>
          <input
            id="cliente-rfc"
            name="rfc"
            type="text"
            required
            disabled={enviando}
            placeholder="Ej. VIGA840519HT3"
            value={form.rfc}
            onChange={(e) => handleChange("rfc", e.target.value)}
            aria-invalid={Boolean(erroresCampos.rfc)}
            aria-describedby={erroresCampos.rfc ? "error-rfc" : undefined}
            className={`w-full rounded-md border px-3.5 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 ${
              erroresCampos.rfc
                ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                : "border-gray-300 focus:ring-[#8C2E2E]"
            }`}
          />
          {erroresCampos.rfc && (
            <p id="error-rfc" className="mt-1.5 text-xs text-red-600 font-medium">
              {erroresCampos.rfc}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="cliente-telefono"
              className="block text-sm font-medium text-gray-800 mb-1"
            >
              Teléfono (10 dígitos) <span className="text-red-600">*</span>
            </label>
            <input
              id="cliente-telefono"
              name="telefono"
              type="tel"
              inputMode="numeric"
              required
              disabled={enviando}
              placeholder="Ej. 8712345678"
              value={form.telefono}
              onChange={(e) => handleChange("telefono", e.target.value)}
              aria-invalid={Boolean(erroresCampos.telefono)}
              aria-describedby={erroresCampos.telefono ? "error-telefono" : undefined}
              className={`w-full rounded-md border px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
                erroresCampos.telefono
                  ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                  : "border-gray-300 focus:ring-[#8C2E2E]"
              }`}
            />
            {erroresCampos.telefono && (
              <p id="error-telefono" className="mt-1.5 text-xs text-red-600 font-medium">
                {erroresCampos.telefono}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="cliente-correo"
              className="block text-sm font-medium text-gray-800 mb-1"
            >
              Correo electrónico <span className="text-red-600">*</span>
            </label>
            <input
              id="cliente-correo"
              name="correo"
              type="email"
              required
              disabled={enviando}
              placeholder="Ej. cliente@empresa.mx"
              value={form.correo}
              onChange={(e) => handleChange("correo", e.target.value)}
              aria-invalid={Boolean(erroresCampos.correo)}
              aria-describedby={erroresCampos.correo ? "error-correo" : undefined}
              className={`w-full rounded-md border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
                erroresCampos.correo
                  ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                  : "border-gray-300 focus:ring-[#8C2E2E]"
              }`}
            />
            {erroresCampos.correo && (
              <p id="error-correo" className="mt-1.5 text-xs text-red-600 font-medium">
                {erroresCampos.correo}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-gray-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          onClick={onCancelar}
          disabled={enviando}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-gray-400"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className="px-5 py-2 text-sm font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8C2E2E]"
        >
          {enviando ? "Guardando..." : textoBotonGuardar}
        </button>
      </div>
    </form>
  );
}
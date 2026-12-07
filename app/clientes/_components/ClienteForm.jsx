"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  CLIENT_TYPE_LABELS,
  CREDIT_STATUS_LABELS,
  normalizeRfc,
  validateClienteForm,
} from "../_lib/dictionaries";
import { ServiceError } from "../_lib/clientes-service";

function construirEstadoInicial(valoresIniciales = {}) {
  const clientType = valoresIniciales?.clientType ?? "INDIVIDUAL";
  return {
    clientType,
    firstName: valoresIniciales?.firstName ?? valoresIniciales?.nombre ?? "",
    lastName: clientType === "CORPORATE" ? "" : (valoresIniciales?.lastName ?? ""),
    rfc: normalizeRfc(valoresIniciales?.rfc ?? ""),
    phone: valoresIniciales?.phone ?? valoresIniciales?.telefono ?? "",
    email: valoresIniciales?.email ?? valoresIniciales?.correo ?? "",
    creditStatus: valoresIniciales?.creditStatus ?? "ACTIVE",
    address: valoresIniciales?.address ?? "",
  };
}

export default function ClienteForm({
  valoresIniciales = {
    clientType: "INDIVIDUAL",
    firstName: "",
    lastName: "",
    rfc: "",
    phone: "",
    email: "",
    creditStatus: "ACTIVE",
    address: "",
  },
  textoBotonGuardar = "Guardar cliente",
  onSubmit,
  onCancelar,
}) {
  const estadoBase = useMemo(
    () => construirEstadoInicial(valoresIniciales),
    [valoresIniciales],
  );

  const [form, setForm] = useState(() => construirEstadoInicial(valoresIniciales));
  const [erroresCampos, setErroresCampos] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);

  const tieneCambiosSinGuardar = useMemo(() => {
    if (enviando) return false;
    return (
      form.clientType !== estadoBase.clientType ||
      form.firstName !== estadoBase.firstName ||
      form.lastName !== estadoBase.lastName ||
      normalizeRfc(form.rfc) !== normalizeRfc(estadoBase.rfc) ||
      form.phone !== estadoBase.phone ||
      form.email !== estadoBase.email ||
      form.creditStatus !== estadoBase.creditStatus ||
      form.address !== estadoBase.address
    );
  }, [form, estadoBase, enviando]);

  useEffect(() => {
    if (!tieneCambiosSinGuardar) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [tieneCambiosSinGuardar]);

  const limpiarErrorCampo = (campo) => {
    setErroresCampos((prev) => {
      if (!prev[campo]) return prev;
      const copia = { ...prev };
      delete copia[campo];
      return copia;
    });
    if (errorGeneral) setErrorGeneral("");
  };

  const handleChange = (campo, valor) => {
    let valorProcesado = valor;
    if (campo === "rfc") {
      valorProcesado = normalizeRfc(valor).slice(0, 13);
    } else if (campo === "phone") {
      valorProcesado = valor.replace(/\D/g, "").slice(0, 10);
    } else if (campo === "clientType") {
      setForm((prev) => ({
        ...prev,
        clientType: valor,
        lastName: valor === "CORPORATE" ? "" : prev.lastName,
      }));
      limpiarErrorCampo("clientType");
      limpiarErrorCampo("rfc");
      limpiarErrorCampo("firstName");
      limpiarErrorCampo("lastName");
      return;
    }

    setForm((prev) => ({ ...prev, [campo]: valorProcesado }));
    limpiarErrorCampo(campo);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorGeneral("");

    const datosPreparados = {
      ...form,
      rfc: normalizeRfc(form.rfc),
      firstName: form.firstName.trim(),
      lastName: form.clientType === "CORPORATE" ? "" : form.lastName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
    };

    const validacion = validateClienteForm(datosPreparados);
    if (Object.keys(validacion).length > 0) {
      setErroresCampos(validacion);
      return;
    }

    setErroresCampos({});
    setEnviando(true);

    try {
      await onSubmit(datosPreparados);
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          setErroresCampos(err.fieldErrors);
        }
        setErrorGeneral(err.message || "Ocurrió un error al guardar el cliente.");
      } else {
        setErrorGeneral(err?.message || "Ocurrió un error al guardar el cliente.");
      }
      setEnviando(false);
    }
  };

  const handleCancelarClick = () => {
    if (
      tieneCambiosSinGuardar &&
      !window.confirm("Tienes cambios sin guardar. ¿Deseas salir sin guardar?")
    ) {
      return;
    }
    onCancelar?.();
  };

  const esMoral = form.clientType === "CORPORATE";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="w-full min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6 md:p-8 max-w-2xl"
    >
      {errorGeneral && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
        >
          <span className="font-bold text-red-600 shrink-0">Error:</span>
          <span className="min-w-0 break-words">{errorGeneral}</span>
        </div>
      )}

      {tieneCambiosSinGuardar && (
        <div
          role="status"
          className="mb-6 px-3.5 py-2.5 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-800"
        >
          Hay cambios sin guardar en el expediente.
        </div>
      )}

      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="min-w-0">
            <label
              htmlFor="cliente-tipo"
              className="block text-sm font-medium text-gray-800 mb-1.5"
            >
              Tipo de cliente <span className="text-red-600">*</span>
            </label>
            <select
              id="cliente-tipo"
              name="clientType"
              disabled={enviando}
              value={form.clientType}
              onChange={(e) => handleChange("clientType", e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
            >
              <option value="INDIVIDUAL">{CLIENT_TYPE_LABELS.INDIVIDUAL}</option>
              <option value="CORPORATE">{CLIENT_TYPE_LABELS.CORPORATE}</option>
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="cliente-credito"
              className="block text-sm font-medium text-gray-800 mb-1.5"
            >
              Estatus crediticio
            </label>
            <select
              id="cliente-credito"
              name="creditStatus"
              disabled={enviando}
              value={form.creditStatus}
              onChange={(e) => handleChange("creditStatus", e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
            >
              <option value="ACTIVE">{CREDIT_STATUS_LABELS.ACTIVE}</option>
              <option value="SUSPENDED">{CREDIT_STATUS_LABELS.SUSPENDED}</option>
              <option value="DELINQUENT">{CREDIT_STATUS_LABELS.DELINQUENT}</option>
            </select>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${esMoral ? "sm:grid-cols-1" : "sm:grid-cols-2"} gap-4 sm:gap-5`}>
          <div className="min-w-0">
            <label
              htmlFor="cliente-nombre"
              className="block text-sm font-medium text-gray-800 mb-1.5"
            >
              {esMoral ? "Denominación social" : "Nombre(s)"}{" "}
              <span className="text-red-600">*</span>
            </label>
            <input
              id="cliente-nombre"
              name="firstName"
              type="text"
              maxLength={100}
              required
              disabled={enviando}
              placeholder={
                esMoral
                  ? "Ej. Grupo Industrial del Norte S.A. de C.V."
                  : "Ej. Alejandro"
              }
              value={form.firstName}
              onChange={(e) => handleChange("firstName", e.target.value)}
              aria-invalid={Boolean(erroresCampos.firstName)}
              aria-describedby={erroresCampos.firstName ? "error-firstName" : undefined}
              className={`w-full min-h-[44px] sm:min-h-[38px] rounded-md border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
                erroresCampos.firstName
                  ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                  : "border-gray-300 focus:ring-[#8C2E2E]"
              }`}
            />
            {erroresCampos.firstName && (
              <p id="error-firstName" className="mt-1.5 text-xs text-red-600 font-medium">
                {erroresCampos.firstName}
              </p>
            )}
          </div>

          {!esMoral && (
            <div className="min-w-0">
              <label
                htmlFor="cliente-apellidos"
                className="block text-sm font-medium text-gray-800 mb-1.5"
              >
                Apellidos
              </label>
              <input
                id="cliente-apellidos"
                name="lastName"
                type="text"
                maxLength={100}
                disabled={enviando}
                placeholder="Ej. Villarreal Garza"
                value={form.lastName}
                onChange={(e) => handleChange("lastName", e.target.value)}
                aria-invalid={Boolean(erroresCampos.lastName)}
                aria-describedby={erroresCampos.lastName ? "error-lastName" : undefined}
                className={`w-full min-h-[44px] sm:min-h-[38px] rounded-md border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
                  erroresCampos.lastName
                    ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                    : "border-gray-300 focus:ring-[#8C2E2E]"
                }`}
              />
              {erroresCampos.lastName && (
                <p id="error-lastName" className="mt-1.5 text-xs text-red-600 font-medium">
                  {erroresCampos.lastName}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
            <label
              htmlFor="cliente-rfc"
              className="block text-sm font-medium text-gray-800"
            >
              RFC <span className="text-red-600">*</span>
            </label>
            <span className="text-xs text-gray-400">
              {form.rfc.length}/{esMoral ? 12 : 13} caracteres ({esMoral ? "12 moral" : "13 física"})
            </span>
          </div>
          <input
            id="cliente-rfc"
            name="rfc"
            type="text"
            maxLength={13}
            required
            disabled={enviando}
            placeholder={esMoral ? "Ej. GIN840519HT3" : "Ej. VIGA840519HT3"}
            value={form.rfc}
            onChange={(e) => handleChange("rfc", e.target.value)}
            aria-invalid={Boolean(erroresCampos.rfc)}
            aria-describedby={erroresCampos.rfc ? "error-rfc" : undefined}
            className={`w-full min-h-[44px] sm:min-h-[38px] rounded-md border px-3.5 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 ${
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="min-w-0">
            <label
              htmlFor="cliente-telefono"
              className="block text-sm font-medium text-gray-800 mb-1.5"
            >
              Teléfono <span className="text-red-600">*</span>
            </label>
            <input
              id="cliente-telefono"
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]{10}"
              maxLength={10}
              required
              disabled={enviando}
              placeholder="Ej. 8712345678"
              value={form.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              aria-invalid={Boolean(erroresCampos.phone)}
              aria-describedby={erroresCampos.phone ? "error-phone" : undefined}
              className={`w-full min-h-[44px] sm:min-h-[38px] rounded-md border px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
                erroresCampos.phone
                  ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                  : "border-gray-300 focus:ring-[#8C2E2E]"
              }`}
            />
            {erroresCampos.phone && (
              <p id="error-phone" className="mt-1.5 text-xs text-red-600 font-medium">
                {erroresCampos.phone}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <label
              htmlFor="cliente-correo"
              className="block text-sm font-medium text-gray-800 mb-1.5"
            >
              Correo electrónico <span className="text-red-600">*</span>
            </label>
            <input
              id="cliente-correo"
              name="email"
              type="email"
              maxLength={255}
              required
              disabled={enviando}
              placeholder="Ej. cliente@empresa.mx"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
              aria-invalid={Boolean(erroresCampos.email)}
              aria-describedby={erroresCampos.email ? "error-correo" : undefined}
              className={`w-full min-h-[44px] sm:min-h-[38px] rounded-md border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
                erroresCampos.email
                  ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                  : "border-gray-300 focus:ring-[#8C2E2E]"
              }`}
            />
            {erroresCampos.email && (
              <p id="error-correo" className="mt-1.5 text-xs text-red-600 font-medium">
                {erroresCampos.email}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="cliente-domicilio"
            className="block text-sm font-medium text-gray-800 mb-1.5"
          >
            Domicilio
          </label>
          <textarea
            id="cliente-domicilio"
            name="address"
            rows={2}
            disabled={enviando}
            placeholder="Calle, número, colonia y ciudad"
            value={form.address}
            onChange={(e) => handleChange("address", e.target.value)}
            aria-invalid={Boolean(erroresCampos.address)}
            aria-describedby={erroresCampos.address ? "error-address" : undefined}
            className={`w-full min-h-[76px] rounded-md border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
              erroresCampos.address
                ? "border-red-400 focus:ring-red-500 bg-red-50/30"
                : "border-gray-300 focus:ring-[#8C2E2E]"
            }`}
          />
          {erroresCampos.address && (
            <p id="error-address" className="mt-1.5 text-xs text-red-600 font-medium">
              {erroresCampos.address}
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-gray-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          onClick={handleCancelarClick}
          disabled={enviando}
          className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-gray-400"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-5 py-2 text-sm font-medium text-white bg-[#8C2E2E] rounded-md hover:bg-[#732525] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8C2E2E]"
        >
          {enviando ? "Guardando..." : textoBotonGuardar}
        </button>
      </div>
    </form>
  );
}
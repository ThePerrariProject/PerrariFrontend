"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const CLIENT_PERMISSIONS = [
  "CLIENTS:READ",
  "CLIENTS:CREATE",
  "CLIENTS:UPDATE",
  "CLIENTS:DELETE",
];

function extraerPermisosDelToken() {
  if (typeof window === "undefined") return [];

  const token = window.localStorage.getItem("accessToken");
  if (!token) return [];

  try {
    const parts = token.split(".");
    if (parts.length < 2) return [];

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonPayload = decodeURIComponent(
      Array.prototype.map
        .call(atob(padded), (char) => `%${(`00${char.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join(""),
    );

    const parsed = JSON.parse(jsonPayload);
    const rawClaim =
      parsed?.permission ??
      parsed?.permissions ??
      parsed?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ??
      [];

    const rawList = Array.isArray(rawClaim)
      ? rawClaim
      : typeof rawClaim === "string"
        ? rawClaim.split(/[\s,]+/)
        : [];

    const normalized = rawList
      .map((item) => (typeof item === "string" ? item.trim().toUpperCase() : ""))
      .filter(Boolean);

    return Array.from(new Set(normalized)).filter((perm) =>
      CLIENT_PERMISSIONS.includes(perm) || perm.startsWith("CLIENTS:"),
    );
  } catch {
    return [];
  }
}

export default function ClientesLayout({
  children,
  migas = [],
  onPermisosChange,
}) {
  const router = useRouter();
  const [permisos, setPermisos] = useState([]);
  const [cargandoPermisos, setCargandoPermisos] = useState(true);

  useEffect(() => {
    let cancelado = false;
    queueMicrotask(() => {
      if (cancelado) return;
      const permisosToken = extraerPermisosDelToken();
      setPermisos(permisosToken);
      setCargandoPermisos(false);
      if (onPermisosChange) onPermisosChange(permisosToken);
    });
    return () => {
      cancelado = true;
    };
  }, [onPermisosChange]);

  const puedeLeer = permisos.includes("CLIENTS:READ");

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Barra institucional superior */}
      <header
        style={{ backgroundColor: "#8C2E2E" }}
        className="text-white border-b border-[#732525] px-4 sm:px-8 py-3 flex items-center justify-between"
      >
        <nav
          aria-label="Navegación principal"
          className="flex items-center space-x-6 text-sm font-medium"
        >
          <Link
            href="/menu_modulos"
            className="text-red-100 hover:text-white transition focus:outline-none focus:ring-2 focus:ring-white rounded px-1"
          >
            Inicio
          </Link>
          <Link
            href="/clientes"
            className="text-white font-semibold border-b-2 border-white pb-1 focus:outline-none focus:ring-2 focus:ring-white rounded-t px-1"
          >
            Clientes
          </Link>
          <Link
            href="/auditorias"
            className="text-red-100 hover:text-white transition hidden sm:inline focus:outline-none focus:ring-2 focus:ring-white rounded px-1"
          >
            Auditorías
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => router.push("/menu_modulos")}
          className="px-3 py-1 bg-[#732525] text-white text-xs rounded-md hover:bg-black/30 focus:outline-none focus:ring-2 focus:ring-white"
        >
          Menú de módulos
        </button>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
        {/* Migas de pan */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
          <nav aria-label="Ruta de navegación" className="text-xs text-gray-500">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/menu_modulos" className="hover:text-gray-800 underline">
                  Módulos
                </Link>
              </li>
              <li>/</li>
              <li>
                <Link href="/clientes" className="hover:text-gray-800 underline">
                  Clientes
                </Link>
              </li>
              {migas.map((miga, idx) => (
                <React.Fragment key={idx}>
                  <li>/</li>
                  <li className="text-gray-700 font-medium">{miga}</li>
                </React.Fragment>
              ))}
            </ol>
          </nav>
        </div>

        {/* Control de acceso denegado sin CLIENTS:READ */}
        {cargandoPermisos ? (
          <div role="status" className="p-10 text-sm text-gray-500 text-center">
            Verificando permisos de acceso...
          </div>
        ) : !puedeLeer ? (
          <div
            role="alert"
            className="max-w-md mx-auto my-14 bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm"
          >
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 text-[#8C2E2E] flex items-center justify-center font-bold text-xl">
              !
            </div>
            <h1 className="text-lg font-bold text-gray-900 mb-1">Acceso denegado</h1>
            <p className="text-sm text-gray-600 mb-6">
              No cuentas con el permiso{" "}
              <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">CLIENTS:READ</code> para
              consultar el módulo de Clientes.
            </p>
            <button
              type="button"
              onClick={() => router.push("/menu_modulos")}
              className="px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8C2E2E]"
            >
              Volver al menú
            </button>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
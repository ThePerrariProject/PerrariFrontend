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
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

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
    <div className="min-h-screen overflow-x-hidden bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Barra institucional superior */}
      <header
        style={{ backgroundColor: "#8C2E2E" }}
        className="text-white border-b border-[#732525] px-4 sm:px-6 lg:px-8 py-3"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-6 min-w-0">
            <button
              type="button"
              aria-label={menuMovilAbierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuMovilAbierto}
              onClick={() => setMenuMovilAbierto((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md text-white hover:bg-black/15 transition focus:outline-none focus:ring-2 focus:ring-white shrink-0"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                {menuMovilAbierto ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                )}
              </svg>
            </button>

            <nav
              aria-label="Navegación principal"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              <Link
                href="/menu_modulos"
                className="text-red-100 hover:text-white transition focus:outline-none focus:ring-2 focus:ring-white rounded px-1 whitespace-nowrap"
              >
                Inicio
              </Link>
              <Link
                href="/clientes"
                className="text-white font-semibold border-b-2 border-white pb-1 focus:outline-none focus:ring-2 focus:ring-white rounded-t px-1 whitespace-nowrap"
              >
                Clientes
              </Link>
              <Link
                href="/auditorias"
                className="text-red-100 hover:text-white transition focus:outline-none focus:ring-2 focus:ring-white rounded px-1 whitespace-nowrap"
              >
                Auditorías
              </Link>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => router.push("/menu_modulos")}
            className="min-h-[44px] md:min-h-[34px] px-3 py-1.5 bg-[#732525] text-white text-xs font-medium rounded-md hover:bg-black/30 focus:outline-none focus:ring-2 focus:ring-white whitespace-nowrap shrink-0"
          >
            Menú de módulos
          </button>
        </div>

        {/* Menú colapsable en móvil */}
        {menuMovilAbierto && (
          <nav
            aria-label="Navegación móvil"
            className="md:hidden mt-3 pt-3 border-t border-white/15 flex flex-col gap-1 text-sm font-medium"
          >
            <Link
              href="/menu_modulos"
              onClick={() => setMenuMovilAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md text-red-100 hover:bg-black/10 hover:text-white transition"
            >
              Inicio
            </Link>
            <Link
              href="/clientes"
              onClick={() => setMenuMovilAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md bg-black/20 text-white font-semibold transition"
            >
              Clientes
            </Link>
            <Link
              href="/auditorias"
              onClick={() => setMenuMovilAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md text-red-100 hover:bg-black/10 hover:text-white transition"
            >
              Auditorías
            </Link>
          </nav>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 min-w-0">
        {/* Migas de pan */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
          <nav aria-label="Ruta de navegación" className="text-xs text-gray-500 min-w-0">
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
                  <li className="text-gray-700 font-medium break-words">{miga}</li>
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
            className="w-full max-w-md mx-auto my-8 sm:my-14 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 text-center shadow-sm"
          >
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 text-[#8C2E2E] flex items-center justify-center font-bold text-xl">
              !
            </div>
            <h1 className="text-lg font-bold text-gray-900 mb-1">Acceso denegado</h1>
            <p className="text-sm text-gray-600 mb-6 break-words">
              No cuentas con el permiso{" "}
              <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">CLIENTS:READ</code> para
              consultar el módulo de Clientes.
            </p>
            <button
              type="button"
              onClick={() => router.push("/menu_modulos")}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8C2E2E]"
            >
              Volver al menú
            </button>
          </div>
        ) : (
          <div className="min-w-0">{children}</div>
        )}
      </main>
    </div>
  );
}
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  obtenerPermisosActuales,
  alternarPermisoSimulado,
} from "../_services/clientesService";

export default function ClientesLayout({
  children,
  migas = [],
  onPermisosChange,
}) {
  const router = useRouter();
  const [permisos, setPermisos] = useState([]);
  const [cargandoPermisos, setCargandoPermisos] = useState(true);

  useEffect(() => {
    const actuales = obtenerPermisosActuales();
    setPermisos(actuales);
    setCargandoPermisos(false);
    if (onPermisosChange) onPermisosChange(actuales);
  }, [onPermisosChange]);

  const handleTogglePermiso = (permiso) => {
    const nuevos = alternarPermisoSimulado(permiso);
    setPermisos(nuevos);
    if (onPermisosChange) onPermisosChange(nuevos);
  };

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
        {/* Migas de pan y barra simuladora de permisos (QA) */}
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

          {/* [BACKEND] Remover este bloque simulador cuando los permisos vengan de la sesión real */}
          <div
            role="region"
            aria-label="Simulador de permisos de sesión"
            className="flex flex-wrap items-center gap-2 text-xs bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-xs"
          >
            <span className="text-gray-500 font-medium">Permisos simulados:</span>
            {["CLIENTS:READ", "CLIENTS:CREATE", "CLIENTS:UPDATE"].map((perm) => {
              const activo = permisos.includes(perm);
              const etiqueta = perm.split(":")[1];
              return (
                <button
                  key={perm}
                  type="button"
                  onClick={() => handleTogglePermiso(perm)}
                  aria-pressed={activo}
                  className={`px-2 py-0.5 rounded border font-mono text-[11px] transition focus:outline-none focus:ring-2 focus:ring-[#8C2E2E] ${
                    activo
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold"
                      : "bg-gray-100 text-gray-400 border-gray-200 line-through"
                  }`}
                >
                  {etiqueta}
                </button>
              );
            })}
          </div>
        </div>

        {/* Control de acceso denegado sin CLIENTS:READ */}
        {!cargandoPermisos && !puedeLeer ? (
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
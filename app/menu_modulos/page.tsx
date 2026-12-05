"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

type IconProps = React.SVGProps<SVGSVGElement>;

const ShoppingCartIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h2l2.2 11.2a2 2 0 002 1.6h8.6a2 2 0 002-1.6L21 8H6M10 21h.01M18 21h.01" />
  </svg>
);
const CubeIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l9 5v8l-9 5-9-5V8l9-5zM3.5 8.2L12 13l8.5-4.8M12 13v8" />
  </svg>
);
const UserGroupIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 20v-1.5a4 4 0 00-4-4H7a4 4 0 00-4 4V20m7-9a4 4 0 110-8 4 4 0 010 8zm7-7.5a4 4 0 010 7.7m2 3.3a4 4 0 013 3.9V20" />
  </svg>
);
const UserIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 21a8 8 0 00-16 0m8-10a4 4 0 100-8 4 4 0 000 8z" />
  </svg>
);
const ShieldCheckIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
  </svg>
);
const MagnifyingGlassIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path strokeLinecap="round" d="m16 16 5 5" />
  </svg>
);
const UserCircleIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="9" r="3" />
    <path strokeLinecap="round" d="M6.5 18a6 6 0 0111 0" />
  </svg>
);
const MenuIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
  </svg>
);
const CloseIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
  </svg>
);

function extraerPermisosToken(): string[] {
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
        .call(atob(padded), (c: string) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join(""),
    );

    const parsed = JSON.parse(jsonPayload);
    const rawClaim =
      parsed?.permission ??
      parsed?.permissions ??
      parsed?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ??
      [];

    const lista = Array.isArray(rawClaim)
      ? rawClaim
      : typeof rawClaim === "string"
        ? rawClaim.split(/[\s,]+/)
        : [];

    return Array.from(
      new Set(
        lista
          .map((item) => (typeof item === "string" ? item.trim().toUpperCase() : ""))
          .filter(Boolean),
      ),
    );
  } catch {
    return [];
  }
}

export default function DashboardModules() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("Todos");
  const [searchTerm, setSearchTerm] = useState("");
  const [permisos, setPermisos] = useState<string[]>([]);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    let cancelado = false;
    queueMicrotask(() => {
      if (!cancelado) {
        setPermisos(extraerPermisosToken());
      }
    });
    return () => {
      cancelado = true;
    };
  }, []);

  const modules = [
    {
      id: "ventas",
      title: "Ventas",
      category: "Ventas",
      icon: ShoppingCartIcon,
      path: "/ventas",
    },
    {
      id: "inventario",
      title: "Inventario",
      category: "Ventas",
      icon: CubeIcon,
      path: "/inventarios",
    },
    {
      id: "clientes",
      title: "Clientes",
      category: "Ventas",
      icon: UserGroupIcon,
      path: "/clientes",
      requiredPermission: "CLIENTS:READ",
    },
    {
      id: "personal",
      title: "Personal",
      category: "Administración",
      icon: UserIcon,
      path: "/personal",
    },
    {
      id: "auditorias",
      title: "Auditorías",
      category: "Administración",
      icon: ShieldCheckIcon,
      path: "/auditorias",
    },
  ];

  const tabs = ["Todos", "Ventas", "Administración"];

  const filteredModules = modules.filter((mod) => {
    if (mod.requiredPermission && !permisos.includes(mod.requiredPermission)) {
      return false;
    }
    const matchesTab = activeTab === "Todos" || mod.category === activeTab;
    const matchesSearch = mod.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8F9FA] text-gray-800 font-sans">
      {/* 1. Navbar Superior */}
      <header
        style={{ backgroundColor: "#8C2E2E" }}
        className="text-white border-b border-[#732525] px-4 sm:px-6 lg:px-8 py-3"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label={menuAbierto ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
              aria-expanded={menuAbierto}
              onClick={() => setMenuAbierto((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md text-white hover:bg-black/15 transition focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              {menuAbierto ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>

            <nav
              aria-label="Navegación principal"
              className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium"
            >
              <a href="#" className="text-white font-semibold border-b-2 border-white pb-1 whitespace-nowrap">
                Inicio
              </a>
              <a href="#" className="text-red-100 hover:text-white transition whitespace-nowrap">
                Inventario
              </a>
              <a href="#" className="text-red-100 hover:text-white transition whitespace-nowrap">
                Reportes
              </a>
              <a href="#" className="text-red-100 hover:text-white transition whitespace-nowrap">
                Configuración
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-1 md:flex-initial justify-end min-w-0">
            <div className="relative flex-1 sm:flex-initial min-w-0 max-w-xs">
              <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="search"
                aria-label="Búsqueda módulos"
                placeholder="Búsqueda módulos"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-56 lg:w-64 min-h-[44px] md:min-h-[38px] pl-9 pr-3 py-1.5 bg-[#F1F3F5] text-xs sm:text-sm md:text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-white/70 text-gray-700"
              />
            </div>

            <button
              type="button"
              aria-label="Perfil de usuario"
              onClick={() => router.push("/mi-cuenta")}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-full bg-[#F1F3F5] hover:bg-white text-gray-700 transition shrink-0"
            >
              <UserCircleIcon className="w-5 h-5" />
            </button>

            <button
              type="button"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] md:min-h-[36px] px-3 py-1.5 bg-[#E9ECEF] text-xs font-medium text-gray-700 rounded-md hover:bg-white transition shrink-0"
            >
              Contacto
            </button>
          </div>
        </div>

        {/* Menú desplegable en móvil y tableta vertical */}
        {menuAbierto && (
          <nav
            aria-label="Navegación móvil"
            className="md:hidden mt-3 pt-3 border-t border-white/15 flex flex-col gap-1 text-sm font-medium"
          >
            <a
              href="#"
              onClick={() => setMenuAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md bg-black/15 text-white font-semibold"
            >
              Inicio
            </a>
            <a
              href="#"
              onClick={() => setMenuAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md text-red-100 hover:bg-black/10 hover:text-white transition"
            >
              Inventario
            </a>
            <a
              href="#"
              onClick={() => setMenuAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md text-red-100 hover:bg-black/10 hover:text-white transition"
            >
              Reportes
            </a>
            <a
              href="#"
              onClick={() => setMenuAbierto(false)}
              className="min-h-[44px] px-3 flex items-center rounded-md text-red-100 hover:bg-black/10 hover:text-white transition"
            >
              Configuración
            </a>
            <button
              type="button"
              onClick={() => setMenuAbierto(false)}
              className="sm:hidden min-h-[44px] px-3 mt-1 flex items-center justify-center rounded-md bg-[#E9ECEF] text-xs font-semibold text-gray-800 hover:bg-white transition"
            >
              Contacto
            </button>
          </nav>
        )}
      </header>

      {/* 2. Contenido Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-5 sm:mb-6">
          Selecciona un módulo
        </h1>

        {/* Pestañas de Filtro */}
        <div
          role="tablist"
          aria-label="Categorías de módulos"
          className="flex flex-wrap gap-2 mb-6 sm:mb-8"
        >
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[44px] sm:min-h-[38px] px-4 py-1.5 text-xs sm:text-sm md:text-xs font-medium rounded-md transition ${
                activeTab === tab
                  ? "bg-[#E9ECEF] text-gray-900 font-semibold shadow-sm"
                  : "bg-white text-gray-500 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Grid de Módulos (1 col en móvil, 2 en sm, 4 en md+) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {filteredModules.map((module) => {
            const IconComponent = module.icon;
            return (
              <div
                key={module.id}
                role="button"
                tabIndex={0}
                onClick={() => router.push(module.path)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    router.push(module.path);
                  }
                }}
                className="group cursor-pointer bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col h-48 sm:h-56 focus:outline-none focus:ring-2 focus:ring-[#8C2E2E]"
              >
                {/* Área Superior con Fondo Gris Claro e Icono Línea Fina */}
                <div className="bg-[#F3F4F6] flex-1 flex items-center justify-center group-hover:bg-[#E5E7EB] transition-colors">
                  <IconComponent className="w-10 h-10 text-gray-400 stroke-1 group-hover:scale-105 group-hover:text-gray-600 transition-all" />
                </div>

                {/* Área Inferior con el Nombre del Módulo */}
                <div className="p-4 bg-white border-t border-gray-100">
                  <h3 className="text-xs sm:text-sm md:text-xs font-bold text-gray-800">
                    {module.title}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
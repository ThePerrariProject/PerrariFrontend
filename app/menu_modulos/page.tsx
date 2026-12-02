"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
type IconProps = React.SVGProps<SVGSVGElement>;

const BuildingStorefrontIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M5 10v10h14V10M3 10l2-6h14l2 6M9 20v-6h6v6M7 7h.01M12 7h.01M17 7h.01" />
  </svg>
);
const ShoppingCartIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h2l2.2 11.2a2 2 0 002 1.6h8.6a2 2 0 002-1.6L21 8H6M10 21h.01M18 21h.01" />
  </svg>
);
const WrenchScrewdriverIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14 7l3 3m-1-7a5 5 0 01-6.5 6.5L4 15a2.1 2.1 0 103 3l5.5-5.5A5 5 0 0019 6l-3 3-3-3 3-3z" />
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
const ChartBarIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 20V10h4v10H4zm6 0V4h4v16h-4zm6 0v-7h4v7h-4zM2 20h20" />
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

  // Lista de los 8 módulos del Proyecto Perrari coincidiendo con la imagen
  const modules = [
    {
      id: "compras",
      title: "Compras y proveedores",
      category: "Administración",
      icon: BuildingStorefrontIcon,
      path: "/compras",
    },
    {
      id: "ventas",
      title: "Ventas y rentas",
      category: "Ventas",
      icon: ShoppingCartIcon,
      path: "/ventas",
    },
    {
      id: "refacciones",
      title: "Refacciones",
      category: "Servicio",
      icon: WrenchScrewdriverIcon,
      path: "/refacciones",
    },
    {
      id: "inventario",
      title: "Inventario",
      category: "Ventas",
      icon: CubeIcon,
      path: "/inventario",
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
      id: "finanzas",
      title: "Finanzas y contabilidad",
      category: "Administración",
      icon: ChartBarIcon,
      path: "/finanzas",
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

  // Filtros de categoría según las pestañas
  const tabs = ["Todos", "Ventas", "Servicio", "Administración"];

  // Filtrado dinámico por permiso, pestaña y buscador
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
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* 1. Navbar Superior */}
      <header style={{ backgroundColor: "#8C2E2E" }} className="text-white border-b border-[#732525] px-8 py-3 flex items-center justify-between">
        <nav className="flex items-center space-x-8 text-sm font-medium">
          <a href="#" className="text-white font-semibold border-b-2 border-white pb-1">
            Inicio
          </a>
          <a href="#" className="text-red-100 hover:text-white transition">
            Inventario
          </a>
          <a href="#" className="text-red-100 hover:text-white transition">
            Reportes
          </a>
          <a href="#" className="text-red-100 hover:text-white transition">
            Configuración
          </a>
        </nav>
        <div className="flex items-center space-x-4">
          {/* Buscador de módulos */}
          <div className="relative">
            <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Búsqueda módulos"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 bg-[#F1F3F5] text-xs rounded-md w-64 focus:outline-none focus:ring-1 focus:ring-gray-400 text-gray-700"
            />
          </div>

          {/* Icono de usuario y botón de contacto */}
          <button className="p-1.5 rounded-full hover:bg-gray-100 text-gray-600">
            <UserCircleIcon className="w-6 h-6" />
          </button>
          <button className="px-3 py-1.5 bg-[#E9ECEF] text-xs font-medium text-gray-700 rounded-md hover:bg-gray-300 transition">
            Contacto
          </button>
        </div>
      </header>

      {/* 2. Contenido Principal */}
      <main className="max-w-7xl mx-auto px-8 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Selecciona un módulo
        </h1>

        {/* Pestañas de Filtro */}
        <div className="flex space-x-2 mb-8">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition ${
                activeTab === tab
                  ? "bg-[#E9ECEF] text-gray-900 font-semibold shadow-sm"
                  : "bg-white text-gray-500 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Grid de Módulos (2 Filas x 4 Columnas) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {filteredModules.map((module) => {
            const IconComponent = module.icon;
            return (
              <div
                key={module.id}
                onClick={() => router.push(module.path)}
                className="group cursor-pointer bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col h-56"
              >
                {/* Área Superior con Fondo Gris Claro e Icono Línea Fina */}
                <div className="bg-[#F3F4F6] flex-1 flex items-center justify-center group-hover:bg-[#E5E7EB] transition-colors">
                  <IconComponent className="w-10 h-10 text-gray-400 stroke-1 group-hover:scale-105 group-hover:text-gray-600 transition-all" />
                </div>

                {/* Área Inferior con el Nombre del Módulo */}
                <div className="p-4 bg-white border-t border-gray-100">
                  <h3 className="text-xs font-bold text-gray-800">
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
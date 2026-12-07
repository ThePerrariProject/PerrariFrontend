"use client";

import { useEffect, useState } from "react";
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

    return Array.from(
      new Set(
        rawList
          .map((item) => (typeof item === "string" ? item.trim().toUpperCase() : ""))
          .filter(Boolean),
      ),
    ).filter((perm) => CLIENT_PERMISSIONS.includes(perm) || perm.startsWith("CLIENTS:"));
  } catch {
    return [];
  }
}

export default function ClientesLayout({ children, onPermisosChange }) {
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
      onPermisosChange?.(permisosToken);
    });

    return () => {
      cancelado = true;
    };
  }, [onPermisosChange]);

  const puedeLeer = permisos.includes("CLIENTS:READ");

  if (cargandoPermisos) {
    return (
      <div role="status" className="p-10 text-sm text-gray-500 text-center">
        Verificando permisos de acceso...
      </div>
    );
  }

  if (!puedeLeer) {
    return (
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
          className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-[#8C2E2E] text-white text-sm font-medium rounded-md hover:bg-[#732525]"
        >
          Volver al menú
        </button>
      </div>
    );
  }

  return <div className="min-w-0">{children}</div>;
}
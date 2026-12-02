"use client";

import Link from "next/link";
import { BellIcon, SearchIcon, UserIcon } from "../ui/Icons";
import { useSalesPermissions } from "../../ventas/_lib/session";

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] text-[var(--ui-text-2,#2b2b2b)] hover:bg-[var(--ui-hover,#f5f3f0)] focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#922f2f)]";

/**
 * Barra superior del sistema (según la definición de contenido).
 * Si el layout raíz del proyecto ya la incluye, quita este componente de AppShell.
 */
export default function TopBar() {
  const { can } = useSalesPermissions();
  return (
    <header className="border-b border-[var(--ui-border,#e4e2df)] bg-[var(--ui-surface,#fff)] print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <nav aria-label="Principal" className="flex items-center gap-5 text-xs">
          <Link href="/menu_modulos" className="font-bold text-[var(--ui-text,#000)]">
            Inicio
          </Link>
          {can("SALES:READ") && (
            <span className="flex items-center gap-3">
              <Link
                href="/ventas"
                className="text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#000)]"
              >
                Ventas
              </Link>
              <Link
                href="/ventas/cotizaciones"
                className="text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#000)]"
              >
                Cotizaciones
              </Link>
            </span>
          )}
          <Link
            href="#"
            className="text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#000)]"
          >
            Blog
          </Link>
          <Link
            href="#"
            className="text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#000)]"
          >
            Contacto
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <label className="relative hidden sm:block">
            <span className="sr-only">Buscar</span>
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-muted,#6f6f6f)]" />
            <input
              type="search"
              placeholder="Buscar…"
              className="h-9 w-44 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-field,#fafafa)] pl-8 pr-2 text-xs outline-none focus:border-[var(--ui-accent,#922f2f)] focus:ring-2 focus:ring-[var(--ui-accent,#922f2f)]/20"
            />
          </label>
          <button type="button" aria-label="Notificaciones" className={iconButton}>
            <BellIcon />
          </button>
          <Link href="/mi-cuenta" aria-label="Mi cuenta" className={iconButton}>
            <UserIcon />
          </Link>
          <button
            type="button"
            className="h-9 whitespace-nowrap rounded-md bg-[var(--ui-chip,#ececec)] px-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--ui-text,#111)] hover:bg-[var(--ui-chip-hover,#dedede)] focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#922f2f)] sm:px-3"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon, SearchIcon, UserIcon } from "../ui/Icons";
import { useSalesPermissions, notifySalesSessionChanged } from "../../ventas/_lib/session";
import { notifySessionChanged } from "../../inventarios/_lib/session";

const iconButton =
  "flex min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 sm:min-h-0 sm:min-w-0 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] text-[var(--ui-text-2,#2b2b2b)] hover:bg-[var(--ui-hover,#f5f3f0)] focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#8c2e2e)]";

/**
 * Barra superior del sistema (según la definición de contenido).
 * Si el layout raíz del proyecto ya la incluye, quita este componente de AppShell.
 */
export default function TopBar() {
  const { can } = useSalesPermissions();
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();

  function handleLogout() {
    localStorage.clear();
    sessionStorage.clear();
    notifySalesSessionChanged();
    notifySessionChanged();
    router.replace("/");
    router.refresh();
  }

  return (
    <header className="border-b border-[var(--ui-border,#e4e2df)] bg-[var(--ui-surface,#fff)] print:hidden">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4 py-1.5">
        <div className="flex items-center gap-2 sm:gap-5 min-w-0">
          <button
            type="button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex min-h-[44px] min-w-[44px] md:hidden shrink-0 items-center justify-center rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] text-xs font-bold text-[var(--ui-text,#111)] hover:bg-[var(--ui-hover,#f5f3f0)] focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#8c2e2e)]"
          >
            {menuOpen ? "✕" : "☰"}
          </button>

          <Link
            href="/menu_modulos"
            className="min-h-[44px] md:min-h-0 flex items-center whitespace-nowrap text-xs font-bold text-[var(--ui-text,#111)]"
          >
            Inicio
          </Link>

          <nav
            aria-label="Principal"
            className="hidden md:flex items-center gap-4 lg:gap-5 text-xs"
          >
            {can("SALES:READ") && (
              <span className="flex items-center gap-3">
                <Link
                  href="/ventas"
                  className="whitespace-nowrap text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#111)]"
                >
                  Ventas
                </Link>
                <Link
                  href="/ventas/cotizaciones"
                  className="whitespace-nowrap text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#111)]"
                >
                  Cotizaciones
                </Link>
              </span>
            )}
            <Link
              href="#"
              className="whitespace-nowrap text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#111)]"
            >
              Blog
            </Link>
            <Link
              href="#"
              className="whitespace-nowrap text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#111)]"
            >
              Contacto
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <label className="relative hidden lg:block">
            <span className="sr-only">Buscar</span>
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-muted,#6f6f6f)]" />
            <input
              type="search"
              placeholder="Buscar…"
              className="h-9 w-44 rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-field,#fafafa)] pl-8 pr-2 text-xs text-[var(--ui-text,#111)] outline-none focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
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
            onClick={handleLogout}
            className="min-h-[44px] sm:h-9 sm:min-h-0 whitespace-nowrap rounded-md bg-[var(--ui-chip,#ececec)] px-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--ui-chip-text,#4a4a4a)] hover:bg-[var(--ui-chip-hover,#dedede)] focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#8c2e2e)] sm:px-3"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden border-t border-[var(--ui-border,#e4e2df)] bg-[var(--ui-surface,#fff)] px-3 py-2 flex flex-col gap-1 text-xs"
        >
          <Link
            href="/menu_modulos"
            onClick={() => setMenuOpen(false)}
            className="min-h-[44px] px-3 flex items-center rounded-md font-bold text-[var(--ui-text,#111)] hover:bg-[var(--ui-hover,#f5f3f0)]"
          >
            Inicio
          </Link>
          {can("SALES:READ") && (
            <>
              <Link
                href="/ventas"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] px-3 flex items-center rounded-md text-[var(--ui-text-2,#2b2b2b)] hover:bg-[var(--ui-hover,#f5f3f0)]"
              >
                Ventas
              </Link>
              <Link
                href="/ventas/cotizaciones"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] px-3 flex items-center rounded-md text-[var(--ui-text-2,#2b2b2b)] hover:bg-[var(--ui-hover,#f5f3f0)]"
              >
                Cotizaciones
              </Link>
            </>
          )}
          <Link
            href="#"
            onClick={() => setMenuOpen(false)}
            className="min-h-[44px] px-3 flex items-center rounded-md text-[var(--ui-text-2,#2b2b2b)] hover:bg-[var(--ui-hover,#f5f3f0)]"
          >
            Blog
          </Link>
          <Link
            href="#"
            onClick={() => setMenuOpen(false)}
            className="min-h-[44px] px-3 flex items-center rounded-md text-[var(--ui-text-2,#2b2b2b)] hover:bg-[var(--ui-hover,#f5f3f0)]"
          >
            Contacto
          </Link>
        </nav>
      )}
    </header>
  );
}
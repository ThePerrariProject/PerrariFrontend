import Link from "next/link";
import { BellIcon, SearchIcon, UserIcon } from "../ui/Icons";

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-md border border-[#d9d9d9] bg-white text-[#2b2b2b] hover:bg-[#f5f3f0] focus-visible:outline-2 focus-visible:outline-[#922f2f]";

/**
 * Barra superior del sistema (según la definición de contenido).
 * Si el layout raíz del proyecto ya la incluye, quita este componente de AppShell.
 */
export default function TopBar() {
  return (
    <header className="border-b border-[#e4e2df] bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <nav aria-label="Principal" className="flex items-center gap-5 text-xs">
          <Link href="/" aria-current="page" className="font-bold text-black">
            Inicio
          </Link>
          <Link href="#" className="text-[#6f6f6f] hover:text-black">
            Blog
          </Link>
          <Link href="#" className="text-[#6f6f6f] hover:text-black">
            Contacto
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <label className="relative hidden sm:block">
            <span className="sr-only">Buscar</span>
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f6f6f]" />
            <input
              type="search"
              placeholder="Buscar…"
              className="h-9 w-44 rounded-md border border-[#d9d9d9] bg-[#fafafa] pl-8 pr-2 text-xs outline-none focus:border-[#922f2f] focus:ring-2 focus:ring-[#922f2f]/20"
            />
          </label>
          <button type="button" aria-label="Notificaciones" className={iconButton}>
            <BellIcon />
          </button>
          <Link href="/mi-cuenta/contrasena" aria-label="Mi cuenta" className={iconButton}>
            <UserIcon />
          </Link>
          <button
            type="button"
            className="h-9 whitespace-nowrap rounded-md bg-[#ececec] px-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#111] hover:bg-[#dedede] focus-visible:outline-2 focus-visible:outline-[#922f2f] sm:px-3"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}

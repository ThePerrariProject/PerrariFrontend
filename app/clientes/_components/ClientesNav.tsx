"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ClientesNav() {
  const pathname = usePathname();
  const isAuditorias = pathname.startsWith("/auditorias");

  return (
    <nav
      aria-label="Secciones de Clientes"
      className="mb-5 border-b border-[var(--ui-border,#e4e2df)] print:hidden"
    >
      <ul className="-mb-px flex gap-1">
        <li>
          <Link
            href="/clientes"
            aria-current={!isAuditorias ? "page" : undefined}
            className={`inline-block border-b-2 px-3 py-2.5 text-xs font-bold uppercase ${
              !isAuditorias
                ? "border-[var(--ui-accent,#922f2f)] text-[var(--ui-text,#111)]"
                : "border-transparent text-[var(--ui-muted,#6f6f6f)]"
            }`}
          >
            Clientes
          </Link>
        </li>
        <li>
          <Link
            href="/auditorias"
            aria-current={isAuditorias ? "page" : undefined}
            className={`inline-block border-b-2 px-3 py-2.5 text-xs font-bold uppercase ${
              isAuditorias
                ? "border-[var(--ui-accent,#922f2f)] text-[var(--ui-text,#111)]"
                : "border-transparent text-[var(--ui-muted,#6f6f6f)]"
            }`}
          >
            Auditorías
          </Link>
        </li>
      </ul>
    </nav>
  );
}

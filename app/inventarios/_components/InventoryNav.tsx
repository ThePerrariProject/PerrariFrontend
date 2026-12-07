"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FEATURES } from "../_lib/features";
import { ROUTES } from "../_lib/routes";

const TABS = [
  { key: "vehicles", label: "Vehículos", href: ROUTES.vehicles },
  { key: "stock", label: "Existencias", href: ROUTES.stock },
  { key: "branches", label: "Sucursales", href: ROUTES.branches },
] as const;

function currentTab(pathname: string) {
  if (pathname.startsWith(ROUTES.stock)) return "stock";
  if (pathname.startsWith(ROUTES.branches)) return "branches";
  return "vehicles";
}

/** Navegación entre las secciones del módulo. */
export default function InventoryNav() {
  const active = currentTab(usePathname());
  return (
    <nav aria-label="Secciones de Inventarios" className="mb-5 border-b border-[var(--ui-border,#e4e2df)]">
      <ul className="-mb-px flex flex-wrap gap-1">
        {TABS.filter((tab) => tab.key !== "stock" || FEATURES.stockSummary).map((tab) => {
          const isActive = tab.key === active;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-block border-b-2 px-3 py-2.5 text-xs font-bold uppercase tracking-[0.04em] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ui-accent,#922f2f)] ${
                  isActive
                    ? "border-[var(--ui-accent,#922f2f)] text-[var(--ui-text,#111)]"
                    : "border-transparent text-[var(--ui-muted,#6f6f6f)] hover:text-[var(--ui-text,#111)]"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

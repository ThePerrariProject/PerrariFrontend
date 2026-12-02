"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSalesPermissions } from "../_lib/session";
import { ROUTES } from "../_lib/routes";

export default function SalesNav(){const pathname=usePathname();const {can}=useSalesPermissions();if(!can("SALES:READ"))return null;const quotes=pathname.startsWith(ROUTES.quotes);return<nav aria-label="Secciones de Ventas" className="mb-5 border-b border-[var(--ui-border,#e4e2df)] print:hidden"><ul className="-mb-px flex gap-1"><li><Link href={ROUTES.sales} aria-current={!quotes?"page":undefined} className={`inline-block border-b-2 px-3 py-2.5 text-xs font-bold uppercase ${!quotes?"border-[var(--ui-accent,#922f2f)] text-[var(--ui-text,#111)]":"border-transparent text-[var(--ui-muted,#6f6f6f)]"}`}>Ventas</Link></li><li><Link href={ROUTES.quotes} aria-current={quotes?"page":undefined} className={`inline-block border-b-2 px-3 py-2.5 text-xs font-bold uppercase ${quotes?"border-[var(--ui-accent,#922f2f)] text-[var(--ui-text,#111)]":"border-transparent text-[var(--ui-muted,#6f6f6f)]"}`}>Cotizaciones</Link></li></ul></nav>}

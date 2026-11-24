import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

export function PageHeader({
  crumbs,
  title,
  actions,
}: {
  crumbs: Crumb[];
  title: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5">
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[var(--ui-text,#111)]">{title}</h1>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Tarjeta blanca de bordes redondeados, como en el resto del sistema. */
export function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border border-[var(--ui-border,#e4e2df)] bg-[var(--ui-surface,#fff)] p-4 shadow-sm sm:p-5 ${className}`}>
      {title && <h2 className="mb-4 text-base font-semibold text-[var(--ui-text,#111)]">{title}</h2>}
      {children}
    </section>
  );
}

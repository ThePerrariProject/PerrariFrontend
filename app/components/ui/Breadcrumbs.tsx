import Link from "next/link";

export interface Crumb {
  label: string;
  /** Sin href = nivel actual. */
  href?: string;
}

// Ruta de navegación en gris y letra pequeña. Cada nivel es un enlace; el separador es una diagonal.
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="mb-2 text-xs text-[var(--ui-muted,#6f6f6f)]">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-[var(--ui-text,#000)] hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

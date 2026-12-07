import { Button } from "./Button";

/** Paginación con botones Anterior/Siguiente y páginas cercanas. No muestra nada si hay una sola página. */
export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const set = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...set].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push("gap");
    items.push(p);
  });

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-end gap-1.5">
      <Button onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Anterior
      </Button>
      {items.map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-[var(--ui-muted,#6f6f6f)]">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Página ${item}`}
            className={`h-9 min-w-9 rounded-md px-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent,#922f2f)] ${
              item === page
                ? "bg-[var(--ui-text,#111)] text-[var(--ui-surface,#fff)]"
                : "border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] text-[var(--ui-text,#111)] hover:bg-[var(--ui-hover,#f5f3f0)]"
            }`}
          >
            {item}
          </button>
        ),
      )}
      <Button onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Siguiente
      </Button>
    </nav>
  );
}

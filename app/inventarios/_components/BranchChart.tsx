import { useId } from "react";
import type { StockByBranch } from "../_lib/types";
import { mutedText } from "../_lib/classes";

/**
 * Gráfico de barras horizontales: unidades por sucursal.
 * Cada barra lleva su cifra escrita (no depende del color) y el gráfico tiene una descripción
 * completa para lectores de pantalla. Los colores salen del tema, así que se lee en modo claro y oscuro.
 */
export function BranchChart({ data }: { data: StockByBranch[] }) {
  const captionId = useId();
  const descId = useId();
  const max = Math.max(1, ...data.map((d) => d.total));
  const description = `Gráfico de barras con las unidades por sucursal. ${data
    .map((d) => `${d.branchName}: ${d.total} ${d.total === 1 ? "unidad" : "unidades"}`)
    .join(". ")}.`;

  return (
    <figure aria-labelledby={captionId} aria-describedby={descId}>
      <figcaption id={captionId} className="mb-3 text-sm font-semibold">
        Unidades por sucursal
      </figcaption>
      <p id={descId} className="sr-only">
        {description}
      </p>
      <ul aria-hidden="true" className="space-y-3">
        {data.map((d) => (
          <li key={d.branchId} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 text-sm sm:grid-cols-[12rem_1fr_3rem]">
            <span className="truncate">{d.branchName}</span>
            <span className="h-4 overflow-hidden rounded-sm bg-[var(--ui-bar-track,#e4e2df)]">
              <span
                className="block h-full rounded-sm bg-[var(--ui-bar,#922f2f)]"
                style={{ width: `${(d.total / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-semibold tabular-nums">{d.total}</span>
          </li>
        ))}
      </ul>
      <p className={`mt-3 text-xs ${mutedText}`}>Incluye todas las unidades de cada sucursal, sin importar su estatus.</p>
    </figure>
  );
}

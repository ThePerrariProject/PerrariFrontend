"use client";

import Link from "next/link";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { BranchChart } from "./BranchChart";
import { lineBorder, mainText, mutedText, rowLine, tableHead } from "../_lib/classes";
import { STATUS_LABELS, STATUS_LABELS_PLURAL, STATUS_ORDER } from "../_lib/dictionaries";
import { obtenerExistencias } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import { FEATURES } from "../_lib/features";
import { errorTitle, isForbidden } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";

const cardClass = `block rounded-lg border ${lineBorder} bg-[var(--ui-surface,#fff)] p-4 shadow-sm hover:bg-[var(--ui-hover,#f5f3f0)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent,#922f2f)]`;

function Skeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <p className={`mb-3 text-sm ${mutedText}`}>Cargando existencias…</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-[var(--ui-row-line,#eeeceb)]" />
        ))}
      </div>
    </div>
  );
}

function StockSummaryContent() {
  const { profile, can } = usePermissions();
  const query = useAsyncData(() => obtenerExistencias(), profile.id);
  const data = query.data;

  const header = (
    <PageHeader
      crumbs={[
        { label: "Inicio", href: ROUTES.home },
        { label: "Elección", href: ROUTES.modules },
        { label: "Inventarios", href: ROUTES.vehicles },
        { label: "Existencias" },
      ]}
      title="Resumen de existencias"
      actions={
        <>
          <Button onClick={query.reload} disabled={query.loading}>
            {query.loading ? "Actualizando…" : "Actualizar"}
          </Button>
          <ButtonLink href={ROUTES.vehicles}>Ver vehículos</ButtonLink>
        </>
      }
    />
  );

  if (!can("VEHICLES:READ") || isForbidden(query.error)) {
    return (
      <>
        {header}
        <SinPermiso backHref={ROUTES.modules} />
      </>
    );
  }

  return (
    <>
      {header}
      {query.loading && !data ? (
        <Skeleton />
      ) : query.error && !data ? (
        <div className="space-y-3">
          <Alert tone="error">{errorTitle(query.error)}</Alert>
          <Button onClick={query.reload}>Reintentar</Button>
        </div>
      ) : data ? (
        <div className="space-y-4">
          {!!query.error && <Alert tone="error">No fue posible actualizar las cifras. Se muestran las últimas obtenidas.</Alert>}

          <section aria-labelledby="existencias-estatus">
            <h2 id="existencias-estatus" className="sr-only">
              Unidades por estatus
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <li>
                <Link href={ROUTES.vehicles} className={cardClass} aria-label={`Ver las ${data.total} unidades en total`}>
                  <span className={`block text-xs font-semibold ${mutedText}`}>Total de unidades</span>
                  <span className={`mt-1 block text-3xl font-bold tabular-nums ${mainText}`}>{data.total}</span>
                </Link>
              </li>
              {STATUS_ORDER.map((status) => (
                <li key={status}>
                  <Link
                    href={ROUTES.vehiclesFiltered({ status })}
                    className={cardClass}
                    aria-label={`Ver ${data.totals[status]} unidades: ${STATUS_LABELS_PLURAL[status].toLowerCase()}`}
                  >
                    <span className={`block text-xs font-semibold ${mutedText}`}>{STATUS_LABELS_PLURAL[status]}</span>
                    <span className={`mt-1 block text-3xl font-bold tabular-nums ${mainText}`}>{data.totals[status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <Card title="Por sucursal y estatus">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <caption className="sr-only">Unidades por sucursal y estatus. Cada cifra abre el listado filtrado.</caption>
                <thead>
                  <tr className={tableHead}>
                    <th scope="col" className="py-2 pr-3 font-semibold">Sucursal</th>
                    {STATUS_ORDER.map((s) => (
                      <th key={s} scope="col" className="py-2 pr-3 text-right font-semibold">
                        {STATUS_LABELS[s]}
                      </th>
                    ))}
                    <th scope="col" className="py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byBranch.map((b) => (
                    <tr key={b.branchId} className={`border-b ${rowLine} last:border-0`}>
                      <th scope="row" className="py-3 pr-3 font-semibold">
                        {b.branchName}
                        {!b.isActive && <span className={`ml-1.5 text-xs font-normal ${mutedText}`}>(inactiva)</span>}
                      </th>
                      {STATUS_ORDER.map((s) => (
                        <td key={s} className="py-3 pr-3 text-right tabular-nums">
                          {b.counts[s] > 0 ? (
                            <Link
                              href={ROUTES.vehiclesFiltered({ branch: b.branchId, status: s })}
                              className="font-semibold text-[var(--ui-accent,#922f2f)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#922f2f)]"
                              aria-label={`${b.counts[s]} unidades ${STATUS_LABELS[s].toLowerCase()} en ${b.branchName}`}
                            >
                              {b.counts[s]}
                            </Link>
                          ) : (
                            <span className={mutedText}>0</span>
                          )}
                        </td>
                      ))}
                      <td className="py-3 text-right tabular-nums">
                        <Link
                          href={ROUTES.vehiclesFiltered({ branch: b.branchId })}
                          className="font-bold text-[var(--ui-accent,#922f2f)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#922f2f)]"
                          aria-label={`Ver las ${b.total} unidades de ${b.branchName}`}
                        >
                          {b.total}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <BranchChart data={data.byBranch} />
          </Card>
        </div>
      ) : null}
    </>
  );
}

/** Mientras la API no tenga un endpoint de existencias, la sección se oculta (ver features.ts). */
export default function StockSummary() {
  if (FEATURES.stockSummary) return <StockSummaryContent />;
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios", href: ROUTES.vehicles },
          { label: "Existencias" },
        ]}
        title="Resumen de existencias"
      />
      <div className="space-y-3">
        <Alert tone="info">El resumen de existencias todavía no está disponible.</Alert>
        <ButtonLink href={ROUTES.vehicles}>Ver vehículos</ButtonLink>
      </div>
    </>
  );
}

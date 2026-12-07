"use client";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { SelectField, TextField } from "../../components/ui/Fields";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { ESTADOS_COTIZACION } from "../_lib/dictionaries";
import { formatDate, formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { errorTitle, type CotizacionEstado } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { listarCotizaciones } from "../_lib/ventas-service";
import ProfileSwitcher from "./ProfileSwitcher";

const SIZE = 8;

export default function QuotesList() {
  const { can } = useSalesPermissions();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CotizacionEstado | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const query = useAsyncData(() => listarCotizaciones({ search, status, page, pageSize: SIZE }), JSON.stringify({ search, status, page }));
  if (!can("SALES:READ")) return <><ProfileSwitcher /><SinPermiso backHref={ROUTES.modules} /></>; 
  const data = query.data;
  const totalPages = data ? Math.ceil(data.total / SIZE) : 1;
  return (
    <>
      <ProfileSwitcher />
      <PageHeader crumbs={[{ label: "Inicio", href: ROUTES.home }, { label: "Ventas", href: ROUTES.sales }, { label: "Cotizaciones" }]} title="Cotizaciones" actions={can("SALES:CREATE") ? <ButtonLink href={ROUTES.quoteNew} variant="primary">Nueva cotización</ButtonLink> : undefined} />
      <Card>
        <form role="search" className="mb-5 grid gap-3 sm:grid-cols-[2fr_1fr]" onSubmit={(e) => e.preventDefault()}>
          <TextField id="quote-search" label="Buscar" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Folio, cliente o VIN" />
          <SelectField id="quote-status" label="Estado" value={status} onChange={(e) => { setStatus(e.target.value as CotizacionEstado | "ALL"); setPage(1); }}>
            <option value="ALL">Todos</option>
            {Object.entries(ESTADOS_COTIZACION).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </SelectField>
        </form>
        {query.loading ? <p role="status">Cargando cotizaciones…</p> : query.error ? <Alert tone="error">{errorTitle(query.error)}</Alert> : !data?.items.length ? <p className="text-sm">No hay cotizaciones para mostrar.</p> : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Listado de cotizaciones</caption>
                <thead><tr className="border-b border-[var(--ui-border,#e4e2df)] text-xs text-[var(--ui-muted,#6f6f6f)]"><th className="py-2 pr-3">Folio</th><th className="py-2 pr-3">Cliente</th><th className="py-2 pr-3">Vehículo</th><th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Enganche</th><th className="py-2 pr-3">Plazo</th><th className="py-2 pr-3">Vigencia</th><th>Estado</th></tr></thead>
                <tbody>{data.items.map((quote) => <tr key={quote.id} className="border-b border-[var(--ui-row-line,#eeeceb)] last:border-0"><td className="py-3 pr-3"><Link className="font-bold text-[var(--ui-accent,#922f2f)]" href={ROUTES.quote(quote.id)}>{quote.folio}</Link></td><td className="py-3 pr-3">{quote.client.name}</td><td className="py-3 pr-3">{quote.vehicle.brand} {quote.vehicle.model}</td><td className="py-3 pr-3">{formatMoney(quote.total)}</td><td className="py-3 pr-3">{formatMoney(quote.downPayment)}</td><td className="py-3 pr-3">{quote.termMonths === 0 ? "Contado" : `${quote.termMonths} meses`}</td><td className="py-3 pr-3">{formatDate(quote.validUntil)}</td><td><Badge tone={quote.status === "ACTIVE" ? "success" : quote.status === "CANCELLED" ? "danger" : quote.status === "EXPIRED" ? "warning" : "info"}>{ESTADOS_COTIZACION[quote.status]}</Badge></td></tr>)}</tbody>
              </table>
            </div>
            <ul className="space-y-3 md:hidden">{data.items.map((quote) => <li key={quote.id} className="rounded-md border border-[var(--ui-border,#e4e2df)] p-3"><Link className="font-bold text-[var(--ui-accent,#922f2f)]" href={ROUTES.quote(quote.id)}>{quote.folio}</Link><p>{quote.client.name}</p><p className="text-sm">{quote.vehicle.brand} {quote.vehicle.model}</p><p className="font-semibold">{formatMoney(quote.total)}</p><Badge tone={quote.status === "ACTIVE" ? "success" : quote.status === "CANCELLED" ? "danger" : quote.status === "EXPIRED" ? "warning" : "info"}>{ESTADOS_COTIZACION[quote.status]}</Badge></li>)}</ul>
            <div className="mt-4"><Pagination page={page} totalPages={totalPages} onChange={setPage} /></div>
          </>
        )}
      </Card>
    </>
  );
}

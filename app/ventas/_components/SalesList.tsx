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
import { ESTADOS_VENTA, METODOS_PAGO } from "../_lib/dictionaries";
import { formatDate, formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { errorTitle, type MetodoPago, type VentaEstado } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { listarVentas } from "../_lib/ventas-service";
import ProfileSwitcher from "./ProfileSwitcher";

const SIZE = 8;

export default function SalesList() {
  const { can } = useSalesPermissions();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<VentaEstado | "ALL">("ALL");
  const [payment, setPayment] = useState<MetodoPago | "ALL">("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [advisor, setAdvisor] = useState("");
  const [page, setPage] = useState(1);
  const query = useAsyncData(() => listarVentas({ search, status, paymentMethod: payment, dateFrom: from, dateTo: to, advisor, page, pageSize: SIZE }), JSON.stringify({ search, status, payment, page, from, to, advisor }));
  if (!can("SALES:READ")) return <><ProfileSwitcher /><SinPermiso backHref={ROUTES.modules} /></>;
  const data = query.data;
  const totalPages = data ? Math.ceil(data.total / SIZE) : 1;

  return (
    <>
      <ProfileSwitcher />
      <PageHeader crumbs={[{ label: "Inicio", href: ROUTES.home }, { label: "Ventas" }]} title="Ventas" actions={can("SALES:CREATE") ? <ButtonLink href={ROUTES.salesNew} variant="primary">Nueva venta</ButtonLink> : undefined} />
      <Card>
        <form role="search" aria-label="Filtros de ventas" onSubmit={(e) => e.preventDefault()} className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <TextField id="sales-search" label="Buscar" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Folio, cliente o VIN" />
          <SelectField id="sales-status" label="Estado" value={status} onChange={(e) => { setStatus(e.target.value as VentaEstado | "ALL"); setPage(1); }}><option value="ALL">Todos</option><option value="COMPLETED">Completada</option><option value="PENDING_PAYMENT">Pendiente de pago</option><option value="CANCELLED">Cancelada</option></SelectField>
          <SelectField id="sales-payment" label="Método de pago" value={payment} onChange={(e) => { setPayment(e.target.value as MetodoPago | "ALL"); setPage(1); }}><option value="ALL">Todos</option>{Object.entries(METODOS_PAGO).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</SelectField>
          <TextField id="sales-from" label="Desde" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          <TextField id="sales-to" label="Hasta" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          <TextField id="sales-advisor" label="Asesor" value={advisor} onChange={(e) => { setAdvisor(e.target.value); setPage(1); }} placeholder="Nombre del asesor" />
        </form>
        {query.loading ? <p role="status" className="text-sm text-[var(--ui-muted,#6f6f6f)]">Cargando ventas…</p> : query.error ? <Alert tone="error">{errorTitle(query.error)}</Alert> : !data?.items.length ? <p className="text-sm">No hay ventas para mostrar.</p> : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Listado de ventas</caption>
                <thead><tr className="border-b border-[var(--ui-border,#e4e2df)] text-xs text-[var(--ui-muted,#6f6f6f)]"><th className="py-2 pr-3">Folio</th><th className="py-2 pr-3">Fecha</th><th className="py-2 pr-3">Cliente</th><th className="py-2 pr-3">Vehículo</th><th className="py-2 pr-3">Asesor</th><th className="py-2 pr-3">Pago</th><th className="py-2 pr-3">Total</th><th className="py-2">Estado</th></tr></thead>
                <tbody>{data.items.map((sale) => <tr key={sale.id} className="border-b border-[var(--ui-row-line,#eeeceb)] last:border-0"><td className="py-3 pr-3"><Link className="font-bold text-[var(--ui-accent,#922f2f)]" href={ROUTES.sale(sale.id)}>{sale.folio}</Link></td><td className="py-3 pr-3">{formatDate(sale.date)}</td><td className="py-3 pr-3">{sale.client.name}</td><td className="py-3 pr-3">{sale.vehicle.brand} {sale.vehicle.model}<span className="block text-xs text-[var(--ui-muted,#6f6f6f)]">{sale.vehicle.vin}</span></td><td className="py-3 pr-3">{sale.advisorName}</td><td className="py-3 pr-3">{METODOS_PAGO[sale.paymentMethod]}</td><td className="py-3 pr-3 font-semibold">{formatMoney(sale.total)}</td><td className="py-3"><Badge tone={sale.status === "COMPLETED" ? "success" : sale.status === "CANCELLED" ? "danger" : "warning"}>{ESTADOS_VENTA[sale.status]}</Badge></td></tr>)}</tbody>
              </table>
            </div>
            <ul className="space-y-3 md:hidden" aria-label="Listado de ventas">{data.items.map((sale) => <li key={sale.id} className="rounded-md border border-[var(--ui-border,#e4e2df)] p-3"><Link className="font-bold text-[var(--ui-accent,#922f2f)]" href={ROUTES.sale(sale.id)}>{sale.folio}</Link><p className="text-sm">{sale.client.name}</p><p className="text-sm">{sale.vehicle.brand} {sale.vehicle.model} · {sale.vehicle.vin}</p><p className="mt-1 text-sm font-semibold">{formatMoney(sale.total)}</p><Badge tone={sale.status === "COMPLETED" ? "success" : sale.status === "CANCELLED" ? "danger" : "warning"}>{ESTADOS_VENTA[sale.status]}</Badge></li>)}</ul>
            <div className="mt-4"><Pagination page={page} totalPages={totalPages} onChange={setPage} /></div>
          </>
        )}
      </Card>
    </>
  );
}

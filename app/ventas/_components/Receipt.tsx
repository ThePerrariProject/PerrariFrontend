"use client";

import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { ESTADOS_VENTA, METODOS_PAGO } from "../_lib/dictionaries";
import { formatDateTime, formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { errorTitle, type Venta } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { obtenerVenta } from "../_lib/ventas-service";
import ProfileSwitcher from "./ProfileSwitcher";

export default function Receipt({ id }: { id: string }) {
  const { can } = useSalesPermissions();
  const query = useAsyncData(() => obtenerVenta(id), id);

  if (!can("SALES:READ")) {
    return (
      <>
        <ProfileSwitcher />
        <SinPermiso backHref={ROUTES.modules} />
      </>
    );
  }
  if (query.loading) return <p role="status">Cargando comprobante…</p>;
  if (query.error) return <Alert tone="error">{errorTitle(query.error)}</Alert>;

  const sale = query.data as Venta;

  return (
    <>
      <div className="print:hidden">
        <ProfileSwitcher />
        <PageHeader
          crumbs={[
            { label: "Inicio", href: ROUTES.home },
            { label: "Ventas", href: ROUTES.sales },
            { label: sale.folio, href: ROUTES.sale(sale.id) },
            { label: "Comprobante" },
          ]}
          title="Comprobante comercial"
          actions={
            <>
              <ButtonLink href={ROUTES.sale(sale.id)}>Volver a venta</ButtonLink>
              <Button onClick={() => window.print()} variant="primary">
                Imprimir
              </Button>
            </>
          }
        />
      </div>
      <Card className="print:border-0 print:p-0 print:shadow-none">
        <article className="mx-auto max-w-3xl text-sm">
          <header className="mb-6 flex items-start justify-between border-b border-[var(--ui-border,#e4e2df)] pb-4">
            <div>
              <h1 className="text-xl font-bold">Perrari Automotriz</h1>
              <p className="text-[var(--ui-muted,#6f6f6f)]">Comprobante comercial</p>
            </div>
            <div className="text-right">
              <p className="font-bold">{sale.folio}</p>
              <p>{formatDateTime(sale.date)}</p>
              <div className="mt-1">
                <Badge
                  tone={
                    sale.status === "COMPLETED"
                      ? "success"
                      : sale.status === "CANCELLED"
                        ? "danger"
                        : "warning"
                  }
                >
                  {ESTADOS_VENTA[sale.status]}
                </Badge>
              </div>
            </div>
          </header>
          <section className="grid gap-5 sm:grid-cols-2">
            <div>
              <h2 className="mb-1 font-bold">Datos del cliente</h2>
              <p>{sale.client.name}</p>
              <p>RFC: {sale.client.rfc}</p>
              <p>{sale.client.address}</p>
              <p>{sale.client.phone}</p>
            </div>
            <div>
              <h2 className="mb-1 font-bold">Datos del vehículo</h2>
              <p>
                {sale.vehicle.brand} {sale.vehicle.model} · {sale.vehicle.year}
              </p>
              <p>Color: {sale.vehicle.color}</p>
              <p>VIN: {sale.vehicle.vin}</p>
            </div>
          </section>
          <table className="mt-6 w-full">
            <tbody>
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Monto total</th>
                <td className="py-3 text-right font-semibold">{formatMoney(sale.total)}</td>
              </tr>
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Enganche</th>
                <td className="py-3 text-right">{formatMoney(sale.downPayment)}</td>
              </tr>
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Monto financiado</th>
                <td className="py-3 text-right">{formatMoney(sale.financedAmount)}</td>
              </tr>
              {sale.monthlyPayment !== null && (
                <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                  <th className="py-3 text-left font-medium">Mensualidad estimada</th>
                  <td className="py-3 text-right">{formatMoney(sale.monthlyPayment)}</td>
                </tr>
              )}
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Método de pago</th>
                <td className="py-3 text-right">{METODOS_PAGO[sale.paymentMethod]}</td>
              </tr>
              <tr>
                <th className="py-3 text-left font-medium">Asesor</th>
                <td className="py-3 text-right">{sale.advisorName}</td>
              </tr>
            </tbody>
          </table>
        </article>
      </Card>
    </>
  );
}

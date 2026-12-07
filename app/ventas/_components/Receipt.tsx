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
import { errorTitle, type ComprobanteVenta } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { obtenerComprobante } from "../_lib/ventas-service";

export default function Receipt({ id }: { id: string }) {
  const { can } = useSalesPermissions();
  const query = useAsyncData(() => obtenerComprobante(id), id);

  if (!can("SALES:READ")) {
    return <SinPermiso backHref={ROUTES.modules} />;
  }
  if (query.loading) return <p role="status">Cargando comprobante…</p>;
  if (query.error) return <Alert tone="error">{errorTitle(query.error)}</Alert>;

  const receipt = query.data as ComprobanteVenta;

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          crumbs={[
            { label: "Inicio", href: ROUTES.home },
            { label: "Ventas", href: ROUTES.sales },
            { label: receipt.saleNumber, href: ROUTES.sale(id) },
            { label: "Comprobante" },
          ]}
          title="Comprobante comercial"
          actions={
            <>
              <ButtonLink href={ROUTES.sale(id)}>Volver a venta</ButtonLink>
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
              <p className="font-bold">{receipt.saleNumber}</p>
              <p>Venta: {formatDateTime(receipt.saleDate)}</p>
              <p className="text-xs text-[var(--ui-muted,#6f6f6f)]">
                Emitido: {formatDateTime(receipt.issuedAt)}
              </p>
              <div className="mt-1">
                <Badge
                  tone={
                    receipt.status === "COMPLETED"
                      ? "success"
                      : receipt.status === "CANCELLED"
                        ? "danger"
                        : "warning"
                  }
                >
                  {ESTADOS_VENTA[receipt.status]}
                </Badge>
              </div>
            </div>
          </header>
          <section className="grid gap-5 sm:grid-cols-2">
            <div>
              <h2 className="mb-1 font-bold">Datos del cliente</h2>
              <p>{receipt.client.name}</p>
              <p>RFC: {receipt.client.rfc}</p>
              <p>{receipt.client.phone}</p>
              <p>{receipt.client.email}</p>
            </div>
            <div>
              <h2 className="mb-1 font-bold">Datos del vehículo</h2>
              <p>
                {receipt.vehicle.brand} {receipt.vehicle.model} · {receipt.vehicle.year}
              </p>
              <p>Color: {receipt.vehicle.color || "—"}</p>
              <p>VIN: {receipt.vehicle.vin}</p>
            </div>
          </section>
          <table className="mt-6 w-full">
            <tbody>
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Monto total</th>
                <td className="py-3 text-right font-semibold">{formatMoney(receipt.totalAmount)}</td>
              </tr>
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Enganche</th>
                <td className="py-3 text-right">{formatMoney(receipt.downPayment)}</td>
              </tr>
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Saldo pendiente</th>
                <td className="py-3 text-right">{formatMoney(receipt.balanceDue)}</td>
              </tr>
              {receipt.quotationNumber && (
                <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                  <th className="py-3 text-left font-medium">Cotización</th>
                  <td className="py-3 text-right">{receipt.quotationNumber}</td>
                </tr>
              )}
              <tr className="border-b border-[var(--ui-row-line,#eeeceb)]">
                <th className="py-3 text-left font-medium">Método de pago</th>
                <td className="py-3 text-right">{METODOS_PAGO[receipt.paymentMethod]}</td>
              </tr>
              <tr>
                <th className="py-3 text-left font-medium">Asesor</th>
                <td className="py-3 text-right">{receipt.advisorName}</td>
              </tr>
            </tbody>
          </table>
        </article>
      </Card>
    </>
  );
}

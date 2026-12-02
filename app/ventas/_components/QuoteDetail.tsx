"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { ESTADOS_COTIZACION } from "../_lib/dictionaries";
import { formatDate, formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { errorTitle, type Cotizacion } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { cancelarCotizacion, obtenerCotizacion } from "../_lib/ventas-service";
import ProfileSwitcher from "./ProfileSwitcher";

export default function QuoteDetail({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const created = params.get("created") === "1";
  const { can } = useSalesPermissions();
  const query = useAsyncData(() => obtenerCotizacion(id), id);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!can("SALES:READ")) {
    return (
      <>
        <ProfileSwitcher />
        <SinPermiso backHref={ROUTES.modules} />
      </>
    );
  }
  if (query.loading) return <p role="status">Cargando cotización…</p>;
  if (query.error) return <Alert tone="error">{errorTitle(query.error)}</Alert>;

  const quote = query.data as Cotizacion;
  const paymentParam = quote.termMonths > 0 ? "FINANCING" : "CASH";

  return (
    <>
      <ProfileSwitcher />
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Ventas", href: ROUTES.sales },
          { label: "Cotizaciones", href: ROUTES.quotes },
          { label: quote.folio },
        ]}
        title={`Cotización ${quote.folio}`}
      />
      {created && (
        <div className="mb-4">
          <Alert tone="success">Cotización creada correctamente.</Alert>
        </div>
      )}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Badge
            tone={
              quote.status === "ACTIVE"
                ? "success"
                : quote.status === "CANCELLED"
                  ? "danger"
                  : quote.status === "EXPIRED"
                    ? "warning"
                    : "info"
            }
          >
            {ESTADOS_COTIZACION[quote.status]}
          </Badge>
          <div className="flex flex-wrap gap-4 text-sm text-[var(--ui-muted,#6f6f6f)]">
            <span>Fecha: {formatDate(quote.date)}</span>
            <span>Vigencia: {formatDate(quote.validUntil)}</span>
            <span>Asesor: {quote.advisorName}</span>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Detail
            title="Cliente"
            lines={[quote.client.name, quote.client.rfc, quote.client.phone, quote.client.email]}
          />
          <Detail
            title="Vehículo"
            lines={[`${quote.vehicle.brand} ${quote.vehicle.model} ${quote.vehicle.year}`, quote.vehicle.color, quote.vehicle.vin]}
          />
        </div>
        <div className="mt-5 grid gap-3 rounded-md border border-[var(--ui-border,#e4e2df)] p-4 sm:grid-cols-2 lg:grid-cols-5">
          <Summary label="Total" value={formatMoney(quote.total)} />
          <Summary label="Enganche" value={formatMoney(quote.downPayment)} />
          <Summary label="A financiar" value={formatMoney(quote.financedAmount)} />
          <Summary label="Plazo" value={quote.termMonths === 0 ? "Contado" : `${quote.termMonths} meses`} />
          <Summary
            label="Mensualidad"
            value={quote.monthlyPayment === null ? "No aplica" : formatMoney(quote.monthlyPayment)}
          />
        </div>
        {quote.status === "ACTIVE" && (
          <div className="mt-5 flex flex-wrap gap-2">
            {can("SALES:CREATE") && (
              <ButtonLink
                href={`${ROUTES.salesNew}?cotizacion=${quote.id}&cliente=${quote.client.id}&vehiculo=${quote.vehicle.id}&enganche=${quote.downPayment}&metodo=${paymentParam}`}
                variant="primary"
              >
                Convertir en venta
              </ButtonLink>
            )}
            {can("SALES:UPDATE") && (
              <Button variant="danger" onClick={() => setOpen(true)}>
                Cancelar cotización
              </Button>
            )}
          </div>
        )}
        <ConfirmDialog
          open={open}
          title="Cancelar cotización"
          confirmLabel="Cancelar cotización"
          tone="danger"
          busy={busy}
          error={error}
          onClose={() => {
            setOpen(false);
            setError(null);
          }}
          onConfirm={async () => {
            setBusy(true);
            setError(null);
            try {
              await cancelarCotizacion(quote.id);
              setOpen(false);
              router.refresh();
              query.reload();
            } catch (err) {
              setError(errorTitle(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          La cotización quedará cancelada y ya no podrá convertirse en venta.
        </ConfirmDialog>
      </Card>
    </>
  );
}

function Detail({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-bold">{title}</h2>
      {lines.map((line, i) => (
        <p key={i} className="text-sm text-[var(--ui-text-2,#2b2b2b)]">
          {line}
        </p>
      ))}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-[var(--ui-muted,#6f6f6f)]">{label}</p>
      <p className="mt-1 font-bold">{value}</p>
    </div>
  );
}

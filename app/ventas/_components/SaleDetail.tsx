"use client";

import { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { TextAreaField } from "../../components/ui/Fields";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { ESTADOS_VENTA, METODOS_PAGO } from "../_lib/dictionaries";
import { formatDateTime, formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { errorTitle, type Venta } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { cancelarVenta, obtenerVenta } from "../_lib/ventas-service";
import ProfileSwitcher from "./ProfileSwitcher";

export default function SaleDetail({ id }: { id: string }) {
  const { can, profile } = useSalesPermissions();
  const query = useAsyncData(() => obtenerVenta(id), id);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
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
  if (query.loading) return <p role="status">Cargando venta…</p>;
  if (query.error) return <Alert tone="error">{errorTitle(query.error)}</Alert>;

  const sale = query.data as Venta;
  const canCancel =
    can("SALES:DELETE") &&
    sale.status !== "CANCELLED" &&
    (profile.id === "admin" || sale.advisorId === profile.userId);

  return (
    <>
      <ProfileSwitcher />
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Ventas", href: ROUTES.sales },
          { label: sale.folio },
        ]}
        title={`Venta ${sale.folio}`}
        actions={<ButtonLink href={ROUTES.receipt(sale.id)}>Ver comprobante</ButtonLink>}
      />
      <Card>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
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
          <p className="text-sm text-[var(--ui-muted,#6f6f6f)]">Fecha: {formatDateTime(sale.date)}</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <Detail
            title="Cliente"
            lines={[sale.client.name, sale.client.rfc, sale.client.phone, sale.client.email]}
          />
          <Detail
            title="Vehículo"
            lines={[`${sale.vehicle.brand} ${sale.vehicle.model} ${sale.vehicle.year}`, sale.vehicle.color, sale.vehicle.vin]}
          />
          <Detail
            title="Operación"
            lines={[`Asesor: ${sale.advisorName}`, `Pago: ${METODOS_PAGO[sale.paymentMethod]}`]}
          />
        </div>
        <div className="mt-5 grid gap-3 rounded-md border border-[var(--ui-border,#e4e2df)] p-4 sm:grid-cols-4">
          <Summary label="Total" value={formatMoney(sale.total)} />
          <Summary label="Enganche" value={formatMoney(sale.downPayment)} />
          <Summary label="Financiado" value={formatMoney(sale.financedAmount)} />
          <Summary
            label="Mensualidad"
            value={sale.monthlyPayment === null ? "No aplica" : formatMoney(sale.monthlyPayment)}
          />
        </div>
        {sale.reason && (
          <div className="mt-4">
            <Alert tone="error">Motivo de cancelación: {sale.reason}</Alert>
          </div>
        )}
        {canCancel && (
          <div className="mt-5 flex gap-2">
            <Button
              variant="danger"
              onClick={() => {
                setReason("");
                setError(null);
                setOpen(true);
              }}
            >
              Cancelar venta
            </Button>
          </div>
        )}
        <ConfirmDialog
          open={open}
          title="Cancelar venta"
          confirmLabel="Cancelar venta"
          tone="danger"
          busy={busy}
          error={error}
          confirmDisabled={!reason.trim()}
          onClose={() => {
            setOpen(false);
            setError(null);
          }}
          onConfirm={async () => {
            setBusy(true);
            setError(null);
            try {
              await cancelarVenta(id, { reason });
              setOpen(false);
              query.reload();
            } catch (err) {
              setError(errorTitle(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="mb-3">El vehículo volverá a quedar disponible. Indique el motivo de la cancelación.</p>
          <TextAreaField
            id="cancel-reason"
            label="Motivo"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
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

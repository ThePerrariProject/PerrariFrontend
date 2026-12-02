"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { SelectField, TextField } from "../../components/ui/Fields";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { ServiceError, errorTitle, type VehiculoVenta } from "../_lib/types";
import { buscarClientes, buscarVehiculosDisponibles, crearCotizacion } from "../_lib/ventas-service";
import { calcularMensualidad } from "../_lib/validation";
import ProfileSwitcher from "./ProfileSwitcher";

export default function QuoteForm() {
  const router = useRouter();
  const { can } = useSalesPermissions();
  const canRead = can("SALES:READ");
  const canCreate = can("SALES:CREATE");

  const [clientSearch, setClientSearch] = useState("");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [clientId, setClientId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState<VehiculoVenta | null>(null);
  const [down, setDown] = useState(0);
  const [term, setTerm] = useState(0);
  const [valid, setValid] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 15);
    return date.toISOString().slice(0, 10);
  });
  const [clients, setClients] = useState<Awaited<ReturnType<typeof buscarClientes>>>([]);
  const [vehicles, setVehicles] = useState<Awaited<ReturnType<typeof buscarVehiculosDisponibles>>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const fields = error instanceof ServiceError ? error.fieldErrors : undefined;

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    buscarClientes(clientSearch)
      .then((data) => {
        if (!cancelled) setClients(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [clientSearch, canRead]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    buscarVehiculosDisponibles(vehicleSearch)
      .then((data) => {
        if (!cancelled) setVehicles(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [vehicleSearch, canRead]);

  const vehicle = vehicles.find((item) => item.id === vehicleId) ?? (selectedVehicle?.id === vehicleId ? selectedVehicle : null);
  const calculation = vehicle
    ? {
        total: vehicle.salePrice,
        downPayment: down,
        financedAmount: Math.max(0, vehicle.salePrice - down),
        monthlyPayment: calcularMensualidad(vehicle.salePrice, down, term),
      }
    : null;

  if (!canCreate || !canRead) {
    return (
      <>
        <ProfileSwitcher />
        <SinPermiso backHref={canRead ? ROUTES.sales : ROUTES.modules} />
      </>
    );
  }

  return (
    <>
      <ProfileSwitcher />
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Ventas", href: ROUTES.sales },
          { label: "Cotizaciones", href: ROUTES.quotes },
          { label: "Nueva" },
        ]}
        title="Nueva cotización"
      />
      <Card>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError(undefined);
            try {
              const validUntil = valid ? new Date(`${valid}T23:59:59`).toISOString() : "";
              const quote = await crearCotizacion({
                clientId,
                vehicleId,
                downPayment: down,
                termMonths: term,
                validUntil,
              });
              router.push(`${ROUTES.quote(quote.id)}?created=1`);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
          className="grid gap-5"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-3">
              <TextField
                id="client-search"
                label="Buscar cliente"
                value={clientSearch}
                onChange={(event) => setClientSearch(event.target.value)}
                placeholder="Nombre o RFC"
              />
              <SelectField
                id="client-id"
                label="Cliente"
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                error={fields?.clientId}
              >
                <option value="">Seleccione un cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name} · {client.rfc}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="grid gap-3">
              <TextField
                id="vehicle-search"
                label="Buscar vehículo"
                value={vehicleSearch}
                onChange={(event) => setVehicleSearch(event.target.value)}
                placeholder="VIN, marca o modelo"
              />
              <SelectField
                id="vehicle-id"
                label="Vehículo disponible"
                value={vehicleId}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setVehicleId(nextId);
                  setSelectedVehicle(vehicles.find((item) => item.id === nextId) ?? null);
                }}
                error={fields?.vehicleId}
              >
                <option value="">Seleccione un vehículo</option>
                {vehicles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.brand} {item.model} · {item.vin}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>
          {vehicle && (
            <Alert tone="info">
              Precio de venta: <strong>{formatMoney(vehicle.salePrice)}</strong>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              id="down-payment"
              label="Enganche"
              type="number"
              min="0"
              step="0.01"
              value={Number.isNaN(down) ? "" : down}
              onChange={(event) => setDown(event.target.value === "" ? 0 : Number(event.target.value))}
              error={fields?.downPayment}
            />
            <SelectField
              id="term"
              label="Plazo"
              value={term}
              onChange={(event) => setTerm(Number(event.target.value))}
              error={fields?.termMonths}
            >
              <option value={0}>Contado</option>
              {[12, 24, 36, 48, 60].map((months) => (
                <option key={months} value={months}>
                  {months} meses
                </option>
              ))}
            </SelectField>
            <TextField
              id="valid-until"
              label="Vigencia"
              type="date"
              value={valid}
              onChange={(event) => setValid(event.target.value)}
              error={fields?.validUntil}
            />
          </div>
          {calculation && (
            <div className="grid gap-3 rounded-md border border-[var(--ui-border,#e4e2df)] p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Summary label="Monto total" value={formatMoney(calculation.total)} />
              <Summary label="Enganche" value={formatMoney(calculation.downPayment)} />
              <Summary label="Monto a financiar" value={formatMoney(calculation.financedAmount)} />
              {calculation.monthlyPayment !== null && (
                <Summary label="Mensualidad estimada" value={formatMoney(calculation.monthlyPayment)} />
              )}
            </div>
          )}
          {error instanceof Error && !fields && <Alert tone="error">{errorTitle(error)}</Alert>}
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Guardando…" : "Guardar cotización"}
            </Button>
          </div>
        </form>
      </Card>
    </>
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

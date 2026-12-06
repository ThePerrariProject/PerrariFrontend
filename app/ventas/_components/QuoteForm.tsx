"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { SearchSuggestionField, SelectField, TextField } from "../../components/ui/Fields";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { formatMoney } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { ServiceError, errorTitle, type SimulacionCotizacion, type VehiculoVenta } from "../_lib/types";
import {
  buscarClientes,
  buscarVehiculosDisponibles,
  crearCotizacion,
  simularCotizacion,
} from "../_lib/ventas-service";
import { calcularMensualidad } from "../_lib/validation";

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
  const [simulation, setSimulation] = useState<SimulacionCotizacion | null>(null);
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

  const vehicle =
    vehicles.find((item) => item.id === vehicleId) ??
    (selectedVehicle?.id === vehicleId ? selectedVehicle : null);

  // Simulación oficial en el servidor (usa la tasa configurada en el backend).
  useEffect(() => {
    if (!canRead || !vehicleId) return;
    if (term > 0 && vehicle && down >= vehicle.salePrice) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      simularCotizacion(vehicleId, down, term)
        .then((res) => {
          if (!cancelled) setSimulation(res);
        })
        .catch(() => {
          if (!cancelled) setSimulation(null);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [vehicleId, down, term, canRead, vehicle]);

  const calculation = vehicle
    ? simulation && simulation.vehicleId === vehicle.id && simulation.termMonths === term
      ? simulation
      : {
          vehicleId: vehicle.id,
          total: vehicle.salePrice,
          downPayment: term === 0 ? vehicle.salePrice : down,
          financedAmount: term === 0 ? 0 : Math.max(0, vehicle.salePrice - down),
          termMonths: term,
          monthlyPayment: calcularMensualidad(vehicle.salePrice, down, term),
          annualInterestRate: 12,
        }
    : null;

  if (!canCreate || !canRead) {
    return <SinPermiso backHref={canRead ? ROUTES.sales : ROUTES.modules} />;
  }

  return (
    <>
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
              const quote = await crearCotizacion({
                clientId,
                vehicleId,
                downPayment: term === 0 ? undefined : down,
                termMonths: term,
                validUntil: valid || undefined,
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
              <SearchSuggestionField
                id="client-search"
                label="Buscar cliente"
                value={clientSearch}
                onChange={setClientSearch}
                onSelect={(client) => {
                  setClientId(client.id);
                  setClientSearch(client.label);
                }}
                options={clients.map((client) => ({
                  id: client.id,
                  label: client.name,
                  description: client.rfc,
                }))}
                placeholder="Nombre o RFC"
                emptyMessage="No se encontraron clientes"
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
                  <option key={client.id} value={client.id}>{client.name} · {client.rfc}</option>
                ))}
              </SelectField>
            </div>
            <div className="grid gap-3">
              <SearchSuggestionField
                id="vehicle-search"
                label="Buscar vehículo"
                value={vehicleSearch}
                onChange={setVehicleSearch}
                onSelect={(vehicle) => {
                  setVehicleId(vehicle.id);
                  setVehicleSearch(vehicle.label);
                  setSimulation(null);
                  setSelectedVehicle(vehicles.find((item) => item.id === vehicle.id) ?? null);
                }}
                options={vehicles.map((item) => ({
                  id: item.id,
                  label: `${item.brand} ${item.model} · ${item.year}`,
                  description: item.vin,
                }))}
                placeholder="VIN, marca o modelo"
                emptyMessage="No hay vehículos disponibles"
              />
              <SelectField
                id="vehicle-id"
                label="Vehículo disponible"
                value={vehicleId}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setVehicleId(nextId);
                  setSimulation(null);
                  setSelectedVehicle(vehicles.find((item) => item.id === nextId) ?? null);
                }}
                error={fields?.vehicleId}
              >
                <option value="">Seleccione un vehículo</option>
                {vehicles.map((item) => (
                  <option key={item.id} value={item.id}>{item.brand} {item.model} · {item.vin}</option>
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
              disabled={term === 0}
              value={term === 0 ? (vehicle?.salePrice ?? 0) : Number.isNaN(down) ? "" : down}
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
                <Summary
                  label={`Mensualidad (${calculation.annualInterestRate}% anual)`}
                  value={formatMoney(calculation.monthlyPayment)}
                />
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

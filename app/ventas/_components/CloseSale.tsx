"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { SelectField, TextField } from "../../components/ui/Fields";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { useUnsavedGuard } from "../../personal/_lib/use-unsaved-guard";
import { METODOS_PAGO } from "../_lib/dictionaries";
import { formatCountdown, formatMoney, remainingMs } from "../_lib/format";
import { ROUTES } from "../_lib/routes";
import { useSalesPermissions } from "../_lib/session";
import { ServiceError, errorTitle, type MetodoPago, type Venta } from "../_lib/types";
import { useNow } from "../_lib/use-now";
import {
  buscarClientes,
  buscarVehiculosDisponibles,
  bloquearVehiculoParaVenta,
  cerrarVenta,
  liberarVehiculoDeVenta,
} from "../_lib/ventas-service";
import ProfileSwitcher from "./ProfileSwitcher";

const VALID_METHODS: MetodoPago[] = ["CASH", "TRANSFER", "FINANCING", "CARD"];

export default function CloseSale() {
  const router = useRouter();
  const params = useSearchParams();
  const { can } = useSalesPermissions();
  const canRead = can("SALES:READ");
  const canCreate = can("SALES:CREATE");
  const now = useNow();

  const initialMethodParam = params.get("metodo") as MetodoPago | null;
  const initialMethod: MetodoPago =
    initialMethodParam && VALID_METHODS.includes(initialMethodParam) ? initialMethodParam : "CASH";

  const [clientSearch, setClientSearch] = useState("");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [clientId, setClientId] = useState(params.get("cliente") || "");
  const [vehicleId, setVehicleId] = useState(params.get("vehiculo") || "");
  const [payment, setPayment] = useState<MetodoPago>(initialMethod);
  const [down, setDown] = useState(Number(params.get("enganche") || 0));
  const [clients, setClients] = useState<Awaited<ReturnType<typeof buscarClientes>>>([]);
  const [vehicles, setVehicles] = useState<Awaited<ReturnType<typeof buscarVehiculosDisponibles>>>([]);
  const [lock, setLock] = useState<{ userId: string; userName: string; expiresAt: string } | null>(null);
  const [lockError, setLockError] = useState("");
  const [reLocking, setReLocking] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Venta | null>(null);

  const dirty = canCreate && !result && (!!clientId || !!vehicleId || down !== 0 || payment !== "CASH");
  const guard = useUnsavedGuard(dirty);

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

  useEffect(() => {
    if (!canCreate || !vehicleId) return;
    let cancelled = false;
    bloquearVehiculoParaVenta(vehicleId)
      .then((v) => {
        if (!cancelled) {
          setLock(v.lock);
          setLockError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLock(null);
          setLockError(errorTitle(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [vehicleId, canCreate]);

  useEffect(() => {
    return () => {
      if (vehicleId && !result) {
        void liberarVehiculoDeVenta(vehicleId);
      }
    };
  }, [vehicleId, result]);

  const vehicle = vehicles.find((v) => v.id === vehicleId);
  const activeLock = vehicleId ? lock : null;
  const activeLockError = vehicleId ? lockError : "";
  const left = activeLock ? remainingMs(activeLock.expiresAt, now) : 0;
  const expired = !!activeLock && left === 0;
  const downError =
    down < 0
      ? "El enganche no puede ser negativo."
      : vehicle && down > vehicle.salePrice
        ? "El enganche no puede ser mayor al total."
        : error instanceof ServiceError
          ? error.fieldErrors?.downPayment
          : undefined;

  async function handleRelock() {
    if (!vehicleId) return;
    setReLocking(true);
    setLockError("");
    try {
      const updated = await bloquearVehiculoParaVenta(vehicleId);
      setLock(updated.lock);
    } catch (err) {
      setLock(null);
      setLockError(errorTitle(err));
    } finally {
      setReLocking(false);
    }
  }

  if (!canCreate || !canRead) {
    return (
      <>
        <ProfileSwitcher />
        <SinPermiso backHref={canRead ? ROUTES.sales : ROUTES.modules} />
      </>
    );
  }

  if (result) {
    return (
      <>
        <PageHeader
          crumbs={[
            { label: "Inicio", href: ROUTES.home },
            { label: "Ventas", href: ROUTES.sales },
            { label: "Cierre" },
          ]}
          title="Venta cerrada"
        />
        <Card>
          <Alert tone="success">
            Venta registrada con folio <strong>{result.folio}</strong>.
          </Alert>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => router.push(ROUTES.receipt(result.id))} variant="primary">
              Abrir comprobante
            </Button>
            <Button onClick={() => router.push(ROUTES.sale(result.id))}>Ver detalle</Button>
          </div>
        </Card>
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
          { label: "Nueva venta" },
        ]}
        title="Cerrar venta"
      />
      <Card>
        <div className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-3">
              <TextField
                id="close-client-search"
                label="Buscar cliente"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Nombre o RFC"
              />
              <SelectField id="close-client" label="Cliente" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                <option value="">Seleccione un cliente</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.rfc}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="grid gap-3">
              <TextField
                id="close-vehicle-search"
                label="Buscar vehículo"
                value={vehicleSearch}
                onChange={(e) => setVehicleSearch(e.target.value)}
                placeholder="VIN, marca o modelo"
              />
              <SelectField
                id="close-vehicle"
                label="Vehículo disponible"
                value={vehicleId}
                onChange={(e) => {
                  setVehicleId(e.target.value);
                  setLock(null);
                  setLockError("");
                  setError(null);
                }}
              >
                <option value="">Seleccione un vehículo</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand} {v.model} · {v.vin}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          {activeLockError && <Alert tone="error">{activeLockError}</Alert>}
          {activeLock && (
            <Alert tone={expired ? "error" : left < 300000 ? "warning" : "info"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {expired ? (
                    "El apartado venció. Vuelva a apartar el vehículo para continuar."
                  ) : (
                    <>
                      Vehículo apartado hasta las{" "}
                      {new Date(activeLock.expiresAt).toLocaleTimeString("es-MX", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      . Tiempo restante: <strong>{formatCountdown(left)}</strong>
                      {left < 300000 ? " (a punto de vencer)" : ""}
                    </>
                  )}
                </span>
                {expired && (
                  <Button type="button" variant="secondary" disabled={reLocking} onClick={handleRelock}>
                    {reLocking ? "Apartando…" : "Volver a apartar"}
                  </Button>
                )}
              </div>
            </Alert>
          )}

          {vehicle && (
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                id="payment-method"
                label="Método de pago"
                value={payment}
                onChange={(e) => setPayment(e.target.value as MetodoPago)}
              >
                {Object.entries(METODOS_PAGO).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </SelectField>
              <TextField
                id="sale-down"
                label="Enganche"
                type="number"
                min="0"
                step="0.01"
                value={Number.isNaN(down) ? "" : down}
                onChange={(e) => {
                  setDown(e.target.value === "" ? 0 : Number(e.target.value));
                  setError(null);
                }}
                error={downError}
              />
            </div>
          )}

          {vehicle && (
            <div className="grid gap-3 rounded-md border border-[var(--ui-border,#e4e2df)] p-4 sm:grid-cols-4">
              <Summary label="Monto total" value={formatMoney(vehicle.salePrice)} />
              <Summary label="Enganche" value={formatMoney(down)} />
              <Summary label="A pagar" value={formatMoney(Math.max(0, vehicle.salePrice - down))} />
              <Summary
                label="Estado resultante"
                value={payment === "FINANCING" ? "Pendiente de pago" : "Completada"}
              />
            </div>
          )}

          {Boolean(error) && !downError && <Alert tone="error">{errorTitle(error)}</Alert>}

          <div className="flex justify-end">
            <Button
              variant="primary"
              disabled={!clientId || !vehicleId || !activeLock || expired || !!downError || busy}
              onClick={() => {
                setError(null);
                setOpen(true);
              }}
            >
              Confirmar cierre
            </Button>
          </div>
        </div>

        <ConfirmDialog
          open={open}
          title="Confirmar cierre de venta"
          confirmLabel="Cerrar venta"
          busy={busy}
          error={error ? errorTitle(error) : null}
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            setBusy(true);
            setError(null);
            try {
              const sale = await cerrarVenta({
                quoteId: params.get("cotizacion") || undefined,
                clientId,
                vehicleId,
                paymentMethod: payment,
                downPayment: down,
              });
              setOpen(false);
              setResult(sale);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>Cliente, vehículo y forma de pago se registrarán como se muestran en el resumen.</p>
        </ConfirmDialog>

        <ConfirmDialog
          open={guard.pendingHref !== null}
          title="Salir sin guardar"
          confirmLabel="Salir"
          cancelLabel="Seguir aquí"
          tone="danger"
          onClose={guard.stay}
          onConfirm={guard.leave}
        >
          Tiene cambios sin guardar en el cierre de venta. Si sale ahora, se perderán y se liberará el apartado.
        </ConfirmDialog>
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

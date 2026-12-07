"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { mainText, mutedText, rowLine, softText, tableHead } from "../_lib/classes";
import { FEATURES } from "../_lib/features";
import { clearFlash, peekFlash } from "../_lib/flash";
import { displayStatus, formatDateTime, formatMoney, formatTime, isLockActive } from "../_lib/format";
import { obtenerOpcionesFiltro, obtenerVehiculo } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import { canTransferStatus } from "../_lib/status-rules";
import { errorTitle, isForbidden, isNotFound } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { useNow } from "../_lib/use-now";
import BlockDialog from "./BlockDialog";
import { LockInfo } from "./LockInfo";
import PriceDialog from "./PriceDialog";
import ReleaseDialog from "./ReleaseDialog";
import StatusDialog from "./StatusDialog";
import { StatusBadge } from "./StatusBadge";
import TransferDialog from "./TransferDialog";

type DialogKind = "price" | "status" | "transfer" | "block" | "release" | null;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={`grid gap-1 border-b ${rowLine} py-3 last:border-0 sm:grid-cols-[180px_1fr] sm:gap-4`}>
      <dt className={`text-xs font-semibold uppercase tracking-[0.04em] ${mutedText}`}>{label}</dt>
      <dd className={`break-words text-sm ${mainText}`}>{children}</dd>
    </div>
  );
}

export default function VehicleDetail() {
  const { id } = useParams<{ id: string }>();
  const now = useNow();
  const { profile, can } = usePermissions();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Mensaje de la pantalla anterior (por ejemplo, "Vehículo registrado correctamente.").
  const [flash] = useState(() => peekFlash());
  useEffect(() => {
    clearFlash();
  }, []);

  const query = useAsyncData(() => obtenerVehiculo(id), `${id}:${profile.id}`);
  const options = useAsyncData(() => obtenerOpcionesFiltro(), `options:${profile.id}`);
  const v = query.data;

  if (!can("VEHICLES:READ") || isForbidden(query.error)) return <SinPermiso backHref={ROUTES.vehicles} />;

  if (!v) {
    if (query.loading) {
      return (
        <div role="status" aria-busy="true" className={`text-sm ${mutedText}`}>
          Cargando vehículo…
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <Alert tone="error">{errorTitle(query.error)}</Alert>
        <div className="flex gap-2">
          {!isNotFound(query.error) && <Button onClick={query.reload}>Reintentar</Button>}
          <ButtonLink href={ROUTES.vehicles}>Regresar al listado</ButtonLink>
        </div>
      </div>
    );
  }

  const title = `${v.brand} ${v.model} ${v.year}`;
  const sold = v.status === "SOLD";
  const cannotTransfer = !canTransferStatus(v.status);
  const lock = isLockActive(v.lock, now) ? v.lock : null;
  const mine = !!lock && lock.userId === profile.userId;
  const otherLock = lock && !mine ? lock : null;
  const canUpdate = can("VEHICLES:UPDATE");
  const canSell = can("SALES:CREATE");
  const canBlockNow = !sold && v.status === "AVAILABLE" && !lock;
  const canReleaseNow = !!lock && (mine || canUpdate);
  const expiredLock = v.lock && !lock && v.status === "AVAILABLE" ? v.lock : null;

  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
    query.reload();
  };
  const open = (kind: DialogKind) => {
    setNotice(null);
    setDialog(kind);
  };

  // Explicaciones de las acciones no disponibles (enlazadas con aria-describedby).
  const notes: { id: string; text: string }[] = [];
  if (sold) notes.push({ id: "nota-vendida", text: "La unidad está vendida y no admite cambios de precio, estatus, transferencia ni bloqueo." });
  if (otherLock)
    notes.push({
      id: "nota-bloqueo",
      text: `La unidad está bloqueada por ${otherLock.userName} hasta las ${formatTime(otherLock.expiresAt)}. No se puede bloquear, transferir ni cambiar su estatus.`,
    });
  if (!sold && v.status === "DECOMMISSIONED")
    notes.push({ id: "nota-baja", text: "Una unidad dada de baja no se puede trasladar." });
  if (!sold && !lock && v.status !== "AVAILABLE")
    notes.push({ id: "nota-estatus", text: "Solo se puede bloquear una unidad con estatus «Disponible»." });
  if (mine) notes.push({ id: "nota-propio", text: "Usted tiene bloqueada esta unidad." });

  const describedBy = (...noteIds: string[]) => {
    const present = noteIds.filter((n) => notes.some((x) => x.id === n));
    return present.length ? present.join(" ") : undefined;
  };

  const shownNotice = notice ?? flash;

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios", href: ROUTES.vehicles },
          { label: title },
        ]}
        title={title}
        actions={
          canUpdate && !sold && (
            <ButtonLink href={ROUTES.editVehicle(v.id)}>Editar datos</ButtonLink>
          )
        }
      />

      <div className="space-y-4">
        {shownNotice && (
          <div aria-live="polite">
            <Alert tone="success">{shownNotice}</Alert>
          </div>
        )}

        <Card title="Datos generales">
          <dl>
            <Row label="VIN"><span className="font-mono">{v.vin}</span></Row>
            <Row label="Marca">{v.brand}</Row>
            <Row label="Modelo">{v.model}</Row>
            <Row label="Año">{v.year}</Row>
            <Row label="Color">{v.color || "—"}</Row>
            <Row label="Sucursal">{v.branchName}</Row>
            <Row label="Estatus"><StatusBadge status={displayStatus(v, now)} /></Row>
            <Row label="Precio actual"><span className="font-semibold tabular-nums">{formatMoney(v.price)}</span></Row>
          </dl>
        </Card>

        <Card title="Bloqueo">
          {lock ? (
            <LockInfo lock={v.lock} layout="full" />
          ) : expiredLock ? (
            <p className={`text-sm ${softText}`}>
              El bloqueo de {expiredLock.userName} venció el {formatDateTime(expiredLock.expiresAt)}. La unidad está
              disponible para bloquearse.
            </p>
          ) : (
            <p className={`text-sm ${softText}`}>La unidad no tiene bloqueo.</p>
          )}
        </Card>

        {(canUpdate || canSell) && (
          <Card title="Acciones">
            <div className="flex flex-wrap gap-2">
              {canUpdate && (
                <>
                  <Button onClick={() => open("price")} blocked={sold} aria-describedby={describedBy("nota-vendida")}>
                    Cambiar precio
                  </Button>
                  <Button
                    onClick={() => open("status")}
                    blocked={sold || !!otherLock}
                    aria-describedby={describedBy("nota-vendida", "nota-bloqueo")}
                  >
                    Cambiar estatus
                  </Button>
                  <Button
                    onClick={() => open("transfer")}
                    blocked={cannotTransfer || !!otherLock}
                    aria-describedby={describedBy("nota-vendida", "nota-baja", "nota-bloqueo")}
                  >
                    Transferir
                  </Button>
                </>
              )}
              {canSell && (
                <Button
                  variant="primary"
                  onClick={() => open("block")}
                  blocked={!canBlockNow}
                  aria-describedby={describedBy("nota-vendida", "nota-bloqueo", "nota-estatus", "nota-propio")}
                >
                  Bloquear
                </Button>
              )}
              {(canSell || canUpdate) && lock && (
                <Button
                  onClick={() => open("release")}
                  blocked={!canReleaseNow}
                  aria-describedby={canReleaseNow ? undefined : "nota-liberar"}
                >
                  Liberar
                </Button>
              )}
            </div>
            {(notes.length > 0 || (lock && !canReleaseNow)) && (
              <ul className={`mt-3 space-y-1 text-xs ${softText}`}>
                {notes.map((n) => (
                  <li key={n.id} id={n.id}>
                    {n.text}
                  </li>
                ))}
                {lock && !canReleaseNow && (
                  <li id="nota-liberar">Solo {lock.userName} o un encargado de inventario puede liberar esta unidad.</li>
                )}
              </ul>
            )}
          </Card>
        )}

        <Card title="Historial de movimientos">
          {v.movements.length === 0 ? (
            <Alert tone="info">Esta unidad no se ha movido entre sucursales.</Alert>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">Movimientos entre sucursales, del más reciente al más antiguo</caption>
                <thead>
                  <tr className={tableHead}>
                    <th scope="col" className="py-2 pr-3 font-semibold">Fecha</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Origen</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Destino</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Usuario</th>
                    {FEATURES.transferReason && <th scope="col" className="py-2 font-semibold">Motivo</th>}
                  </tr>
                </thead>
                <tbody>
                  {v.movements.map((m) => (
                    <tr key={m.id} className={`border-b ${rowLine} align-top last:border-0`}>
                      <td className="whitespace-nowrap py-3 pr-3">{formatDateTime(m.date)}</td>
                      <td className="py-3 pr-3">{m.movementType === "ENTRY" ? "Alta en sucursal" : m.fromBranchName}</td>
                      <td className="py-3 pr-3">{m.toBranchName}</td>
                      <td className="py-3 pr-3">{m.userName}</td>
                      {FEATURES.transferReason && <td className="py-3">{m.reason}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div>
          <ButtonLink href={ROUTES.vehicles}>Regresar al listado</ButtonLink>
        </div>
      </div>

      <PriceDialog vehicle={dialog === "price" ? v : null} onClose={() => setDialog(null)} onDone={done} onConflict={query.reload} />
      <StatusDialog vehicle={dialog === "status" ? v : null} onClose={() => setDialog(null)} onDone={done} onConflict={query.reload} />
      <TransferDialog
        vehicle={dialog === "transfer" ? v : null}
        branches={options.data?.branches}
        onClose={() => setDialog(null)}
        onDone={done}
        onConflict={query.reload}
      />
      <BlockDialog vehicle={dialog === "block" ? v : null} onClose={() => setDialog(null)} onDone={done} onConflict={query.reload} />
      <ReleaseDialog vehicle={dialog === "release" ? v : null} onClose={() => setDialog(null)} onDone={done} onConflict={query.reload} />
    </>
  );
}

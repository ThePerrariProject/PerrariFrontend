"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { PlusIcon } from "../../components/ui/Icons";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { lineBorder, linkAction, mainText, mutedText, rowLine, softText, tableHead } from "../_lib/classes";
import { clearFlash, peekFlash } from "../_lib/flash";
import { FEATURES } from "../_lib/features";
import { desactivarSucursal, listarSucursales, reactivarSucursal } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import { errorTitle, isForbidden, type BranchSummary } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { useAsyncData } from "../_lib/use-async-data";

type Pending = { kind: "deactivate" | "reactivate"; branch: BranchSummary } | null;

function BranchActions({
  branch,
  onAction,
}: {
  branch: BranchSummary;
  onAction: (kind: "deactivate" | "reactivate", branch: BranchSummary) => void;
}) {
  const { can } = usePermissions();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {can("VEHICLES:UPDATE") && (
        <Link href={ROUTES.editBranch(branch.id)} className={linkAction}>
          Editar<span className="sr-only"> {branch.name}</span>
        </Link>
      )}
      {!FEATURES.branchDeactivation
        ? null
        : branch.isActive
        ? can("VEHICLES:UPDATE") && (
            <button type="button" onClick={() => onAction("deactivate", branch)} className={linkAction}>
              Desactivar<span className="sr-only"> {branch.name}</span>
            </button>
          )
        : can("VEHICLES:UPDATE") && (
            <button type="button" onClick={() => onAction("reactivate", branch)} className={linkAction}>
              Reactivar<span className="sr-only"> {branch.name}</span>
            </button>
          )}
    </div>
  );
}

const StateBadge = ({ active }: { active: boolean }) => (
  <Badge tone={active ? "success" : "neutral"}>{active ? "Activa" : "Inactiva"}</Badge>
);

export default function BranchesList() {
  const { profile, can } = usePermissions();
  const query = useAsyncData(() => listarSucursales(), profile.id);
  const [pending, setPending] = useState<Pending>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const action = useAction();
  const data = query.data;

  // Mensaje de la pantalla anterior (por ejemplo, "Sucursal registrada correctamente.").
  const [flash] = useState(() => peekFlash());
  useEffect(() => {
    clearFlash();
  }, []);
  const shownNotice = notice ?? flash;

  const header = (
    <PageHeader
      crumbs={[
        { label: "Inicio", href: ROUTES.home },
        { label: "Elección", href: ROUTES.modules },
        { label: "Inventarios", href: ROUTES.vehicles },
        { label: "Sucursales" },
      ]}
      title="Sucursales"
      actions={
        can("VEHICLES:CREATE") && (
          <ButtonLink href={ROUTES.newBranch} variant="primary">
            <PlusIcon /> Nueva sucursal
          </ButtonLink>
        )
      }
    />
  );

  if (!can("VEHICLES:READ") || isForbidden(query.error)) {
    return (
      <>
        {header}
        <SinPermiso backHref={ROUTES.modules} />
      </>
    );
  }

  const open = (kind: "deactivate" | "reactivate", branch: BranchSummary) => {
    setNotice(null);
    action.reset();
    setPending({ kind, branch });
  };

  const close = () => {
    if (action.busy) return;
    action.reset();
    setPending(null);
  };

  const confirm = async () => {
    if (!pending) return;
    const { kind, branch } = pending;
    const ok = await action.run(async () => {
      if (kind === "deactivate") await desactivarSucursal(branch.id);
      else await reactivarSucursal(branch.id);
    });
    if (ok) {
      setPending(null);
      setNotice(kind === "deactivate" ? `La sucursal ${branch.name} se desactivó.` : `La sucursal ${branch.name} se reactivó.`);
      query.reload();
    }
  };

  return (
    <>
      {header}
      <Card>
        {shownNotice && (
          <div className="mb-4" aria-live="polite">
            <Alert tone="success">{shownNotice}</Alert>
          </div>
        )}

        {query.loading && !data ? (
          <div role="status" aria-live="polite" aria-busy="true">
            <p className={`mb-3 text-sm ${mutedText}`}>Cargando sucursales…</p>
            <div className="space-y-3" aria-hidden="true">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-md bg-[var(--ui-row-line,#eeeceb)]" />
              ))}
            </div>
          </div>
        ) : query.error && !data ? (
          <div className="space-y-3">
            <Alert tone="error">{errorTitle(query.error)}</Alert>
            <Button onClick={query.reload}>Reintentar</Button>
          </div>
        ) : data && data.length === 0 ? (
          <Alert tone="info">Todavía no hay sucursales registradas.</Alert>
        ) : data ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <caption className="sr-only">Listado de sucursales</caption>
                <thead>
                  <tr className={tableHead}>
                    <th scope="col" className="py-2 pr-3 font-semibold">Sucursal</th>
                    {FEATURES.branchCity && <th scope="col" className="py-2 pr-3 font-semibold">Ciudad</th>}
                    {FEATURES.branchDeactivation && <th scope="col" className="py-2 pr-3 font-semibold">Estado</th>}
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Unidades</th>
                    {FEATURES.branchDeactivation && <th scope="col" className="py-2 pr-3 text-right font-semibold">Sin vender</th>}
                    <th scope="col" className="py-2 font-semibold">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((b) => (
                    <tr key={b.id} className={`border-b ${rowLine} align-top last:border-0`}>
                      <td className="py-3 pr-3">
                        <p className={`font-semibold ${mainText}`}>{b.name}</p>
                        <p className={`text-xs ${mutedText}`}>{b.address}</p>
                      </td>
                      {FEATURES.branchCity && <td className="py-3 pr-3">{b.city}</td>}
                      {FEATURES.branchDeactivation && <td className="py-3 pr-3"><StateBadge active={b.isActive} /></td>}
                      <td className="py-3 pr-3 text-right tabular-nums">{b.totalUnits}</td>
                      {FEATURES.branchDeactivation && <td className="py-3 pr-3 text-right tabular-nums">{b.unsoldUnits}</td>}
                      <td className="py-3"><BranchActions branch={b} onAction={open} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden" aria-label="Listado de sucursales">
              {data.map((b) => (
                <li key={b.id} className={`rounded-md border ${lineBorder} p-3`}>
                  <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
                    <p className={`font-semibold ${mainText}`}>{b.name}</p>
                    {FEATURES.branchDeactivation && <StateBadge active={b.isActive} />}
                  </div>
                  {FEATURES.branchCity && <p className={`text-sm ${softText}`}>{b.city}</p>}
                  <p className={`mb-2 text-xs ${mutedText}`}>{b.address}</p>
                  <p className={`mb-3 text-sm ${softText}`}>
                    {b.totalUnits} {b.totalUnits === 1 ? "unidad" : "unidades"}{FEATURES.branchDeactivation ? ` · ${b.unsoldUnits} sin vender` : ""}
                  </p>
                  <BranchActions branch={b} onAction={open} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Card>

      <ConfirmDialog
        open={!!pending}
        title={pending?.kind === "deactivate" ? "Desactivar sucursal" : "Reactivar sucursal"}
        confirmLabel={pending?.kind === "deactivate" ? "Desactivar sucursal" : "Reactivar sucursal"}
        tone={pending?.kind === "deactivate" ? "danger" : "primary"}
        busy={action.busy}
        error={action.error}
        onConfirm={confirm}
        onClose={close}
      >
        {pending?.kind === "deactivate" ? (
          <p>
            La sucursal <strong>{pending.branch.name}</strong> dejará de aparecer como destino de transferencias. Solo se
            puede desactivar si todas sus unidades están vendidas.
          </p>
        ) : pending ? (
          <p>
            La sucursal <strong>{pending.branch.name}</strong> volverá a estar disponible como destino de transferencias.
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  );
}

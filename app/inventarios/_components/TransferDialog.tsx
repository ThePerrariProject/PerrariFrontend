"use client";

import { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { SelectField, TextAreaField } from "../../components/ui/Fields";
import { FEATURES } from "../_lib/features";
import { isLockActive } from "../_lib/format";
import { transferirVehiculo } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { canTransferStatus } from "../_lib/status-rules";
import type { FilterOptions, Vehicle } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { useNow } from "../_lib/use-now";
import { validateReason } from "../_lib/validation";

interface Props {
  /** La unidad a transferir; null = diálogo cerrado. */
  vehicle: Vehicle | null;
  branches: FilterOptions["branches"] | undefined;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Se llama si el servidor responde un conflicto: la pantalla recarga el vehículo. */
  onConflict?: () => void;
}

export default function TransferDialog({ vehicle, branches, onClose, onDone, onConflict }: Props) {
  const now = useNow();
  const { profile } = usePermissions();
  const [toBranchId, setToBranchId] = useState("");
  const [reason, setReason] = useState("");
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const action = useAction();

  const errors = { ...clientErrors, ...action.fieldErrors };
  const lock = vehicle && isLockActive(vehicle.lock, now) ? vehicle.lock : null;
  const lockedByOther = lock && lock.userId !== profile.userId ? lock : null;
  const notTransferable = !!vehicle && !canTransferStatus(vehicle.status);

  const reset = () => {
    setToBranchId("");
    setReason("");
    setClientErrors({});
    action.reset();
  };

  const close = () => {
    if (action.busy) return;
    reset();
    onClose();
  };

  const confirm = async () => {
    if (!vehicle) return;
    const found: Record<string, string> = {};
    if (!toBranchId) found.toBranchId = "Seleccione la sucursal de destino.";
    const reasonError = FEATURES.transferReason ? validateReason(reason) : undefined;
    if (reasonError) found.reason = reasonError;
    setClientErrors(found);
    if (Object.keys(found).length) return;

    const destination = branches?.find((b) => b.id === toBranchId)?.name ?? "la sucursal seleccionada";
    const ok = await action.run(async () => {
      await transferirVehiculo(vehicle.id, { toBranchId, reason });
    }, { onConflict });
    if (ok) {
      reset();
      onDone(`El vehículo se transfirió a ${destination}.`);
    }
  };

  return (
    <ConfirmDialog
      open={!!vehicle}
      title="Transferir vehículo"
      confirmLabel="Transferir"
      busy={action.busy}
      error={action.error}
      confirmDisabled={!!lockedByOther || notTransferable}
      onConfirm={confirm}
      onClose={close}
    >
      {vehicle && (
        <div className="space-y-4">
          <p>
            {vehicle.brand} {vehicle.model} {vehicle.year} · <span className="font-mono text-xs">{vehicle.vin}</span>
            <br />
            Sucursal actual: <strong>{vehicle.branchName}</strong>
          </p>
          {notTransferable && <Alert tone="warning">No se puede trasladar una unidad vendida ni dada de baja.</Alert>}
          {lockedByOther && (
            <Alert tone="warning">
              Esta unidad está bloqueada por {lockedByOther.userName}. No se puede transferir mientras dure el bloqueo.
            </Alert>
          )}
          <SelectField
            id="transfer-branch"
            label="Sucursal destino"
            value={toBranchId}
            error={errors.toBranchId}
            onChange={(e) => setToBranchId(e.target.value)}
            disabled={!!lockedByOther || notTransferable}
          >
            <option value="">Seleccione una sucursal</option>
            {(branches ?? []).map((b) => {
              const isCurrent = b.id === vehicle.branchId;
              const suffix = isCurrent ? " (actual)" : !b.isActive ? " (inactiva)" : "";
              return (
                <option key={b.id} value={b.id} disabled={isCurrent || !b.isActive}>
                  {b.name}
                  {suffix}
                </option>
              );
            })}
          </SelectField>
          {FEATURES.transferReason && (
            <TextAreaField
              id="transfer-reason"
              label="Motivo"
              value={reason}
              error={errors.reason}
              maxLength={200}
              onChange={(e) => setReason(e.target.value)}
              disabled={!!lockedByOther}
            />
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}

"use client";

import { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { SelectField } from "../../components/ui/Fields";
import { STATUS_LABELS } from "../_lib/dictionaries";
import { isLockActive } from "../_lib/format";
import { cambiarEstatus } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { allowedStatusTargets } from "../_lib/status-rules";
import type { Vehicle, VehicleStatus } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { useNow } from "../_lib/use-now";

interface Props {
  /** La unidad a la que se le cambia el estatus; null = diálogo cerrado. */
  vehicle: Vehicle | null;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Se llama si el servidor responde un conflicto: la pantalla recarga el vehículo. */
  onConflict?: () => void;
}

export default function StatusDialog({ vehicle, onClose, onDone, onConflict }: Props) {
  const now = useNow();
  const { profile } = usePermissions();
  const [status, setStatus] = useState("");
  const [clientError, setClientError] = useState<string | undefined>();
  const action = useAction();
  const error = clientError ?? action.fieldErrors.status;

  const lock = vehicle && isLockActive(vehicle.lock, now) ? vehicle.lock : null;
  const lockedByOther = lock && lock.userId !== profile.userId ? lock : null;

  const reset = () => {
    setStatus("");
    setClientError(undefined);
    action.reset();
  };

  const close = () => {
    if (action.busy) return;
    reset();
    onClose();
  };

  const confirm = async () => {
    if (!vehicle) return;
    if (!status) {
      setClientError("Seleccione el nuevo estatus.");
      return;
    }
    setClientError(undefined);
    const target = status as VehicleStatus;
    const ok = await action.run(async () => {
      await cambiarEstatus(vehicle.id, { status: target });
    }, { onConflict });
    if (ok) {
      reset();
      onDone(`El estatus cambió a «${STATUS_LABELS[target]}».`);
    }
  };

  return (
    <ConfirmDialog
      open={!!vehicle}
      title="Cambiar estatus"
      confirmLabel="Guardar estatus"
      busy={action.busy}
      error={action.error}
      confirmDisabled={!!lockedByOther}
      onConfirm={confirm}
      onClose={close}
    >
      {vehicle && (
        <div className="space-y-4">
          <p>
            Estatus actual: <strong>{STATUS_LABELS[vehicle.status]}</strong>
          </p>
          {lockedByOther && (
            <Alert tone="warning">
              Esta unidad está bloqueada por {lockedByOther.userName}. No se puede cambiar su estatus mientras dure el
              bloqueo.
            </Alert>
          )}
          <SelectField
            id="status-new"
            label="Nuevo estatus"
            value={status}
            error={error}
            onChange={(e) => setStatus(e.target.value)}
            disabled={!!lockedByOther}
          >
            <option value="">Seleccione un estatus</option>
            {allowedStatusTargets(vehicle.status).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </SelectField>
          <p className="text-xs text-[var(--ui-muted,#6f6f6f)]">
            Cambiar a «En mantenimiento» o «De baja» libera el bloqueo propio de la unidad.
          </p>
        </div>
      )}
    </ConfirmDialog>
  );
}

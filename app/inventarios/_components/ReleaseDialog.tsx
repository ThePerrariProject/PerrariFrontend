"use client";

import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { isLockActive } from "../_lib/format";
import { liberarVehiculo } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import type { Vehicle } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { useNow } from "../_lib/use-now";

interface Props {
  /** La unidad a liberar; null = diálogo cerrado. */
  vehicle: Vehicle | null;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Se llama si el servidor responde un conflicto: la pantalla recarga el vehículo. */
  onConflict?: () => void;
}

export default function ReleaseDialog({ vehicle, onClose, onDone, onConflict }: Props) {
  const now = useNow();
  const { profile } = usePermissions();
  const action = useAction();

  const lock = vehicle && isLockActive(vehicle.lock, now) ? vehicle.lock : null;
  const ownedByOther = lock && lock.userId !== profile.userId ? lock : null;

  const close = () => {
    if (action.busy) return;
    action.reset();
    onClose();
  };

  const confirm = async () => {
    if (!vehicle) return;
    const ok = await action.run(async () => {
      await liberarVehiculo(vehicle.id);
    }, { onConflict });
    if (ok) {
      action.reset();
      onDone("La unidad se liberó y está disponible.");
    }
  };

  return (
    <ConfirmDialog
      open={!!vehicle}
      title="Liberar unidad"
      confirmLabel="Liberar unidad"
      busy={action.busy}
      error={action.error}
      onConfirm={confirm}
      onClose={close}
    >
      {vehicle && (
        <p>
          {ownedByOther
            ? `Esta unidad está bloqueada por ${ownedByOther.userName}. Al liberarla, esa persona pierde el bloqueo y la unidad queda disponible para cualquier asesor.`
            : "Al liberar la unidad, vuelve a estar disponible para que cualquier asesor pueda bloquearla."}
        </p>
      )}
    </ConfirmDialog>
  );
}

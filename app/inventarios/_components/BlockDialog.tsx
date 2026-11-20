"use client";

import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { bloquearVehiculo } from "../_lib/inventory-service";
import { LOCK_MINUTES } from "../_lib/status-rules";
import type { Vehicle } from "../_lib/types";
import { useAction } from "../_lib/use-action";

interface Props {
  /** La unidad a bloquear; null = diálogo cerrado. */
  vehicle: Vehicle | null;
  onClose: () => void;
  onDone: (message: string) => void;
}

export default function BlockDialog({ vehicle, onClose, onDone }: Props) {
  const action = useAction();

  const close = () => {
    if (action.busy) return;
    action.reset();
    onClose();
  };

  const confirm = async () => {
    if (!vehicle) return;
    const ok = await action.run(async () => {
      await bloquearVehiculo(vehicle.id);
    });
    if (ok) {
      action.reset();
      onDone(`La unidad quedó bloqueada durante ${LOCK_MINUTES} minutos.`);
    }
  };

  return (
    <ConfirmDialog
      open={!!vehicle}
      title="Bloquear unidad"
      confirmLabel="Bloquear unidad"
      busy={action.busy}
      error={action.error}
      onConfirm={confirm}
      onClose={close}
    >
      {vehicle && (
        <p>
          La unidad <strong>{vehicle.brand} {vehicle.model} {vehicle.year}</strong> quedará bloqueada a su nombre durante{" "}
          {LOCK_MINUTES} minutos. Mientras tanto, nadie más podrá bloquearla ni transferirla. Al vencer el tiempo, vuelve a
          estar disponible.
        </p>
      )}
    </ConfirmDialog>
  );
}

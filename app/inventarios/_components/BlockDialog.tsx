"use client";

import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { bloquearVehiculo } from "../_lib/inventory-service";
import { formatTime } from "../_lib/format";
import type { Vehicle } from "../_lib/types";
import { useAction } from "../_lib/use-action";

interface Props {
  /** La unidad a bloquear; null = diálogo cerrado. */
  vehicle: Vehicle | null;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Se llama si el servidor responde un conflicto: la pantalla recarga el vehículo. */
  onConflict?: () => void;
}

export default function BlockDialog({ vehicle, onClose, onDone, onConflict }: Props) {
  const action = useAction();

  const close = () => {
    if (action.busy) return;
    action.reset();
    onClose();
  };

  const confirm = async () => {
    if (!vehicle) return;
    let until = "";
    const ok = await action.run(async () => {
      const locked = await bloquearVehiculo(vehicle.id);
      until = locked.lock ? ` hasta las ${formatTime(locked.lock.expiresAt)}` : "";
    }, { onConflict });
    if (ok) {
      action.reset();
      onDone(`La unidad quedó bloqueada${until}.`);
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
          La unidad <strong>{vehicle.brand} {vehicle.model} {vehicle.year}</strong> quedará bloqueada a su nombre por un
          tiempo limitado. Mientras tanto, nadie más podrá bloquearla ni transferirla. Al vencer el tiempo, vuelve a estar
          disponible.
        </p>
      )}
    </ConfirmDialog>
  );
}

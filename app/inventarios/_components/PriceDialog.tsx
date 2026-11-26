"use client";

import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { TextAreaField, TextField } from "../../components/ui/Fields";
import { FEATURES } from "../_lib/features";
import { formatMoney } from "../_lib/format";
import { cambiarPrecio } from "../_lib/inventory-service";
import type { Vehicle } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { validatePrice, validateReason } from "../_lib/validation";

interface Props {
  /** La unidad a la que se le cambia el precio; null = diálogo cerrado. */
  vehicle: Vehicle | null;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Se llama si el servidor responde un conflicto: la pantalla recarga el vehículo. */
  onConflict?: () => void;
}

export default function PriceDialog({ vehicle, onClose, onDone, onConflict }: Props) {
  const [price, setPrice] = useState("");
  const [reason, setReason] = useState("");
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const action = useAction();
  const errors = { ...clientErrors, ...action.fieldErrors };

  const reset = () => {
    setPrice("");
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
    const parsed = validatePrice(price);
    if (parsed.error) found.price = parsed.error;
    else if (parsed.value === vehicle.price) found.price = "El nuevo precio debe ser distinto del actual.";
    const reasonError = FEATURES.priceReason ? validateReason(reason) : undefined;
    if (reasonError) found.reason = reasonError;
    setClientErrors(found);
    if (Object.keys(found).length || parsed.value === undefined) return;

    const value = parsed.value;
    const ok = await action.run(async () => {
      await cambiarPrecio(vehicle.id, { price: value, reason });
    }, { onConflict });
    if (ok) {
      reset();
      onDone(`El precio se actualizó a ${formatMoney(value)}.`);
    }
  };

  return (
    <ConfirmDialog
      open={!!vehicle}
      title="Cambiar precio"
      confirmLabel="Guardar precio"
      busy={action.busy}
      error={action.error}
      onConfirm={confirm}
      onClose={close}
    >
      {vehicle && (
        <div className="space-y-4">
          <p>
            Precio actual: <strong>{formatMoney(vehicle.price)}</strong>
          </p>
          <TextField
            id="price-new"
            label="Nuevo precio"
            inputMode="decimal"
            autoComplete="off"
            value={price}
            error={errors.price}
            hint="En pesos, con punto decimal y hasta dos decimales."
            onChange={(e) => setPrice(e.target.value)}
          />
          {FEATURES.priceReason && (
            <TextAreaField
              id="price-reason"
              label="Motivo"
              value={reason}
              error={errors.reason}
              maxLength={200}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}

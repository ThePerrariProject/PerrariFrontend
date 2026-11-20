"use client";

import { useCallback, useState } from "react";
import { errorTitle, ServiceError } from "./types";

/**
 * Estado común de una acción que llama al servicio (guardar, transferir, bloquear…):
 * indica si está en curso, guarda el error general y los errores por campo.
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const reset = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  /** Ejecuta la tarea. Devuelve true si salió bien; si falla, deja el error listo para mostrarse. */
  const run = useCallback(async (task: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await task();
      return true;
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      // Un error de validación ya se muestra junto a cada campo; los demás van en un aviso general.
      if (!(err instanceof ServiceError && err.kind === "validation")) setError(errorTitle(err));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, fieldErrors, run, reset };
}

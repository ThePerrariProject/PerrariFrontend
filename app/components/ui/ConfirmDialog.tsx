"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** Explica la consecuencia de la acción. */
  children: ReactNode;
  /** Texto específico de la acción, por ejemplo "Desactivar usuario". Nunca "Aceptar" ni "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  /** Mensaje de error devuelto por el servidor; se muestra como texto. */
  error?: string | null;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Diálogo de confirmación accesible. Usa el elemento nativo <dialog>, que atrapa el foco,
 * se cierra con Escape y devuelve el foco al botón que lo abrió.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancelar",
  tone = "primary",
  busy = false,
  error,
  confirmDisabled = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(e) => {
        // Escape: se cierra solo si no hay una operación en curso.
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-[#e4e2df] bg-white p-0 text-[#111] shadow-xl backdrop:bg-black/40"
    >
      {open && (
        <div className="p-5 sm:p-6">
          <h2 id={titleId} className="mb-2 text-lg font-bold">
            {title}
          </h2>
          <div id={bodyId} className="text-sm leading-relaxed text-[#2b2b2b]">
            {children}
          </div>
          {error && (
            <div className="mt-4">
              <Alert tone="error">{error}</Alert>
            </div>
          )}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={busy} autoFocus>
              {cancelLabel}
            </Button>
            <Button variant={tone} onClick={onConfirm} disabled={busy || confirmDisabled}>
              {busy ? "Procesando…" : confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}

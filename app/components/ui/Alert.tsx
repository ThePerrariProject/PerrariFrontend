import type { ReactNode } from "react";

type Tone = "error" | "warning" | "info" | "success";

// Los colores salen de variables del tema (theme.css). Los valores de respaldo son los del modo claro.
const styles: Record<Tone, string> = {
  error:
    "border-[var(--ui-error-border,#b42318)] bg-[var(--ui-error-bg,#fdeceb)] text-[var(--ui-error-text,#7a1b12)]",
  warning:
    "border-[var(--ui-warning-border,#b7791f)] bg-[var(--ui-warning-bg,#fdf3dc)] text-[var(--ui-warning-text,#6b4a00)]",
  info: "border-[var(--ui-info-border,#2b6cb0)] bg-[var(--ui-info-bg,#e8f1fb)] text-[var(--ui-info-text,#1d4e89)]",
  success:
    "border-[var(--ui-success-border,#2e7d4f)] bg-[var(--ui-success-bg,#e8f4ec)] text-[var(--ui-success-text,#1f5a37)]",
};

// Cada alerta incluye la palabra de su tipo, para no depender solo del color.
const labels: Record<Tone, string> = {
  error: "Error",
  warning: "Advertencia",
  info: "Información",
  success: "Correcto",
};

export function Alert({ tone, children, id }: { tone: Tone; children: ReactNode; id?: string }) {
  return (
    <div
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-md border-l-4 px-3 py-2.5 text-[13px] leading-normal ${styles[tone]}`}
    >
      <strong className="font-semibold">{labels[tone]}: </strong>
      {children}
    </div>
  );
}

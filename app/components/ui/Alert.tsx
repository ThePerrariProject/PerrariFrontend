import type { ReactNode } from "react";

type Tone = "error" | "warning" | "info" | "success";

// Los colores salen de variables del tema (theme.css). Los valores de respaldo son los del modo claro.
const styles: Record<Tone, string> = {
  error:
    "border-[#f3a9a4] bg-[#fff7f6] text-[#7a1b12]",
  warning:
    "border-[#d8b66b] bg-[#fffaf0] text-[#6b4a00]",
  info:
    "border-[#91b8e2] bg-[#f5f9fe] text-[#1d4e89]",
  success:
    "border-[#86b99b] bg-[#f3faf6] text-[#1f5a37]",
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

import type { ReactNode } from "react";

type Tone = "success" | "neutral" | "warning" | "role" | "info" | "danger";

const tones: Record<Tone, string> = {
  success: "bg-[var(--ui-success-chip,#e3f2e8)] text-[var(--ui-success-chip-text,#1b5a34)]",
  neutral: "bg-[var(--ui-chip,#ececec)] text-[var(--ui-chip-text,#4a4a4a)]",
  warning: "bg-[var(--ui-warning-chip,#fdf0d0)] text-[var(--ui-warning-chip-text,#6b4a00)]",
  info: "bg-[var(--ui-info-chip,#dfeafa)] text-[var(--ui-info-chip-text,#1d4e89)]",
  danger: "bg-[var(--ui-danger-chip,#fbe0dd)] text-[var(--ui-danger-chip-text,#7a1b12)]",
  role: "border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] text-[var(--ui-text-2,#2b2b2b)]",
};

// Los estados siempre se distinguen por el texto, no solo por el color.
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

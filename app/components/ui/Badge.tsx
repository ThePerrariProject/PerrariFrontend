import type { ReactNode } from "react";

type Tone = "success" | "neutral" | "warning" | "role";

const tones: Record<Tone, string> = {
  success: "bg-[#e3f2e8] text-[#1b5a34]",
  neutral: "bg-[#ececec] text-[#4a4a4a]",
  warning: "bg-[#fdf0d0] text-[#6b4a00]",
  role: "border border-[#d9d9d9] bg-white text-[#2b2b2b]",
};

// Los estados siempre se distinguen por el texto, no solo por el color.
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

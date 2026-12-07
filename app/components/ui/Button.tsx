import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger";

const base =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3.5 text-xs font-bold uppercase tracking-[0.04em] transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent,#922f2f)] " +
  "disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:cursor-not-allowed aria-disabled:opacity-55";

const variants: Record<Variant, string> = {
  primary: "bg-[var(--ui-primary,#922f2f)] text-white hover:bg-[var(--ui-primary-hover,#7a2525)] aria-disabled:hover:bg-[var(--ui-primary,#922f2f)]",
  danger: "bg-[#b42318] text-white hover:bg-[#912018] aria-disabled:hover:bg-[#b42318]",
  secondary:
    "border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] text-[var(--ui-text,#111)] hover:bg-[var(--ui-hover,#f5f3f0)] aria-disabled:hover:bg-[var(--ui-surface,#fff)]",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  /**
   * Acción no disponible: se ve deshabilitada pero sigue siendo enfocable, para que quien usa
   * lector de pantalla pueda leer la explicación (enlázala con aria-describedby).
   */
  blocked?: boolean;
};

export function Button({ variant = "secondary", blocked = false, className = "", onClick, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      aria-disabled={blocked || undefined}
      onClick={blocked ? (e) => e.preventDefault() : onClick}
      className={`${base} ${variants[variant]} ${className}`}
    />
  );
}

export function ButtonLink({
  href,
  variant = "secondary",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}

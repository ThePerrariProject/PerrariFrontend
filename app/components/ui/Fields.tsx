"use client";

import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-[0.04em] text-[#2b2b2b]";

const controlClass =
  "h-10 w-full rounded-md border bg-[#fafafa] px-3 text-sm text-[#111] outline-none transition " +
  "focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60";

const controlTone = (error?: string) =>
  error
    ? "border-[#b42318] focus:border-[#b42318] focus:ring-[#b42318]/20"
    : "border-[#d9d9d9] focus:border-[#922f2f] focus:ring-[#922f2f]/20";

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-xs text-[#b42318]">
      <span className="font-semibold">Error: </span>
      {children}
    </p>
  );
}

function describedBy(...ids: (string | false | undefined)[]) {
  const value = ids.filter(Boolean).join(" ");
  return value || undefined;
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function TextField({ id, label, error, hint, className = "", ...props }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className={`${controlClass} ${controlTone(error)} ${className}`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#6f6f6f]">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
  id: string;
  label: string;
  children: ReactNode;
};

export function SelectField({ id, label, children, className = "", ...props }: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} {...props} className={`${controlClass} ${controlTone()} ${className}`}>
        {children}
      </select>
    </div>
  );
}

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> & {
  id: string;
  label: string;
  error?: string;
  /** Id de otro elemento que describe el campo (por ejemplo, la lista de reglas). */
  describedById?: string;
};

/** Campo de contraseña con botón para mostrar u ocultar. El valor vive solo en el formulario. */
export function PasswordField({ id, label, error, describedById, className = "", ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          {...props}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(describedById, error && `${id}-error`)}
          className={`${controlClass} ${controlTone(error)} pr-24 ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute inset-y-1 right-1 rounded px-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#922f2f] hover:bg-[#f5f3f0] focus-visible:outline-2 focus-visible:outline-[#922f2f]"
        >
          {visible ? "Ocultar" : "Mostrar"}
          <span className="sr-only"> contraseña</span>
        </button>
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

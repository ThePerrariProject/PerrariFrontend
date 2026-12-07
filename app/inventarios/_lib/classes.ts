// Clases de Tailwind que se repiten en el módulo. Los colores salen de las variables del tema
// (components/ui/theme.css), con el valor claro como respaldo, para funcionar en modo claro y oscuro.

export const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-[0.04em] text-[var(--ui-text-2,#2b2b2b)]";

export const linkAction =
  "text-xs font-bold uppercase tracking-[0.04em] text-[var(--ui-accent,#922f2f)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent,#922f2f)]";

export const mutedText = "text-[var(--ui-muted,#6f6f6f)]";
export const mainText = "text-[var(--ui-text,#111)]";
export const softText = "text-[var(--ui-text-2,#2b2b2b)]";
export const lineBorder = "border-[var(--ui-border,#e4e2df)]";
export const rowLine = "border-[var(--ui-row-line,#eeeceb)]";

export const searchControl =
  "h-10 w-full rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-field,#fafafa)] pl-9 pr-3 text-sm text-[var(--ui-text,#111)] outline-none focus:border-[var(--ui-accent,#922f2f)] focus:bg-[var(--ui-surface,#fff)] focus:ring-2 focus:ring-[var(--ui-accent,#922f2f)]/20";

export const tableHead = `border-b ${lineBorder} text-xs ${mutedText}`;

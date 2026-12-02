import type { ReactNode } from "react";
import "../ui/theme.css";
import { inter } from "./fonts";
import TopBar from "./TopBar";

/**
 * Marco común de las pantallas internas: barra superior, fondo gris cálido y contenedor centrado.
 * Con `themed` sigue el modo claro u oscuro del dispositivo (variables de ui/theme.css).
 */
export default function AppShell({ children, themed = false }: { children: ReactNode; themed?: boolean }) {
  return (
    <div
      className={`${inter.className} ${themed ? "ui-theme " : ""}min-h-screen bg-[var(--ui-bg,#f5f3f0)] text-[var(--ui-text,#111)]`}
    >
      <TopBar />
      <main className="mx-auto w-full max-w-6xl px-4 py-6 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}

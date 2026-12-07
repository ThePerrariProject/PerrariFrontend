import type { ReactNode } from "react";
import "../ui/theme.css";
import { inter } from "./fonts";
import TopBar from "./TopBar";

/**
 * Marco común de las pantallas internas: barra superior, fondo adaptativo
 * y contenedor centrado. Por defecto aplica `ui-theme` para seguir automáticamente
 * el tema claro u oscuro del dispositivo (`prefers-color-scheme`).
 */
export default function AppShell({
  children,
  //quien le esta poniendo modo oscuro a la app?, si alguien lo ve , no lo haga diosmio
  themed = false,
}: {
  children: ReactNode;
  themed?: boolean;
}) {
  return (
    <div
      className={`${inter.className} ${themed ? "ui-theme " : ""}min-h-screen overflow-x-hidden bg-[var(--ui-bg,#f5f3f0)] text-[var(--ui-text,#111111)] transition-colors`}
    > 
      <TopBar />
      <main className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 print:max-w-none print:p-0">
        {children}
      </main>
    </div>
  );
}
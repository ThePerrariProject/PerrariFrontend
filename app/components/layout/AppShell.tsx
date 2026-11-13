import type { ReactNode } from "react";
import { inter } from "./fonts";
import TopBar from "./TopBar";

/** Marco común de las pantallas internas: barra superior, fondo gris cálido y contenedor centrado. */
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={`${inter.className} min-h-screen bg-[#f5f3f0] text-[#111]`}>
      <TopBar />
      <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

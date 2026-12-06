import type { ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import ClientesNav from "./_components/ClientesNav";

export default function ClientesLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <ClientesNav />
      {children}
    </AppShell>
  );
}

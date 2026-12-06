import type { ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import ClientesNav from "../clientes/_components/ClientesNav";

export default function AuditoriasLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <ClientesNav />
      {children}
    </AppShell>
  );
}

import { Suspense, type ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import ClientesNav from "../clientes/_components/ClientesNav";

export default function AuditoriasLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <ClientesNav />
      </Suspense>
      {children}
    </AppShell>
  );
}

import { Suspense, type ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import ClientesNav from "./_components/ClientesNav";

export default function ClientesLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <ClientesNav />
      </Suspense>
      {children}
    </AppShell>
  );
}

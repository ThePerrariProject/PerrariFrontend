import { Suspense, type ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import InventoryNav from "./_components/InventoryNav";

export default function InventariosLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell themed>
      <Suspense fallback={null}>
        <InventoryNav />
      </Suspense>
      {children}
    </AppShell>
  );
}

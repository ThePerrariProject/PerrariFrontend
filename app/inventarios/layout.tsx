import { Suspense, type ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import DevProfileSwitcher from "./_components/DevProfileSwitcher";
import InventoryNav from "./_components/InventoryNav";

export default function InventariosLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell themed>
      <DevProfileSwitcher />
      <Suspense fallback={null}>
        <InventoryNav />
      </Suspense>
      {children}
    </AppShell>
  );
}

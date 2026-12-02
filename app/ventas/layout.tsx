import { Suspense, type ReactNode } from "react";
import AppShell from "../components/layout/AppShell";
import SalesNav from "./_components/SalesNav";

export default function VentasLayout({ children }: { children: ReactNode }) {
  return <AppShell><Suspense fallback={null}><SalesNav /></Suspense>{children}</AppShell>;
}

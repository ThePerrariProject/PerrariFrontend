import type { Metadata } from "next";
import { Suspense } from "react";
import VehiclesList from "./_components/VehiclesList";

export const metadata: Metadata = { title: "Vehículos | Inventarios" };

// useSearchParams (filtros que llegan desde Existencias) necesita un Suspense.
export default function InventariosPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-[var(--ui-muted,#6f6f6f)]">Cargando vehículos…</p>}>
      <VehiclesList />
    </Suspense>
  );
}

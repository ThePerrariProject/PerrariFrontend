import type { Metadata } from "next";
import { Suspense } from "react";
import VehicleDetail from "../_components/VehicleDetail";

export const metadata: Metadata = { title: "Detalle de vehículo | Inventarios" };

export default function VehicleDetailPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-[var(--ui-muted,#6f6f6f)]">Cargando vehículo…</p>}>
      <VehicleDetail />
    </Suspense>
  );
}

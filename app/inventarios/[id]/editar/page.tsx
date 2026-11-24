import type { Metadata } from "next";
import { Suspense } from "react";
import EditVehicle from "../../_components/EditVehicle";

export const metadata: Metadata = { title: "Editar vehículo | Inventarios" };

export default function EditVehiclePage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-[var(--ui-muted,#6f6f6f)]">Cargando vehículo…</p>}>
      <EditVehicle />
    </Suspense>
  );
}

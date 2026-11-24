"use client";

import { PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import VehicleForm from "./VehicleForm";

export default function NewVehicle() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios", href: ROUTES.vehicles },
          { label: "Registrar vehículo" },
        ]}
        title="Registrar vehículo"
      />
      {can("VEHICLES:CREATE") ? <VehicleForm /> : <SinPermiso backHref={ROUTES.vehicles} />}
    </>
  );
}

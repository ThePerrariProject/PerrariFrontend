"use client";

import { PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import BranchForm from "./BranchForm";

export default function NewBranch() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios", href: ROUTES.vehicles },
          { label: "Sucursales", href: ROUTES.branches },
          { label: "Nueva sucursal" },
        ]}
        title="Nueva sucursal"
      />
      {can("VEHICLES:CREATE") ? <BranchForm /> : <SinPermiso backHref={ROUTES.branches} />}
    </>
  );
}

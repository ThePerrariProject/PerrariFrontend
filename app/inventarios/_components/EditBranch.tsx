"use client";

import { useParams } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { mutedText } from "../_lib/classes";
import { obtenerSucursal } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import { errorTitle, isForbidden, isNotFound } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import BranchForm from "./BranchForm";

export default function EditBranch() {
  const { id } = useParams<{ id: string }>();
  const { profile, can } = usePermissions();
  const query = useAsyncData(() => obtenerSucursal(id), `${id}:${profile.id}`);
  const branch = query.data;

  if (!can("VEHICLES:UPDATE") || isForbidden(query.error)) return <SinPermiso backHref={ROUTES.branches} />;

  if (!branch) {
    if (query.loading) {
      return (
        <div role="status" aria-busy="true" className={`text-sm ${mutedText}`}>
          Cargando sucursal…
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <Alert tone="error">{errorTitle(query.error)}</Alert>
        <div className="flex gap-2">
          {!isNotFound(query.error) && <Button onClick={query.reload}>Reintentar</Button>}
          <ButtonLink href={ROUTES.branches}>Regresar a sucursales</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios", href: ROUTES.vehicles },
          { label: "Sucursales", href: ROUTES.branches },
          { label: "Editar" },
        ]}
        title="Editar sucursal"
      />
      <BranchForm key={branch.id} branch={branch} />
    </>
  );
}

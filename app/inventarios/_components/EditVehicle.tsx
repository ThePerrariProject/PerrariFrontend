"use client";

import { useParams } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { mutedText } from "../_lib/classes";
import { obtenerVehiculo } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import { errorTitle, isForbidden, isNotFound } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import VehicleForm from "./VehicleForm";

export default function EditVehicle() {
  const { id } = useParams<{ id: string }>();
  const { profile, can } = usePermissions();
  const query = useAsyncData(() => obtenerVehiculo(id), `${id}:${profile.id}`);
  const v = query.data;

  if (!can("VEHICLES:UPDATE") || isForbidden(query.error)) return <SinPermiso backHref={ROUTES.vehicles} />;

  if (!v) {
    if (query.loading) {
      return (
        <div role="status" aria-busy="true" className={`text-sm ${mutedText}`}>
          Cargando vehículo…
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <Alert tone="error">{errorTitle(query.error)}</Alert>
        <div className="flex gap-2">
          {!isNotFound(query.error) && <Button onClick={query.reload}>Reintentar</Button>}
          <ButtonLink href={ROUTES.vehicles}>Regresar al listado</ButtonLink>
        </div>
      </div>
    );
  }

  const title = `${v.brand} ${v.model} ${v.year}`;
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios", href: ROUTES.vehicles },
          { label: title, href: ROUTES.vehicle(v.id) },
          { label: "Editar" },
        ]}
        title="Editar vehículo"
      />
      {v.status === "SOLD" ? (
        <div className="space-y-3">
          <Alert tone="info">La unidad está vendida y no admite cambios.</Alert>
          <ButtonLink href={ROUTES.vehicle(v.id)}>Regresar al detalle</ButtonLink>
        </div>
      ) : (
        <VehicleForm key={v.id} vehicle={v} />
      )}
    </>
  );
}

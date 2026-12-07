"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Fields";
import { Card } from "../../components/ui/PageHeader";
import { actualizarSucursal, crearSucursal } from "../_lib/inventory-service";
import { ROUTES } from "../_lib/routes";
import type { Branch } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { validateText } from "../_lib/validation";
import { FEATURES } from "../_lib/features";
import { setFlash } from "../_lib/flash";

const FIELDS = ["name", "city", "address"] as const; // "city" solo se valida si la API la tiene (features.ts)
const IDS = { name: "sucursal-nombre", city: "sucursal-ciudad", address: "sucursal-direccion" } as const;

/** Formulario de alta (sin `branch`) y de edición (con `branch`) de sucursal. */
export default function BranchForm({ branch }: { branch?: Branch }) {
  const editing = !!branch;
  const router = useRouter();
  const action = useAction();
  const [name, setName] = useState(branch?.name ?? "");
  const [city, setCity] = useState(branch?.city ?? "");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const errors = { ...clientErrors, ...action.fieldErrors };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (action.busy) return;

    const found: Record<string, string> = {};
    const nameError = validateText(name, "el nombre de la sucursal", 60);
    if (nameError) found.name = nameError;
    else if (name.trim().length < 3) found.name = "El nombre debe tener al menos 3 caracteres.";
    const cityError = FEATURES.branchCity ? validateText(city, "la ciudad", 60) : undefined;
    if (cityError) found.city = cityError;
    const addressError = validateText(address, "la dirección", 120);
    if (addressError) found.address = addressError;

    setClientErrors(found);
    const firstInvalid = FIELDS.find((f) => found[f]);
    if (firstInvalid) {
      document.getElementById(IDS[firstInvalid])?.focus();
      return;
    }

    const ok = await action.run(async () => {
      if (editing) await actualizarSucursal(branch.id, { name, city, address });
      else await crearSucursal({ name, city, address });
    });
    if (ok) {
      setFlash(editing ? "La sucursal se actualizó correctamente." : "Sucursal registrada correctamente.");
      router.push(ROUTES.branches);
    }
  };

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-4">
        {action.error && <Alert tone="error">{action.error}</Alert>}
        <TextField id={IDS.name} label="Nombre" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoComplete="off" />
        {FEATURES.branchCity && (
          <TextField id={IDS.city} label="Ciudad" value={city} onChange={(e) => setCity(e.target.value)} error={errors.city} autoComplete="off" />
        )}
        <TextField id={IDS.address} label="Dirección" value={address} onChange={(e) => setAddress(e.target.value)} error={errors.address} autoComplete="off" />
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <ButtonLink href={ROUTES.branches}>Cancelar</ButtonLink>
          <Button type="submit" variant="primary" disabled={action.busy}>
            {action.busy ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { SelectField, TextField } from "../../components/ui/Fields";
import { Card } from "../../components/ui/PageHeader";
import { mainText, mutedText, rowLine } from "../_lib/classes";
import { setFlash } from "../_lib/flash";
import { formatMoney } from "../_lib/format";
import { actualizarVehiculo, crearVehiculo, obtenerOpcionesFiltro } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import type { Vehicle } from "../_lib/types";
import { useAction } from "../_lib/use-action";
import { useAsyncData } from "../_lib/use-async-data";
import { validateOptionalText, validatePrice, validateText, validateVin, validateYear } from "../_lib/validation";

/** Orden de los campos, para enviar el foco al primero con error. */
const FIELD_ORDER = ["vin", "brand", "model", "year", "color", "purchasePrice", "price", "branchId"] as const;
const FIELD_IDS: Record<(typeof FIELD_ORDER)[number], string> = {
  vin: "vehiculo-vin",
  brand: "vehiculo-marca",
  model: "vehiculo-modelo",
  year: "vehiculo-anio",
  color: "vehiculo-color",
  purchasePrice: "vehiculo-precio-compra",
  price: "vehiculo-precio",
  branchId: "vehiculo-sucursal",
};

function ReadOnlyRow({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <div className={`border-b ${rowLine} pb-3`}>
      <p className={`text-xs font-semibold uppercase tracking-[0.04em] ${mutedText}`}>{label}</p>
      <p className={`mt-1 text-sm ${mainText}`}>{children}</p>
      <p className={`mt-0.5 text-xs ${mutedText}`}>{note}</p>
    </div>
  );
}

/** Formulario de alta (sin `vehicle`) y de edición (con `vehicle`). */
export default function VehicleForm({ vehicle }: { vehicle?: Vehicle }) {
  const editing = !!vehicle;
  const router = useRouter();
  const { profile } = usePermissions();
  const options = useAsyncData(() => obtenerOpcionesFiltro(), `options:${profile.id}`);
  const action = useAction();

  const [vin, setVin] = useState(vehicle?.vin ?? "");
  const [brand, setBrand] = useState(vehicle?.brand ?? "");
  const [model, setModel] = useState(vehicle?.model ?? "");
  const [year, setYear] = useState(vehicle ? String(vehicle.year) : "");
  const [color, setColor] = useState(vehicle?.color ?? "");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [price, setPrice] = useState("");
  const [branchId, setBranchId] = useState("");
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const errors = { ...clientErrors, ...action.fieldErrors };
  const activeBranches = (options.data?.branches ?? []).filter((b) => b.isActive);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (action.busy) return;

    const found: Record<string, string> = {};
    if (!editing) {
      const vinError = validateVin(vin);
      if (vinError) found.vin = vinError;
    }
    const brandError = validateText(brand, "la marca", 40);
    if (brandError) found.brand = brandError;
    const modelError = validateText(model, "el modelo", 40);
    if (modelError) found.model = modelError;
    const parsedYear = validateYear(year);
    if (parsedYear.error) found.year = parsedYear.error;
    const colorError = validateOptionalText(color, 50);
    if (colorError) found.color = colorError;
    const parsedPrice = editing ? { value: vehicle.price } : validatePrice(price);
    if (parsedPrice.error) found.price = parsedPrice.error;
    const parsedPurchase = editing ? { value: vehicle.purchasePrice ?? vehicle.price } : validatePrice(purchasePrice);
    if (parsedPurchase.error) found.purchasePrice = parsedPurchase.error;
    if (!editing && !branchId) found.branchId = "Seleccione la sucursal.";

    setClientErrors(found);
    const firstInvalid = FIELD_ORDER.find((f) => found[f]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    if (parsedYear.value === undefined || parsedPrice.value === undefined || parsedPurchase.value === undefined) return;
    const yearValue = parsedYear.value;
    const priceValue = parsedPrice.value;
    const purchaseValue = parsedPurchase.value;

    let savedId = vehicle?.id ?? "";
    const ok = await action.run(async () => {
      if (editing) {
        await actualizarVehiculo(vehicle.id, { brand, model, year: yearValue, color });
      } else {
        const created = await crearVehiculo({
          vin: vin.trim(),
          brand,
          model,
          year: yearValue,
          color,
          purchasePrice: purchaseValue,
          price: priceValue,
          branchId,
        });
        savedId = created.id;
      }
    });
    if (ok) {
      setFlash(editing ? "Los datos del vehículo se actualizaron correctamente." : "Vehículo registrado correctamente.");
      router.push(ROUTES.vehicle(savedId));
    }
  };

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-4">
        {action.error && <Alert tone="error">{action.error}</Alert>}

        {editing ? (
          <div className="space-y-3">
            <ReadOnlyRow label="VIN" note="El VIN no se puede modificar.">
              <span className="font-mono">{vehicle.vin}</span>
            </ReadOnlyRow>
            <ReadOnlyRow label="Precio de venta" note="El precio se cambia con la acción «Cambiar precio» del detalle.">
              {formatMoney(vehicle.price)}
            </ReadOnlyRow>
            <ReadOnlyRow label="Sucursal" note="La sucursal se cambia con la acción «Transferir».">
              {vehicle.branchName}
            </ReadOnlyRow>
          </div>
        ) : (
          <TextField
            id={FIELD_IDS.vin}
            label="VIN"
            value={vin}
            onChange={(e) => setVin(e.target.value.toUpperCase().replace(/\s/g, ""))}
            error={errors.vin}
            hint="17 caracteres, letras y números, sin las letras I, O ni Q."
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="font-mono uppercase"
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id={FIELD_IDS.brand} label="Marca" value={brand} onChange={(e) => setBrand(e.target.value)} error={errors.brand} autoComplete="off" />
          <TextField id={FIELD_IDS.model} label="Modelo" value={model} onChange={(e) => setModel(e.target.value)} error={errors.model} autoComplete="off" />
          <TextField
            id={FIELD_IDS.year}
            label="Año"
            inputMode="numeric"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            error={errors.year}
            hint="Desde 1950 hasta el año siguiente al actual."
            autoComplete="off"
          />
          <TextField id={FIELD_IDS.color} label="Color (opcional)" value={color} onChange={(e) => setColor(e.target.value)} error={errors.color} autoComplete="off" />
        </div>

        {!editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id={FIELD_IDS.purchasePrice}
              label="Precio de compra"
              inputMode="decimal"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              error={errors.purchasePrice}
              hint="En pesos, con punto decimal y hasta dos decimales."
              autoComplete="off"
            />
            <TextField
              id={FIELD_IDS.price}
              label="Precio de venta"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              error={errors.price}
              hint="En pesos, con punto decimal y hasta dos decimales."
              autoComplete="off"
            />
            <SelectField
              id={FIELD_IDS.branchId}
              label="Sucursal inicial"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              error={errors.branchId}
              disabled={options.loading && !options.data}
            >
              <option value="">{options.loading && !options.data ? "Cargando sucursales…" : "Seleccione una sucursal"}</option>
              {activeBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </SelectField>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <ButtonLink href={editing ? ROUTES.vehicle(vehicle.id) : ROUTES.vehicles}>Cancelar</ButtonLink>
          <Button type="submit" variant="primary" disabled={action.busy}>
            {action.busy ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

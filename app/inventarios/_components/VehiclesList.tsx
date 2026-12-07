"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { SelectField, TextField } from "../../components/ui/Fields";
import { PlusIcon, SearchIcon } from "../../components/ui/Icons";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { labelClass, linkAction, lineBorder, mainText, mutedText, rowLine, searchControl, softText, tableHead } from "../_lib/classes";
import { isDisplayStatus, STATUS_LABELS, STATUS_ORDER } from "../_lib/dictionaries";
import { FEATURES } from "../_lib/features";
import { displayStatus, formatMoney } from "../_lib/format";
import { listarVehiculos, obtenerOpcionesFiltro } from "../_lib/inventory-service";
import { usePermissions } from "../_lib/permissions";
import { ROUTES } from "../_lib/routes";
import { canTransferStatus } from "../_lib/status-rules";
import { errorTitle, isForbidden, type DisplayStatus, type Vehicle } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { useNow } from "../_lib/use-now";
import { parseFilterPrice } from "../_lib/validation";
import { LockInfo } from "./LockInfo";
import { StatusBadge } from "./StatusBadge";
import TransferDialog from "./TransferDialog";

const PAGE_SIZE = 10;

interface Initial {
  branchId: string;
  status: DisplayStatus | "ALL";
}

function RowActions({
  vehicle,
  canEdit,
  onTransfer,
}: {
  vehicle: Vehicle;
  canEdit: boolean;
  onTransfer: (v: Vehicle) => void;
}) {
  const name = `${vehicle.brand} ${vehicle.model} ${vehicle.year}`;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <Link href={ROUTES.vehicle(vehicle.id)} className={linkAction}>
        Ver detalle<span className="sr-only"> de {name}</span>
      </Link>
      {canEdit && vehicle.status !== "SOLD" && (
        <Link href={ROUTES.editVehicle(vehicle.id)} className={linkAction}>
          Editar<span className="sr-only"> {name}</span>
        </Link>
      )}
      {canEdit && canTransferStatus(vehicle.status) && (
        <button type="button" onClick={() => onTransfer(vehicle)} className={linkAction}>
          Transferir<span className="sr-only"> {name}</span>
        </button>
      )}
    </div>
  );
}

function VehiclesTable({
  vehicles,
  now,
  canEdit,
  onTransfer,
}: {
  vehicles: Vehicle[];
  now: number;
  canEdit: boolean;
  onTransfer: (v: Vehicle) => void;
}) {
  return (
    <>
      {/* Pantallas medianas y grandes: tabla que se desplaza dentro de su contenedor */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[62rem] text-left text-sm">
          <caption className="sr-only">Listado de vehículos</caption>
          <thead>
            <tr className={tableHead}>
              <th scope="col" className="py-2 pr-3 font-semibold">VIN</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Marca</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Modelo</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Año</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Color</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Precio</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Sucursal</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Estatus</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Bloqueo</th>
              <th scope="col" className="py-2 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className={`border-b ${rowLine} align-top last:border-0`}>
                <td className="py-3 pr-3 font-mono text-xs">{v.vin}</td>
                <td className={`py-3 pr-3 font-semibold ${mainText}`}>{v.brand}</td>
                <td className="py-3 pr-3">{v.model}</td>
                <td className="py-3 pr-3 tabular-nums">{v.year}</td>
                <td className="py-3 pr-3">{v.color || "—"}</td>
                <td className="whitespace-nowrap py-3 pr-3 text-right tabular-nums">{formatMoney(v.price)}</td>
                <td className="py-3 pr-3">{v.branchName}</td>
                <td className="py-3 pr-3"><StatusBadge status={displayStatus(v, now)} /></td>
                <td className="py-3 pr-3"><LockInfo lock={v.lock} /></td>
                <td className="py-3"><RowActions vehicle={v} canEdit={canEdit} onTransfer={onTransfer} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Teléfono: una tarjeta por vehículo, sin desplazamiento lateral */}
      <ul className="space-y-3 md:hidden" aria-label="Listado de vehículos">
        {vehicles.map((v) => (
          <li key={v.id} className={`rounded-md border ${lineBorder} p-3`}>
            <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
              <p className={`font-semibold ${mainText}`}>
                {v.brand} {v.model} {v.year}
              </p>
              <StatusBadge status={displayStatus(v, now)} />
            </div>
            <p className="mb-2 break-all font-mono text-xs">{v.vin}</p>
            <p className={`mb-1 text-sm ${softText}`}>
              {v.color || "Sin color"} · {formatMoney(v.price)}
            </p>
            <p className={`mb-2 text-sm ${softText}`}>{v.branchName}</p>
            <div className="mb-3"><LockInfo lock={v.lock} /></div>
            <RowActions vehicle={v} canEdit={canEdit} onTransfer={onTransfer} />
          </li>
        ))}
      </ul>
    </>
  );
}

function TableSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <p className={`mb-3 text-sm ${mutedText}`}>Cargando vehículos…</p>
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-md bg-[var(--ui-row-line,#eeeceb)]" />
        ))}
      </div>
    </div>
  );
}

function VehiclesView({ initial }: { initial: Initial }) {
  const now = useNow();
  const { profile, can } = usePermissions();
  const [searchInput, setSearchInput] = useState("");
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  const [search, setSearch] = useState("");
  const [minPrice, setMinPrice] = useState<number | undefined>();
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [branchId, setBranchId] = useState(initial.branchId);
  const [status, setStatus] = useState<DisplayStatus | "ALL">(initial.status);
  const [year, setYear] = useState("ALL");
  const [page, setPage] = useState(1);
  const [transferTarget, setTransferTarget] = useState<Vehicle | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // La búsqueda y los precios esperan un momento después de escribir para no consultar en cada tecla.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setMinPrice(parseFilterPrice(minInput));
      setMaxPrice(parseFilterPrice(maxInput));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, minInput, maxInput]);

  const rangeInvalid = minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice;
  const options = useAsyncData(() => obtenerOpcionesFiltro(), `options:${profile.id}`);
  const vehicles = useAsyncData(
    () =>
      listarVehiculos({
        search,
        branchId,
        status,
        year,
        minPrice: rangeInvalid ? undefined : minPrice,
        maxPrice: rangeInvalid ? undefined : maxPrice,
        page,
        pageSize: PAGE_SIZE,
      }),
    JSON.stringify({ search, branchId, status, year, minPrice, maxPrice, page, profile: profile.id }),
  );

  const data = vehicles.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const filtersActive = !!(search || branchId !== "ALL" || status !== "ALL" || year !== "ALL" || minPrice !== undefined || maxPrice !== undefined);
  const forbidden = !can("VEHICLES:READ") || isForbidden(vehicles.error);

  const clearFilters = () => {
    setSearchInput("");
    setMinInput("");
    setMaxInput("");
    setSearch("");
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setBranchId("ALL");
    setStatus("ALL");
    setYear("ALL");
    setPage(1);
  };

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Inventarios" },
        ]}
        title="Vehículos"
        actions={
          can("VEHICLES:CREATE") && (
            <ButtonLink href={ROUTES.newVehicle} variant="primary">
              <PlusIcon /> Registrar vehículo
            </ButtonLink>
          )
        }
      />

      {forbidden ? (
        <SinPermiso backHref={ROUTES.modules} />
      ) : (
        <Card>
          {notice && (
            <div className="mb-4" aria-live="polite">
              <Alert tone="success">{notice}</Alert>
            </div>
          )}
          <form
            role="search"
            aria-label="Filtros de vehículos"
            onSubmit={(e) => e.preventDefault()}
            className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:items-end"
          >
            <div className="col-span-2">
              <label htmlFor="vehiculos-buscar" className={labelClass}>
                Buscar
              </label>
              <div className="relative">
                <SearchIcon className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedText}`} />
                <input
                  id="vehiculos-buscar"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="VIN, marca o modelo"
                  autoComplete="off"
                  className={searchControl}
                />
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
            <SelectField
              id="filtro-sucursal"
              label="Sucursal"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Todas las sucursales</option>
              {(options.data?.branches ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.isActive ? "" : " (inactiva)"}
                </option>
              ))}
            </SelectField>
            </div>
            <div className="col-span-2 sm:col-span-1">
            <SelectField
              id="filtro-estatus"
              label="Estatus"
              value={status}
              onChange={(e) => {
                setStatus(isDisplayStatus(e.target.value) ? e.target.value : "ALL");
                setPage(1);
              }}
            >
              <option value="ALL">Todos los estatus</option>
              {STATUS_ORDER.filter((s) => s !== "BLOCKED" || FEATURES.blockedFilter).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </SelectField>
            </div>
            {FEATURES.yearFilter && (
            <div className="col-span-2 sm:col-span-1">
            <SelectField
              id="filtro-anio"
              label="Año"
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Todos los años</option>
              {(options.data?.years ?? []).map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </SelectField>
            </div>
            )}
            {FEATURES.priceFilter && (
              <>
            <TextField
              id="filtro-precio-min"
              label="Precio mínimo"
              type="number"
              min={0}
              inputMode="decimal"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              error={rangeInvalid ? "El mínimo no puede ser mayor que el máximo." : undefined}
            />
            <TextField
              id="filtro-precio-max"
              label="Precio máximo"
              type="number"
              min={0}
              inputMode="decimal"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
            />
              </>
            )}
            {filtersActive && (
              <div className="col-span-2 lg:col-span-1">
                <Button onClick={clearFilters}>Limpiar filtros</Button>
              </div>
            )}
          </form>

          {vehicles.loading ? (
            <TableSkeleton />
          ) : vehicles.error ? (
            <div className="space-y-3">
              <Alert tone="error">{errorTitle(vehicles.error)}</Alert>
              <Button onClick={vehicles.reload}>Reintentar</Button>
            </div>
          ) : data && data.items.length === 0 ? (
            <div className="space-y-3">
              <Alert tone="info">
                No hay vehículos que coincidan con la búsqueda. Cambie los filtros o registre una unidad nueva.
              </Alert>
              <div className="flex flex-wrap gap-2">
                {filtersActive && <Button onClick={clearFilters}>Limpiar filtros</Button>}
                {can("VEHICLES:CREATE") && (
                  <ButtonLink href={ROUTES.newVehicle} variant="primary">
                    <PlusIcon /> Registrar vehículo
                  </ButtonLink>
                )}
              </div>
            </div>
          ) : data ? (
            <div aria-busy={vehicles.loading}>
              <VehiclesTable
                vehicles={data.items}
                now={now}
                canEdit={can("VEHICLES:UPDATE")}
                onTransfer={(v) => {
                  setNotice(null);
                  setTransferTarget(v);
                }}
              />
              <div className={`mt-4 flex flex-col gap-3 border-t ${lineBorder} pt-4 sm:flex-row sm:items-center sm:justify-between`}>
                <p aria-live="polite" className={`text-xs ${mutedText}`}>
                  Mostrando {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + data.items.length} de {data.total} vehículos
                </p>
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </div>
            </div>
          ) : null}
        </Card>
      )}

      <TransferDialog
        vehicle={transferTarget}
        branches={options.data?.branches}
        onClose={() => setTransferTarget(null)}
        onConflict={vehicles.reload}
        onDone={(message) => {
          setTransferTarget(null);
          setNotice(message);
          vehicles.reload();
        }}
      />
    </>
  );
}

/** Listado de vehículos. Los filtros iniciales pueden venir de la dirección (?status=…&branch=…), por ejemplo desde Existencias. */
export default function VehiclesList() {
  const params = useSearchParams();
  const statusParam = params.get("status");
  const initial: Initial = {
    branchId: params.get("branch") ?? "ALL",
    status: isDisplayStatus(statusParam) && (statusParam !== "BLOCKED" || FEATURES.blockedFilter) ? statusParam : "ALL",
  };
  return <VehiclesView key={params.toString()} initial={initial} />;
}

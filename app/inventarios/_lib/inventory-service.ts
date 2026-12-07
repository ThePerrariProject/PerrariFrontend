// ÚNICO archivo que habla con la API de Inventarios. Las pantallas solo llaman a estas funciones.
// Cada función conserva su firma y devuelve los tipos de types.ts; los nombres y formatos de la API se
// convierten en api-mappers.ts. Los errores se lanzan como ServiceError (ver api-errors.ts).
//
// El servidor es quien aplica las reglas de negocio y los permisos; el frontend solo oculta lo que no corresponde.

import api from "../../routes";
import { toServiceError } from "./api-errors";
import {
  branchFromApi,
  branchSummaryFromApi,
  movementFromApi,
  toApiStatus,
  vehicleFromDetail,
  vehicleFromList,
  type ApiBranch,
  type ApiMovement,
  type ApiPaged,
  type ApiVehicleDetail,
  type ApiVehicleListItem,
} from "./api-mappers";
import { getSession, hasPermission, NO_SESSION } from "./session";
import {
  ServiceError,
  type Branch,
  type BranchInput,
  type BranchSummary,
  type ChangePriceInput,
  type ChangeStatusInput,
  type CreateVehicleInput,
  type FilterOptions,
  type ListVehiclesParams,
  type Paged,
  type StockSummary,
  type TransferInput,
  type UpdateVehicleInput,
  type Vehicle,
  type VehicleDetail,
} from "./types";

export { ServiceError } from "./types";

/**
 * Ejecuta una petición y convierte cualquier error en ServiceError.
 * Sin access token no se llama a la API: no tendría sesión y devolvería 401.
 */
async function call<T>(task: () => Promise<T>, fieldMap?: Record<string, string>): Promise<T> {
  if (getSession() === NO_SESSION) throw new ServiceError("forbidden", "Su sesión ha expirado. Ingrese nuevamente.");
  try {
    return await task();
  } catch (err) {
    throw toServiceError(err, fieldMap);
  }
}

const getDetail = async (id: string) => (await api.get<ApiVehicleDetail>(`/api/vehicles/${id}`)).data;

/**
 * La API reemplaza todos los datos del vehículo en cada PUT. Para cambiar solo una parte se lee el vehículo
 * y se reenvía completo (incluida la tarifa de renta, que de otro modo se borraría).
 */
async function putVehicle(
  id: string,
  changes: Partial<{ brand: string; model: string; year: number; color: string; salePrice: number }>,
): Promise<Vehicle> {
  const current = await getDetail(id);
  const color = changes.color !== undefined ? changes.color : (current.color ?? "");
  const { data } = await api.put<ApiVehicleDetail>(`/api/vehicles/${id}`, {
    brand: changes.brand ?? current.brand,
    model: changes.model ?? current.model,
    year: changes.year ?? current.year,
    color: color.trim() || null,
    salePrice: changes.salePrice ?? current.salePrice,
    rentDailyRate: current.rentDailyRate,
  });
  return vehicleFromDetail(data);
}

// ---------- Vehículos ----------

export function listarVehiculos(params: ListVehiclesParams = {}): Promise<Paged<Vehicle>> {
  const { search = "", branchId = "ALL", status = "ALL", page = 1, pageSize = 10 } = params;
  // El año y el rango de precio no se envían: la API no los filtra (ver features.ts).
  return call(async () => {
    const { data } = await api.get<ApiPaged<ApiVehicleListItem>>("/api/vehicles", {
      params: {
        search: search.trim() || undefined,
        branchId: branchId === "ALL" ? undefined : branchId,
        status: status === "ALL" || status === "BLOCKED" ? undefined : toApiStatus(status),
        page,
        pageSize,
      },
    });

    // El listado solo dice si una unidad está bloqueada. Para mostrar quién la tiene y cuánto falta,
    // se pide el detalle de las bloqueadas (a lo mucho una página). Se simplifica si backend agrega esos campos al listado.
    const items = await Promise.all(
      data.items.map(async (item) => {
        const base = vehicleFromList(item);
        if (!item.isLocked) return base;
        try {
          return vehicleFromDetail(await getDetail(item.id));
        } catch {
          return base;
        }
      }),
    );
    return { items, total: data.totalCount, page: data.page, pageSize: data.pageSize };
  });
}

export function obtenerOpcionesFiltro(): Promise<FilterOptions> {
  return call(async () => {
    const { data } = await api.get<ApiBranch[]>("/api/branches");
    return {
      branches: data.map((b) => ({ id: b.id, name: b.name, isActive: true })),
      years: [], // el filtro por año está oculto hasta que la API lo soporte
    };
  });
}

export function obtenerVehiculo(id: string): Promise<VehicleDetail> {
  return call(async () => {
    const [detail, movements] = await Promise.all([
      getDetail(id),
      api.get<ApiPaged<ApiMovement>>(`/api/vehicles/${id}/movements`, { params: { page: 1, pageSize: 100 } }),
    ]);
    return { ...vehicleFromDetail(detail), movements: movements.data.items.map(movementFromApi) };
  });
}

export function crearVehiculo(input: CreateVehicleInput): Promise<Vehicle> {
  return call(
    async () => {
      const { data } = await api.post<ApiVehicleDetail>("/api/vehicles", {
        vin: input.vin.trim(),
        brand: input.brand.trim(),
        model: input.model.trim(),
        year: input.year,
        color: input.color.trim() || null,
        purchasePrice: input.purchasePrice,
        salePrice: input.price,
        rentDailyRate: null,
        branchId: input.branchId,
      });
      return vehicleFromDetail(data);
    },
    { salePrice: "price" },
  );
}

export function actualizarVehiculo(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
  return call(() => putVehicle(id, { brand: input.brand, model: input.model, year: input.year, color: input.color }), {
    salePrice: "price",
  });
}

/** Cambia el precio de venta. La API no tiene un endpoint solo de precio ni guarda el motivo. */
export function cambiarPrecio(id: string, input: ChangePriceInput): Promise<Vehicle> {
  return call(() => putVehicle(id, { salePrice: input.price }), { salePrice: "price" });
}

export function cambiarEstatus(id: string, input: ChangeStatusInput): Promise<Vehicle> {
  return call(async () => {
    const { data } = await api.put<ApiVehicleDetail>(`/api/vehicles/${id}/status`, { status: toApiStatus(input.status) });
    return vehicleFromDetail(data);
  });
}

/** Traslada la unidad a otra sucursal. La API no guarda el motivo. */
export function transferirVehiculo(id: string, input: TransferInput): Promise<Vehicle> {
  return call(
    async () => {
      const { data } = await api.post<ApiVehicleDetail>(`/api/vehicles/${id}/transfer`, {
        destinationBranchId: input.toBranchId,
      });
      return vehicleFromDetail(data);
    },
    { destinationBranchId: "toBranchId" },
  );
}

export function bloquearVehiculo(id: string): Promise<Vehicle> {
  return call(async () => {
    const { data } = await api.post<ApiVehicleDetail>(`/api/vehicles/${id}/lock`);
    return vehicleFromDetail(data);
  });
}

/**
 * Libera el bloqueo. Quien lo puso usa /unlock; si lo tiene otra persona, solo quien tiene
 * VEHICLES:UPDATE puede liberarlo (/force-unlock).
 */
export function liberarVehiculo(id: string): Promise<Vehicle> {
  return call(async () => {
    const current = await getDetail(id);
    if (!current.isLocked) throw new ServiceError("conflict", "La unidad no está bloqueada.");

    const mine = current.lockedByUserId === getSession().userId;
    if (mine) {
      await api.post(`/api/vehicles/${id}/unlock`);
    } else if (hasPermission("VEHICLES:UPDATE")) {
      await api.post(`/api/vehicles/${id}/force-unlock`);
    } else {
      throw new ServiceError(
        "conflict",
        `La unidad está bloqueada por ${current.lockedByName ?? "otra persona"}. Solo esa persona o un encargado de inventario puede liberarla.`,
      );
    }
    return vehicleFromDetail(await getDetail(id));
  });
}

// ---------- Existencias ----------

/** Pendiente: la API no tiene un endpoint de existencias (la pantalla está oculta, ver features.ts). */
export async function obtenerExistencias(): Promise<StockSummary> {
  throw new ServiceError("conflict", "El resumen de existencias todavía no está disponible.");
}

// ---------- Sucursales ----------

export function listarSucursales(): Promise<BranchSummary[]> {
  return call(async () => {
    const { data } = await api.get<ApiBranch[]>("/api/branches");
    return data.map(branchSummaryFromApi).sort((a, b) => a.name.localeCompare(b.name, "es"));
  });
}

export function obtenerSucursal(id: string): Promise<Branch> {
  return call(async () => branchFromApi((await api.get<ApiBranch>(`/api/branches/${id}`)).data));
}

export function crearSucursal(input: BranchInput): Promise<Branch> {
  return call(async () => {
    const { data } = await api.post<ApiBranch>("/api/branches", {
      name: input.name.trim(),
      address: input.address.trim() || null,
      phone: null,
    });
    return branchFromApi(data);
  });
}

export function actualizarSucursal(id: string, input: BranchInput): Promise<Branch> {
  return call(async () => {
    // El PUT reemplaza todo: se conserva el teléfono que ya tenía la sucursal.
    const current = (await api.get<ApiBranch>(`/api/branches/${id}`)).data;
    const { data } = await api.put<ApiBranch>(`/api/branches/${id}`, {
      name: input.name.trim(),
      address: input.address.trim() || null,
      phone: current.phone,
    });
    return branchFromApi(data);
  });
}

/** Pendiente: la API no tiene desactivar ni reactivar sucursales (ver features.ts). */
export async function desactivarSucursal(id: string): Promise<Branch> {
  void id;
  throw new ServiceError("conflict", "Desactivar sucursales todavía no está disponible.");
}

export async function reactivarSucursal(id: string): Promise<Branch> {
  void id;
  throw new ServiceError("conflict", "Reactivar sucursales todavía no está disponible.");
}

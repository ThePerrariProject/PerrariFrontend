// Único adaptador de Ventas hacia la API del backend.
// Las pantallas solo llaman a estas funciones y consumen los tipos de types.ts.

import api from "../../routes";
import { toServiceError } from "./api-errors";
import {
  clientFromApi,
  lockFromApi,
  quotationFromDetail,
  quotationFromList,
  receiptFromApi,
  saleFromDetail,
  saleFromList,
  simulationFromApi,
  vehicleFromApi,
  type ApiClientListItem,
  type ApiPaged,
  type ApiQuotationDetail,
  type ApiQuotationListItem,
  type ApiQuotationSimulation,
  type ApiSaleDetail,
  type ApiSaleListItem,
  type ApiSaleReceipt,
  type ApiVehicleDetail,
  type ApiVehicleListItem,
} from "./api-mappers";
import { getProfile, NO_SESSION } from "./session";
import {
  ServiceError,
  type CancelVentaInput,
  type Cliente,
  type CloseVentaInput,
  type ComprobanteVenta,
  type Cotizacion,
  type CreateCotizacionInput,
  type ListCotizacionesParams,
  type ListVentasParams,
  type Paged,
  type SimulacionCotizacion,
  type VehiculoVenta,
  type VehicleLock,
  type Venta,
} from "./types";

export { ServiceError } from "./types";

async function call<T>(task: () => Promise<T>, fieldMap?: Record<string, string>): Promise<T> {
  if (getProfile() === NO_SESSION) {
    throw new ServiceError("forbidden", "Su sesión ha expirado. Ingrese nuevamente.");
  }
  try {
    return await task();
  } catch (err) {
    throw toServiceError(err, fieldMap);
  }
}

export function listarVentas(params: ListVentasParams = {}): Promise<Paged<Venta>> {
  return call(async () => {
    const { data } = await api.get<ApiPaged<ApiSaleListItem>>("/api/sales", {
      params: {
        search: params.search?.trim() || undefined,
        clientId: params.clientId || undefined,
        vehicleId: params.vehicleId || undefined,
        userId: params.userId || undefined,
        status: params.status && params.status !== "ALL" ? params.status : undefined,
        paymentMethod: params.paymentMethod && params.paymentMethod !== "ALL" ? params.paymentMethod : undefined,
        from: params.dateFrom || undefined,
        to: params.dateTo || undefined,
        page: params.page || 1,
        pageSize: params.pageSize || 8,
      },
    });
    return {
      items: data.items.map(saleFromList),
      total: data.totalCount,
      page: data.page,
      pageSize: data.pageSize,
    };
  });
}

export function listarVentasPorCliente(clientId: string, params: ListVentasParams = {}): Promise<Paged<Venta>> {
  return call(async () => {
    const { data } = await api.get<ApiPaged<ApiSaleListItem>>(`/api/clients/${clientId}/sales`, {
      params: {
        search: params.search?.trim() || undefined,
        status: params.status && params.status !== "ALL" ? params.status : undefined,
        paymentMethod: params.paymentMethod && params.paymentMethod !== "ALL" ? params.paymentMethod : undefined,
        from: params.dateFrom || undefined,
        to: params.dateTo || undefined,
        page: params.page || 1,
        pageSize: params.pageSize || 8,
      },
    });
    return {
      items: data.items.map(saleFromList),
      total: data.totalCount,
      page: data.page,
      pageSize: data.pageSize,
    };
  });
}

export function obtenerVenta(id: string): Promise<Venta> {
  return call(async () => {
    const { data } = await api.get<ApiSaleDetail>(`/api/sales/${id}`);
    return saleFromDetail(data);
  });
}

export function obtenerComprobante(id: string): Promise<ComprobanteVenta> {
  return call(async () => {
    const { data } = await api.get<ApiSaleReceipt>(`/api/sales/${id}/receipt`);
    return receiptFromApi(data);
  });
}

export function listarCotizaciones(params: ListCotizacionesParams = {}): Promise<Paged<Cotizacion>> {
  return call(async () => {
    const { data } = await api.get<ApiPaged<ApiQuotationListItem>>("/api/quotations", {
      params: {
        search: params.search?.trim() || undefined,
        clientId: params.clientId || undefined,
        vehicleId: params.vehicleId || undefined,
        userId: params.userId || undefined,
        status: params.status && params.status !== "ALL" ? params.status : undefined,
        page: params.page || 1,
        pageSize: params.pageSize || 8,
      },
    });
    return {
      items: data.items.map(quotationFromList),
      total: data.totalCount,
      page: data.page,
      pageSize: data.pageSize,
    };
  });
}

export function obtenerCotizacion(id: string): Promise<Cotizacion> {
  return call(async () => {
    const { data } = await api.get<ApiQuotationDetail>(`/api/quotations/${id}`);
    return quotationFromDetail(data);
  });
}

export function buscarClientes(search = ""): Promise<Cliente[]> {
  return call(async () => {
    const { data } = await api.get<ApiPaged<ApiClientListItem>>("/api/clients", {
      params: {
        search: search.trim() || undefined,
        isActive: true,
        page: 1,
        pageSize: 50,
      },
    });
    return data.items.map(clientFromApi);
  });
}

export function buscarVehiculosDisponibles(search = ""): Promise<VehiculoVenta[]> {
  return call(async () => {
    const { data } = await api.get<ApiPaged<ApiVehicleListItem>>("/api/vehicles", {
      params: {
        search: search.trim() || undefined,
        status: "AVAILABLE",
        page: 1,
        pageSize: 50,
      },
    });
    return data.items.map(vehicleFromApi);
  });
}

export function simularCotizacion(
  vehicleId: string,
  downPayment: number,
  termMonths: number,
): Promise<SimulacionCotizacion> {
  return call(async () => {
    const { data } = await api.post<ApiQuotationSimulation>("/api/quotations/simulate", {
      vehicleId,
      downPayment: termMonths === 0 ? null : downPayment,
      termMonths,
    });
    return simulationFromApi(data);
  });
}

export function crearCotizacion(input: CreateCotizacionInput): Promise<Cotizacion> {
  return call(async () => {
    const { data } = await api.post<ApiQuotationDetail>("/api/quotations/create", {
      clientId: input.clientId,
      vehicleId: input.vehicleId,
      downPayment: input.termMonths === 0 ? null : (input.downPayment ?? null),
      termMonths: input.termMonths,
      validUntil: input.validUntil || null,
    });
    return quotationFromDetail(data);
  });
}

export function cancelarCotizacion(id: string): Promise<Cotizacion> {
  return call(async () => {
    const { data } = await api.post<ApiQuotationDetail>(`/api/quotations/${id}/cancel`);
    return quotationFromDetail(data);
  });
}

export function bloquearVehiculoParaVenta(
  vehicleId: string,
): Promise<VehiculoVenta & { lock: VehicleLock | null }> {
  return call(async () => {
    const { data } = await api.post<ApiVehicleDetail>(`/api/vehicles/${vehicleId}/lock`);
    return {
      ...vehicleFromApi(data),
      lock: lockFromApi(data),
    };
  });
}

export function liberarVehiculoDeVenta(vehicleId: string): Promise<void> {
  return call(async () => {
    await api.post(`/api/vehicles/${vehicleId}/unlock`);
  });
}

export function cerrarVenta(input: CloseVentaInput): Promise<Venta> {
  return call(
    async () => {
      const { data } = await api.post<ApiSaleDetail>("/api/sales", {
        clientId: input.clientId,
        vehicleId: input.vehicleId,
        quotationId: input.quoteId || null,
        paymentMethod: input.paymentMethod,
        downPayment: input.paymentMethod === "FINANCING" ? (input.downPayment ?? 0) : null,
      });
      return saleFromDetail(data);
    },
    { quotationId: "quoteId" },
  );
}

export function cancelarVenta(id: string, input: CancelVentaInput): Promise<Venta> {
  return call(async () => {
    const { data } = await api.post<ApiSaleDetail>(`/api/sales/${id}/cancel`, {
      reason: input.reason.trim(),
    });
    return saleFromDetail(data);
  });
}

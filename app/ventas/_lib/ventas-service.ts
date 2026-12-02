import { cotizaciones, clientes, vehiculos, ventas, CURRENT_ADVISOR_ID, CURRENT_ADVISOR_NAME } from "./mock-data";
import { calcularMensualidad, validateCotizacion } from "./validation";
import { getProfile, hasPermission } from "./session";
import {
  ServiceError,
  type CancelVentaInput,
  type CloseVentaInput,
  type CreateCotizacionInput,
  type Cotizacion,
  type Cliente,
  type ListCotizacionesParams,
  type ListVentasParams,
  type Paged,
  type VehiculoVenta,
  type Venta,
} from "./types";

export { ServiceError } from "./types";

const wait = (ms = 250) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const requireRead = () => {
  if (!hasPermission("SALES:READ")) {
    throw new ServiceError("forbidden", "No tiene permiso para consultar Ventas.");
  }
};
const cloneVehicle = (vehicle: VehiculoVenta): VehiculoVenta => ({
  id: vehicle.id,
  vin: vehicle.vin,
  brand: vehicle.brand,
  model: vehicle.model,
  year: vehicle.year,
  color: vehicle.color,
  salePrice: vehicle.salePrice,
  branchName: vehicle.branchName,
});
const cloneQuotation = (quote: Cotizacion): Cotizacion => ({
  ...quote,
  client: { ...quote.client },
  vehicle: cloneVehicle(quote.vehicle),
});
const cloneSale = (sale: Venta): Venta => ({
  ...sale,
  client: { ...sale.client },
  vehicle: {
    ...cloneVehicle(sale.vehicle),
    lock: sale.vehicle.lock ? { ...sale.vehicle.lock } : null,
  },
});

export async function listarVentas(params: ListVentasParams = {}): Promise<Paged<Venta>> {
  await wait();
  requireRead();
  const search = (params.search || "").trim().toLowerCase();
  const items = ventas.filter(
    (sale) =>
      (!search || [sale.folio, sale.client.name, sale.vehicle.vin].some((value) => value.toLowerCase().includes(search))) &&
      (!params.status || params.status === "ALL" || sale.status === params.status) &&
      (!params.paymentMethod || params.paymentMethod === "ALL" || sale.paymentMethod === params.paymentMethod) &&
      (!params.advisor || sale.advisorName.toLowerCase().includes(params.advisor.toLowerCase())) &&
      (!params.dateFrom || sale.date.slice(0, 10) >= params.dateFrom) &&
      (!params.dateTo || sale.date.slice(0, 10) <= params.dateTo),
  );
  const page = params.page || 1;
  const pageSize = params.pageSize || 8;
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize).map(cloneSale),
    total: items.length,
    page,
    pageSize,
  };
}

export async function obtenerVenta(id: string): Promise<Venta> {
  await wait();
  requireRead();
  const sale = ventas.find((item) => item.id === id);
  if (!sale) throw new ServiceError("not_found", "Venta no encontrada.");
  return cloneSale(sale);
}

export async function listarCotizaciones(params: ListCotizacionesParams = {}): Promise<Paged<Cotizacion>> {
  await wait();
  requireRead();
  const search = (params.search || "").trim().toLowerCase();
  const items = cotizaciones.filter(
    (q) =>
      (!search || [q.folio, q.client.name, q.vehicle.vin].some((value) => value.toLowerCase().includes(search))) &&
      (!params.status || params.status === "ALL" || q.status === params.status),
  );
  const page = params.page || 1;
  const pageSize = params.pageSize || 8;
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize).map(cloneQuotation),
    total: items.length,
    page,
    pageSize,
  };
}

export async function obtenerCotizacion(id: string): Promise<Cotizacion> {
  await wait();
  requireRead();
  const quote = cotizaciones.find((item) => item.id === id);
  if (!quote) throw new ServiceError("not_found", "Cotización no encontrada.");
  return cloneQuotation(quote);
}

export async function buscarClientes(search = ""): Promise<Cliente[]> {
  await wait(180);
  requireRead();
  const q = search.trim().toLowerCase();
  return clientes
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.rfc.toLowerCase().includes(q))
    .map((c) => ({ ...c }));
}

export async function buscarVehiculosDisponibles(search = ""): Promise<VehiculoVenta[]> {
  await wait(180);
  requireRead();
  const q = search.trim().toLowerCase();
  return vehiculos
    .filter((v) => v.available !== false && (!q || [v.vin, v.brand, v.model].some((value) => value.toLowerCase().includes(q))))
    .map(cloneVehicle);
}

export async function simularCotizacion(vehicleId: string, downPayment: number, termMonths: number) {
  await wait(100);
  const vehicle = vehiculos.find((v) => v.id === vehicleId);
  if (!vehicle) throw new ServiceError("not_found", "Vehículo no encontrado.");
  const financedAmount = Math.max(0, vehicle.salePrice - downPayment);
  return {
    total: vehicle.salePrice,
    downPayment,
    financedAmount,
    monthlyPayment: calcularMensualidad(vehicle.salePrice, downPayment, termMonths),
  };
}

export async function crearCotizacion(input: CreateCotizacionInput): Promise<Cotizacion> {
  await wait();
  if (!hasPermission("SALES:CREATE")) {
    throw new ServiceError("forbidden", "No tiene permiso para crear cotizaciones.");
  }
  const client = clientes.find((c) => c.id === input.clientId);
  const vehicle = vehiculos.find((v) => v.id === input.vehicleId && v.available !== false);
  const fields = validateCotizacion(input, vehicle?.salePrice ?? 0);
  if (Object.keys(fields).length) {
    throw new ServiceError("validation", "Revise los campos de la cotización.", fields);
  }
  if (!client) throw new ServiceError("not_found", "Cliente no encontrado.");
  if (!vehicle) throw new ServiceError("not_found", "Vehículo no encontrado.");

  const profile = getProfile();
  const quote: Cotizacion = {
    id: `q-${Date.now()}`,
    folio: `COT-2026-${String(cotizaciones.length + 1).padStart(4, "0")}`,
    date: new Date().toISOString(),
    validUntil: input.validUntil,
    client: { ...client },
    vehicle: cloneVehicle(vehicle),
    advisorId: profile.userId || CURRENT_ADVISOR_ID,
    advisorName: profile.userName || CURRENT_ADVISOR_NAME,
    downPayment: input.downPayment,
    termMonths: input.termMonths,
    total: vehicle.salePrice,
    financedAmount: vehicle.salePrice - input.downPayment,
    monthlyPayment: calcularMensualidad(vehicle.salePrice, input.downPayment, input.termMonths),
    status: "ACTIVE",
  };
  cotizaciones.unshift(quote);
  return cloneQuotation(quote);
}

export async function cancelarCotizacion(id: string): Promise<Cotizacion> {
  await wait();
  if (!hasPermission("SALES:UPDATE")) {
    throw new ServiceError("forbidden", "No tiene permiso para cancelar cotizaciones.");
  }
  const quote = cotizaciones.find((q) => q.id === id);
  if (!quote) throw new ServiceError("not_found", "Cotización no encontrada.");
  if (quote.status !== "ACTIVE") {
    throw new ServiceError("conflict", "Solo se pueden cancelar cotizaciones activas.");
  }
  quote.status = "CANCELLED";
  return cloneQuotation(quote);
}

export async function bloquearVehiculoParaVenta(
  vehicleId: string,
): Promise<VehiculoVenta & { lock: { userId: string; userName: string; expiresAt: string } }> {
  await wait(220);
  if (!hasPermission("SALES:CREATE")) {
    throw new ServiceError("forbidden", "No tiene permiso para cerrar ventas.");
  }
  const vehicle = vehiculos.find((v) => v.id === vehicleId);
  if (!vehicle || vehicle.available === false) {
    throw new ServiceError("not_found", "Vehículo no disponible.");
  }
  const profile = getProfile();
  const activeUserId = profile.userId || CURRENT_ADVISOR_ID;
  const activeUserName = profile.userName || CURRENT_ADVISOR_NAME;

  if (vehicle.lock && Date.parse(vehicle.lock.expiresAt) > Date.now()) {
    if (vehicle.lock.userId !== activeUserId) {
      throw new ServiceError(
        "conflict",
        `El vehículo está apartado por ${vehicle.lock.userName} hasta ${new Date(vehicle.lock.expiresAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}.`,
      );
    }
    // Conserva el apartado vigente del mismo asesor (permite probar apartados por vencer).
    return { ...cloneVehicle(vehicle), lock: { ...vehicle.lock } };
  }

  const lock = {
    userId: activeUserId,
    userName: activeUserName,
    expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
  };
  vehicle.lock = lock;
  return { ...cloneVehicle(vehicle), lock: { ...lock } };
}

export async function liberarVehiculoDeVenta(vehicleId: string): Promise<void> {
  await wait(150);
  const profile = getProfile();
  const vehicle = vehiculos.find((v) => v.id === vehicleId);
  if (vehicle?.lock && (vehicle.lock.userId === profile.userId || profile.id === "admin")) {
    vehicle.lock = null;
  }
}

export async function cerrarVenta(input: CloseVentaInput): Promise<Venta> {
  await wait(350);
  if (!hasPermission("SALES:CREATE")) {
    throw new ServiceError("forbidden", "No tiene permiso para cerrar ventas.");
  }
  const client = clientes.find((c) => c.id === input.clientId);
  const vehicle = vehiculos.find((v) => v.id === input.vehicleId);
  if (!client) throw new ServiceError("not_found", "Cliente no encontrado.");
  if (!vehicle || vehicle.available === false) {
    throw new ServiceError("conflict", "El vehículo ya no está disponible para venta.");
  }

  const quote = input.quoteId ? cotizaciones.find((q) => q.id === input.quoteId) : undefined;
  if (input.quoteId) {
    if (!quote || quote.status !== "ACTIVE") {
      throw new ServiceError("conflict", "La cotización vencida, cancelada o aceptada no puede convertirse en venta.");
    }
    if (Date.parse(quote.validUntil) <= Date.now()) {
      throw new ServiceError("conflict", "La cotización está vencida.");
    }
  }

  const fields: Record<string, string> = {};
  if (!Number.isFinite(input.downPayment) || input.downPayment < 0) {
    fields.downPayment = "El enganche no puede ser negativo.";
  } else if (input.downPayment > vehicle.salePrice) {
    fields.downPayment = "El enganche no puede ser mayor al total.";
  }
  if (Object.keys(fields).length) {
    throw new ServiceError("validation", "Revise los datos de la venta.", fields);
  }

  const profile = getProfile();
  const lockOwner = profile.userId || CURRENT_ADVISOR_ID;
  if (!vehicle.lock || vehicle.lock.userId !== lockOwner) {
    throw new ServiceError("conflict", "El vehículo no está apartado por el asesor que intenta cerrar la venta.");
  }
  if (Date.parse(vehicle.lock.expiresAt) <= Date.now()) {
    throw new ServiceError("conflict", "El apartado venció. Vuelva a apartar el vehículo.");
  }

  if (quote) quote.status = "ACCEPTED";
  vehicle.lock = null;
  vehicle.available = false;

  const total = vehicle.salePrice;
  const termMonths = quote && quote.termMonths > 0 ? quote.termMonths : 36;
  const sale: Venta = {
    id: `sale-${Date.now()}`,
    folio: `VTA-2026-${String(ventas.length + 1).padStart(4, "0")}`,
    date: new Date().toISOString(),
    client: { ...client },
    vehicle: { ...cloneVehicle(vehicle), lock: null },
    advisorId: lockOwner,
    advisorName: profile.userName || CURRENT_ADVISOR_NAME,
    paymentMethod: input.paymentMethod,
    downPayment: input.downPayment,
    total,
    financedAmount: total - input.downPayment,
    monthlyPayment: input.paymentMethod === "FINANCING" ? calcularMensualidad(total, input.downPayment, termMonths) : null,
    status: input.paymentMethod === "FINANCING" ? "PENDING_PAYMENT" : "COMPLETED",
  };
  ventas.unshift(sale);
  return cloneSale(sale);
}

export async function cancelarVenta(id: string, input: CancelVentaInput): Promise<Venta> {
  await wait(300);
  const sale = ventas.find((v) => v.id === id);
  if (!sale) throw new ServiceError("not_found", "Venta no encontrada.");
  if (!hasPermission("SALES:DELETE")) {
    throw new ServiceError("forbidden", "No tiene permiso para cancelar ventas.");
  }
  const profile = getProfile();
  if (profile.id !== "admin" && sale.advisorId !== profile.userId) {
    throw new ServiceError("forbidden", "Solo el administrador o el asesor que cerró la venta puede cancelarla.");
  }
  if (sale.status === "CANCELLED") {
    throw new ServiceError("conflict", "La venta ya está cancelada.");
  }
  if (!input.reason?.trim()) {
    throw new ServiceError("validation", "Debe indicar el motivo de cancelación.", {
      reason: "El motivo es obligatorio.",
    });
  }
  sale.status = "CANCELLED";
  sale.reason = input.reason.trim();
  const vehicle = vehiculos.find((v) => v.id === sale.vehicle.id);
  if (vehicle) {
    vehicle.lock = null;
    vehicle.available = true;
  }
  return cloneSale(sale);
}

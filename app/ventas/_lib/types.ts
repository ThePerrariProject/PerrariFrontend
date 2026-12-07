export type CotizacionEstado = "ACTIVE" | "ACCEPTED" | "EXPIRED" | "CANCELLED";
export type VentaEstado = "COMPLETED" | "PENDING_PAYMENT" | "CANCELLED";
export type MetodoPago = "CASH" | "TRANSFER" | "FINANCING" | "CARD";
export type SalesPermission = "SALES:READ" | "SALES:CREATE" | "SALES:UPDATE" | "SALES:DELETE";

export interface Cliente {
  id: string;
  name: string;
  rfc: string;
  phone: string;
  email: string;
  address: string;
}

export interface VehiculoVenta {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  salePrice: number;
  branchName: string;
}

export interface VehicleLock {
  userId: string;
  userName: string;
  expiresAt: string;
}

export interface Venta {
  id: string;
  folio: string;
  date: string;
  client: Cliente;
  vehicle: VehiculoVenta & { lock: VehicleLock | null };
  advisorId: string;
  advisorName: string;
  quotationId?: string | null;
  quotationNumber?: string | null;
  paymentMethod: MetodoPago;
  downPayment: number;
  total: number;
  financedAmount: number;
  monthlyPayment: number | null;
  status: VentaEstado;
  reason?: string | null;
}

export interface Cotizacion {
  id: string;
  folio: string;
  date: string;
  validUntil: string;
  client: Cliente;
  vehicle: VehiculoVenta;
  advisorId: string;
  advisorName: string;
  downPayment: number;
  termMonths: number;
  total: number;
  financedAmount: number;
  monthlyPayment: number | null;
  annualInterestRate?: number;
  status: CotizacionEstado;
}

export interface SimulacionCotizacion {
  vehicleId: string;
  total: number;
  downPayment: number;
  financedAmount: number;
  termMonths: number;
  monthlyPayment: number | null;
  annualInterestRate: number;
}

export interface ComprobanteVenta {
  saleNumber: string;
  saleDate: string;
  status: VentaEstado;
  client: {
    name: string;
    rfc: string;
    phone: string;
    email: string;
  };
  vehicle: {
    vin: string;
    brand: string;
    model: string;
    year: number;
    color: string;
  };
  quotationNumber: string | null;
  paymentMethod: MetodoPago;
  totalAmount: number;
  downPayment: number;
  balanceDue: number;
  advisorName: string;
  issuedAt: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListVentasParams {
  search?: string;
  clientId?: string;
  vehicleId?: string;
  userId?: string;
  status?: VentaEstado | "ALL";
  paymentMethod?: MetodoPago | "ALL";
  advisor?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface ListCotizacionesParams {
  search?: string;
  clientId?: string;
  vehicleId?: string;
  userId?: string;
  status?: CotizacionEstado | "ALL";
  page?: number;
  pageSize?: number;
}

export interface CreateCotizacionInput {
  clientId: string;
  vehicleId: string;
  downPayment?: number;
  termMonths: number;
  validUntil?: string;
}

export interface CloseVentaInput {
  quoteId?: string | null;
  clientId: string;
  vehicleId: string;
  paymentMethod: MetodoPago;
  downPayment?: number;
}

export interface CancelVentaInput {
  reason: string;
}

export type ErrorKind = "validation" | "conflict" | "not_found" | "forbidden" | "server";

export class ServiceError extends Error {
  kind: ErrorKind;
  title: string;
  fieldErrors?: Record<string, string>;
  constructor(kind: ErrorKind, title: string, fieldErrors?: Record<string, string>) {
    super(title);
    this.name = "ServiceError";
    this.kind = kind;
    this.title = title;
    this.fieldErrors = fieldErrors;
  }
}

export const GENERIC_ERROR = "No fue posible completar la operación. Verifique la información e inténtelo nuevamente.";

export function errorTitle(err: unknown): string {
  return err instanceof ServiceError && err.title ? err.title : GENERIC_ERROR;
}

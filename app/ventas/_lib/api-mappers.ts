import type {
  Cliente,
  ComprobanteVenta,
  Cotizacion,
  CotizacionEstado,
  MetodoPago,
  SimulacionCotizacion,
  VehiculoVenta,
  VehicleLock,
  Venta,
  VentaEstado,
} from "./types";

export interface ApiPaged<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiClientListItem {
  id: string;
  name: string;
  rfc: string;
  phone: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export interface ApiVehicleListItem {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  salePrice: number;
  status: string;
  branchId: string;
  branchName: string;
  isLocked: boolean;
  createdAt: string;
}

export interface ApiVehicleDetail extends ApiVehicleListItem {
  lockedAt: string | null;
  lockedUntil: string | null;
  lockedByUserId: string | null;
  lockedByName: string | null;
}

export interface ApiQuotationSimulation {
  vehicleId: string;
  totalAmount: number;
  downPayment: number;
  amountToFinance: number;
  termMonths: number;
  monthlyPayment: number | null;
  annualInterestRate: number;
}

export interface ApiQuotationListItem {
  id: string;
  quotationNumber: string;
  clientId: string;
  clientName: string;
  vehicleId: string;
  vehicleVin: string;
  vehicleBrand: string;
  vehicleModel: string;
  totalAmount: number;
  downPayment: number;
  termMonths: number;
  validUntil: string;
  status: CotizacionEstado;
  createdAt: string;
}

export interface ApiQuotationDetail {
  id: string;
  quotationNumber: string;
  clientId: string;
  clientName: string;
  clientRfc: string;
  vehicleId: string;
  vehicleVin: string;
  vehicleBrand: string;
  vehicleModel: string;
  vehicleYear: number;
  vehicleColor: string | null;
  userId: string;
  advisorName: string | null;
  totalAmount: number;
  downPayment: number;
  amountToFinance: number;
  termMonths: number;
  monthlyPayment: number | null;
  annualInterestRate: number;
  validUntil: string;
  status: CotizacionEstado;
  createdAt: string;
}

export interface ApiSaleListItem {
  id: string;
  saleNumber: string;
  saleDate: string;
  clientId: string;
  clientName: string;
  vehicleId: string;
  vehicleVin: string;
  vehicleBrand: string;
  vehicleModel: string;
  advisorId: string;
  advisorName: string | null;
  paymentMethod: MetodoPago;
  totalAmount: number;
  downPayment: number;
  status: VentaEstado;
}

export interface ApiSaleDetail {
  id: string;
  saleNumber: string;
  saleDate: string;
  clientId: string;
  clientName: string;
  clientRfc: string;
  vehicleId: string;
  vehicleVin: string;
  vehicleBrand: string;
  vehicleModel: string;
  vehicleYear: number;
  vehicleColor: string | null;
  advisorId: string;
  advisorName: string | null;
  quotationId: string | null;
  quotationNumber: string | null;
  paymentMethod: MetodoPago;
  totalAmount: number;
  downPayment: number;
  balanceDue: number;
  status: VentaEstado;
  cancellationReason: string | null;
  createdAt: string;
}

export interface ApiSaleReceipt {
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
    color: string | null;
  };
  quotationNumber: string | null;
  paymentMethod: MetodoPago;
  totalAmount: number;
  downPayment: number;
  balanceDue: number;
  advisorName: string | null;
  issuedAt: string;
}

export const utc = (value: string): string =>
  /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;

export function clientFromApi(d: ApiClientListItem): Cliente {
  return {
    id: d.id,
    name: d.name,
    rfc: d.rfc,
    phone: d.phone,
    email: d.email,
    address: "",
  };
}

export function vehicleFromApi(d: ApiVehicleListItem): VehiculoVenta {
  return {
    id: d.id,
    vin: d.vin,
    brand: d.brand,
    model: d.model,
    year: d.year,
    color: d.color ?? "",
    salePrice: d.salePrice,
    branchName: d.branchName,
  };
}

export function lockFromApi(d: ApiVehicleDetail): VehicleLock | null {
  if (!d.isLocked || !d.lockedUntil || !d.lockedByUserId) return null;
  return {
    userId: d.lockedByUserId,
    userName: d.lockedByName ?? "Otro asesor",
    expiresAt: utc(d.lockedUntil),
  };
}

export function simulationFromApi(d: ApiQuotationSimulation): SimulacionCotizacion {
  return {
    vehicleId: d.vehicleId,
    total: d.totalAmount,
    downPayment: d.downPayment,
    financedAmount: d.amountToFinance,
    termMonths: d.termMonths,
    monthlyPayment: d.monthlyPayment,
    annualInterestRate: d.annualInterestRate,
  };
}

export function quotationFromList(d: ApiQuotationListItem): Cotizacion {
  return {
    id: d.id,
    folio: d.quotationNumber,
    date: utc(d.createdAt),
    validUntil: d.validUntil,
    client: {
      id: d.clientId,
      name: d.clientName,
      rfc: "",
      phone: "",
      email: "",
      address: "",
    },
    vehicle: {
      id: d.vehicleId,
      vin: d.vehicleVin,
      brand: d.vehicleBrand,
      model: d.vehicleModel,
      year: 0,
      color: "",
      salePrice: d.totalAmount,
      branchName: "",
    },
    advisorId: "",
    advisorName: "",
    downPayment: d.downPayment,
    termMonths: d.termMonths,
    total: d.totalAmount,
    financedAmount: Math.max(0, d.totalAmount - d.downPayment),
    monthlyPayment: null,
    status: d.status,
  };
}

export function quotationFromDetail(d: ApiQuotationDetail): Cotizacion {
  return {
    id: d.id,
    folio: d.quotationNumber,
    date: utc(d.createdAt),
    validUntil: d.validUntil,
    client: {
      id: d.clientId,
      name: d.clientName,
      rfc: d.clientRfc,
      phone: "",
      email: "",
      address: "",
    },
    vehicle: {
      id: d.vehicleId,
      vin: d.vehicleVin,
      brand: d.vehicleBrand,
      model: d.vehicleModel,
      year: d.vehicleYear,
      color: d.vehicleColor ?? "",
      salePrice: d.totalAmount,
      branchName: "",
    },
    advisorId: d.userId,
    advisorName: d.advisorName ?? "—",
    downPayment: d.downPayment,
    termMonths: d.termMonths,
    total: d.totalAmount,
    financedAmount: d.amountToFinance,
    monthlyPayment: d.monthlyPayment,
    annualInterestRate: d.annualInterestRate,
    status: d.status,
  };
}

export function saleFromList(d: ApiSaleListItem): Venta {
  return {
    id: d.id,
    folio: d.saleNumber,
    date: utc(d.saleDate),
    client: {
      id: d.clientId,
      name: d.clientName,
      rfc: "",
      phone: "",
      email: "",
      address: "",
    },
    vehicle: {
      id: d.vehicleId,
      vin: d.vehicleVin,
      brand: d.vehicleBrand,
      model: d.vehicleModel,
      year: 0,
      color: "",
      salePrice: d.totalAmount,
      branchName: "",
      lock: null,
    },
    advisorId: d.advisorId,
    advisorName: d.advisorName ?? "—",
    paymentMethod: d.paymentMethod,
    downPayment: d.downPayment,
    total: d.totalAmount,
    financedAmount: Math.max(0, d.totalAmount - d.downPayment),
    monthlyPayment: null,
    status: d.status,
  };
}

export function saleFromDetail(d: ApiSaleDetail): Venta {
  return {
    id: d.id,
    folio: d.saleNumber,
    date: utc(d.saleDate),
    client: {
      id: d.clientId,
      name: d.clientName,
      rfc: d.clientRfc,
      phone: "",
      email: "",
      address: "",
    },
    vehicle: {
      id: d.vehicleId,
      vin: d.vehicleVin,
      brand: d.vehicleBrand,
      model: d.vehicleModel,
      year: d.vehicleYear,
      color: d.vehicleColor ?? "",
      salePrice: d.totalAmount,
      branchName: "",
      lock: null,
    },
    advisorId: d.advisorId,
    advisorName: d.advisorName ?? "—",
    quotationId: d.quotationId,
    quotationNumber: d.quotationNumber,
    paymentMethod: d.paymentMethod,
    downPayment: d.downPayment,
    total: d.totalAmount,
    financedAmount: d.balanceDue,
    monthlyPayment: null,
    status: d.status,
    reason: d.cancellationReason,
  };
}

export function receiptFromApi(d: ApiSaleReceipt): ComprobanteVenta {
  return {
    saleNumber: d.saleNumber,
    saleDate: utc(d.saleDate),
    status: d.status,
    client: {
      name: d.client.name,
      rfc: d.client.rfc,
      phone: d.client.phone,
      email: d.client.email,
    },
    vehicle: {
      vin: d.vehicle.vin,
      brand: d.vehicle.brand,
      model: d.vehicle.model,
      year: d.vehicle.year,
      color: d.vehicle.color ?? "",
    },
    quotationNumber: d.quotationNumber,
    paymentMethod: d.paymentMethod,
    totalAmount: d.totalAmount,
    downPayment: d.downPayment,
    balanceDue: d.balanceDue,
    advisorName: d.advisorName ?? "—",
    issuedAt: utc(d.issuedAt),
  };
}

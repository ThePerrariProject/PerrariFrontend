import type { CotizacionEstado, MetodoPago, VentaEstado } from "./types";
export const ESTADOS_VENTA: Record<VentaEstado,string>={COMPLETED:"Completada",PENDING_PAYMENT:"Pendiente de pago",CANCELLED:"Cancelada"};
export const ESTADOS_COTIZACION: Record<CotizacionEstado,string>={ACTIVE:"Activa",ACCEPTED:"Aceptada",EXPIRED:"Vencida",CANCELLED:"Cancelada"};
export const METODOS_PAGO: Record<MetodoPago,string>={CASH:"Efectivo",TRANSFER:"Transferencia",FINANCING:"Financiamiento",CARD:"Tarjeta"};

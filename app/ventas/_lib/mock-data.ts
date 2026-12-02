import type { Cliente, Cotizacion, VehiculoVenta, Venta } from "./types";

export const CURRENT_ADVISOR_ID = "u-seller";
export const CURRENT_ADVISOR_NAME = "María Gómez";

export const clientes: Cliente[] = [
  { id: "c-1", name: "Roberto Hernández", rfc: "HEGR850214AB1", phone: "5551234501", email: "roberto@example.mx", address: "CDMX" },
  { id: "c-2", name: "Ana Martínez", rfc: "MARA900318CD2", phone: "5551234502", email: "ana@example.mx", address: "CDMX" },
  { id: "c-3", name: "Carlos López", rfc: "LOCC920514EF3", phone: "5551234503", email: "carlos@example.mx", address: "Toluca" },
  { id: "c-4", name: "Laura Sánchez", rfc: "SALL880722GH4", phone: "5551234504", email: "laura@example.mx", address: "Cuautitlán" },
  { id: "c-5", name: "Miguel Torres", rfc: "TORM760930IJ5", phone: "5551234505", email: "miguel@example.mx", address: "Querétaro" },
  { id: "c-6", name: "Sofía Ramírez", rfc: "RASS951105KL6", phone: "5551234506", email: "sofia@example.mx", address: "Puebla" },
  { id: "c-7", name: "Daniel Pérez", rfc: "PEDD870225MN7", phone: "5551234507", email: "daniel@example.mx", address: "CDMX" },
  { id: "c-8", name: "Fernanda Cruz", rfc: "CUFF991230OP8", phone: "5551234508", email: "fernanda@example.mx", address: "León" },
];

export const vehiculos: Array<
  VehiculoVenta & {
    lock: null | { userId: string; userName: string; expiresAt: string };
    available?: boolean;
  }
> = [
  { id: "v-1", vin: "MEX1A001202600001", brand: "Nissan", model: "Versa Advance", year: 2026, color: "Rojo", salePrice: 386900, branchName: "Polanco", lock: null, available: true },
  { id: "v-2", vin: "MEX1A001202600002", brand: "Toyota", model: "Corolla LE", year: 2025, color: "Blanco", salePrice: 472500, branchName: "Polanco", lock: null, available: true },
  { id: "v-3", vin: "MEX1A001202600003", brand: "Mazda", model: "CX-30 Select", year: 2026, color: "Gris", salePrice: 598000, branchName: "Satélite", lock: null, available: true },
  { id: "v-4", vin: "MEX1A001202600004", brand: "Honda", model: "HR-V Touring", year: 2025, color: "Azul", salePrice: 629900, branchName: "Satélite", lock: null, available: true },
  { id: "v-5", vin: "MEX1A001202600005", brand: "Volkswagen", model: "Jetta Comfortline", year: 2026, color: "Negro", salePrice: 510800, branchName: "Roma", lock: null, available: true },
  { id: "v-6", vin: "MEX1A001202600006", brand: "Chevrolet", model: "Trax LT", year: 2025, color: "Plateado", salePrice: 455700, branchName: "Roma", lock: null, available: true },
  {
    id: "v-7",
    vin: "MEX1A001202600007",
    brand: "Kia",
    model: "Seltos EX",
    year: 2026,
    color: "Verde",
    salePrice: 539000,
    branchName: "Cuajimalpa",
    lock: { userId: "u-other", userName: "Carlos Vega", expiresAt: new Date(Date.now() + 18 * 60_000).toISOString() },
    available: true,
  },
  {
    id: "v-8",
    vin: "MEX1A001202600008",
    brand: "Hyundai",
    model: "Creta GLS",
    year: 2026,
    color: "Blanco",
    salePrice: 489900,
    branchName: "Cuajimalpa",
    lock: { userId: CURRENT_ADVISOR_ID, userName: CURRENT_ADVISOR_NAME, expiresAt: new Date(Date.now() + 2 * 60_000).toISOString() },
    available: true,
  },
];

const date = (d: number) => new Date(2026, 10, d, 11, 30).toISOString();
const vehiclesForSale = (i: number) => ({ ...vehiculos[i % 6], lock: null });

export const ventas: Venta[] = Array.from({ length: 10 }, (_, i) => {
  const total = vehiclesForSale(i).salePrice;
  const financing = i % 4 === 2;
  const down = financing ? Math.round(total * 0.2) : Math.round(total * 0.15);
  return {
    id: `sale-${i + 1}`,
    folio: `VTA-2026-${String(i + 1).padStart(4, "0")}`,
    date: date(28 - i),
    client: clientes[i % clientes.length],
    vehicle: vehiclesForSale(i),
    advisorId: i % 3 === 0 ? "u-admin" : "u-seller",
    advisorName: i % 3 === 0 ? "Administrador General" : "María Gómez",
    paymentMethod: (["CASH", "TRANSFER", "FINANCING", "CARD"] as const)[i % 4],
    downPayment: down,
    total,
    financedAmount: total - down,
    monthlyPayment: financing ? Math.round(((total - down) * 1.14) / 36) : null,
    status: i === 5 ? "PENDING_PAYMENT" : i === 9 ? "CANCELLED" : "COMPLETED",
    reason: i === 9 ? "Cliente desistió de la operación" : undefined,
  };
});

export const cotizaciones: Cotizacion[] = [
  { id: "q-1", folio: "COT-2026-0001", date: date(25), validUntil: new Date(2026, 11, 18).toISOString(), client: clientes[0], vehicle: vehiculos[0], advisorId: "u-seller", advisorName: "María Gómez", downPayment: 80000, termMonths: 36, total: 386900, financedAmount: 306900, monthlyPayment: 10796, status: "ACTIVE" },
  { id: "q-2", folio: "COT-2026-0002", date: date(24), validUntil: new Date(2026, 11, 20).toISOString(), client: clientes[1], vehicle: vehiculos[1], advisorId: "u-seller", advisorName: "María Gómez", downPayment: 472500, termMonths: 0, total: 472500, financedAmount: 0, monthlyPayment: null, status: "ACCEPTED" },
  { id: "q-3", folio: "COT-2026-0003", date: date(22), validUntil: new Date(2026, 10, 15).toISOString(), client: clientes[2], vehicle: vehiculos[2], advisorId: "u-seller", advisorName: "María Gómez", downPayment: 100000, termMonths: 48, total: 598000, financedAmount: 498000, monthlyPayment: 13700, status: "EXPIRED" },
  { id: "q-4", folio: "COT-2026-0004", date: date(21), validUntil: new Date(2026, 11, 30).toISOString(), client: clientes[3], vehicle: vehiculos[3], advisorId: "u-admin", advisorName: "Administrador General", downPayment: 120000, termMonths: 24, total: 629900, financedAmount: 509900, monthlyPayment: 23902, status: "CANCELLED" },
  { id: "q-5", folio: "COT-2026-0005", date: date(20), validUntil: new Date(2026, 11, 22).toISOString(), client: clientes[4], vehicle: vehiculos[4], advisorId: "u-seller", advisorName: "María Gómez", downPayment: 70000, termMonths: 60, total: 510800, financedAmount: 440800, monthlyPayment: 8950, status: "ACTIVE" },
  { id: "q-6", folio: "COT-2026-0006", date: date(18), validUntil: new Date(2026, 11, 21).toISOString(), client: clientes[5], vehicle: vehiculos[5], advisorId: "u-seller", advisorName: "María Gómez", downPayment: 455700, termMonths: 0, total: 455700, financedAmount: 0, monthlyPayment: null, status: "ACTIVE" },
  { id: "q-7", folio: "COT-2026-0007", date: date(16), validUntil: new Date(2026, 11, 28).toISOString(), client: clientes[6], vehicle: vehiculos[6], advisorId: "u-admin", advisorName: "Administrador General", downPayment: 100000, termMonths: 12, total: 539000, financedAmount: 439000, monthlyPayment: 40570, status: "ACTIVE" },
  { id: "q-8", folio: "COT-2026-0008", date: date(14), validUntil: new Date(2026, 11, 25).toISOString(), client: clientes[7], vehicle: vehiculos[7], advisorId: "u-seller", advisorName: "María Gómez", downPayment: 90000, termMonths: 24, total: 489900, financedAmount: 399900, monthlyPayment: 18760, status: "ACTIVE" },
];

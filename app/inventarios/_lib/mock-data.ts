// Datos de prueba del módulo de Inventarios (ficticios). Se pueden borrar al conectar la API.
// Las fechas se calculan a partir de "ahora" para que los bloqueos de ejemplo siempre estén
// a punto de vencer, vigentes o vencidos al abrir la pantalla.

import { LOCK_MINUTES } from "./status-rules";
import type { Branch, Movement, VehicleLock, VehicleStatus } from "./types";

export interface VehicleRow {
  id: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  price: number;
  branchId: string;
  status: VehicleStatus;
  lock: VehicleLock | null;
  createdAt: string;
  updatedAt: string;
}

export interface MovementRow extends Movement {
  vehicleId: string;
}

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const iso = (ms: number) => new Date(ms).toISOString();

/** VIN ficticio con formato válido: 11 caracteres de prefijo + 6 dígitos (sin las letras I, O ni Q). */
const vin = (prefix: string, serial: number) => `${prefix}${String(serial).padStart(6, "0")}`;

const P = {
  toyota: "3TYAZ5CN4LM",
  honda: "3HGBH41JXMN",
  mazda: "3MZBPAEL9LM",
  nissan: "3N1AB7AP2KY",
  chevrolet: "3GNAL3EK5LS",
  ford: "3FA6P0HD7LR",
  vw: "3VWC57BU1LM",
  kia: "3KPF24AD8LE",
  hyundai: "KMHD84LF2LU",
  bmw: "WBA5R1C57LA",
} as const;

export const BRANCH_IDS = {
  centro: "suc-centro",
  norte: "suc-norte",
  poniente: "suc-poniente",
  oriente: "suc-oriente",
} as const;

// Personas que aparecen en bloqueos y movimientos.
const ADMIN = { id: "usr-admin", name: "Admin General" };
const INVENTORY = { id: "usr-inventario", name: "Marcos Ibarra" };
const SELLER = { id: "usr-asesor", name: "Lucía Rangel" };
const SELLER_2 = { id: "usr-asesor-2", name: "Diego Fuentes" };

export function seedBranches(now: number): Branch[] {
  return [
    { id: BRANCH_IDS.centro, name: "Sucursal Centro", city: "Ciudad de México", address: "Av. Reforma 120, Col. Centro", isActive: true, createdAt: iso(now - 900 * DAY) },
    { id: BRANCH_IDS.norte, name: "Sucursal Norte", city: "Monterrey", address: "Blvd. Constitución 845, Col. Industrial", isActive: true, createdAt: iso(now - 700 * DAY) },
    { id: BRANCH_IDS.poniente, name: "Sucursal Poniente", city: "Guadalajara", address: "Av. López Mateos 2300, Col. Chapalita", isActive: true, createdAt: iso(now - 500 * DAY) },
    { id: BRANCH_IDS.oriente, name: "Sucursal Oriente", city: "Puebla", address: "Calle 11 Sur 3702, Col. Humboldt", isActive: false, createdAt: iso(now - 400 * DAY) },
  ];
}

const lock = (user: { id: string; name: string }, lockedMinutesAgo: number, now: number): VehicleLock => ({
  userId: user.id,
  userName: user.name,
  lockedAt: iso(now - lockedMinutesAgo * MIN),
  expiresAt: iso(now - lockedMinutesAgo * MIN + LOCK_MINUTES * MIN),
});

type Row = [
  prefix: string,
  serial: number,
  brand: string,
  model: string,
  year: number,
  color: string,
  price: number,
  branch: string,
  status: VehicleStatus,
];

const ROWS: Row[] = [
  [P.toyota, 100234, "Toyota", "Corolla", 2023, "Blanco", 389900, BRANCH_IDS.centro, "AVAILABLE"], // 1
  [P.toyota, 100781, "Toyota", "Camry", 2022, "Gris plata", 539900, BRANCH_IDS.centro, "AVAILABLE"], // 2
  [P.honda, 200145, "Honda", "Civic", 2024, "Rojo", 489000, BRANCH_IDS.centro, "AVAILABLE"], // 3 bloqueo a punto de vencer
  [P.honda, 200672, "Honda", "CR-V", 2023, "Negro", 689000, BRANCH_IDS.norte, "AVAILABLE"], // 4
  [P.mazda, 300318, "Mazda", "Mazda3", 2024, "Azul", 459900, BRANCH_IDS.norte, "AVAILABLE"], // 5
  [P.mazda, 300955, "Mazda", "CX-5", 2022, "Gris", 579900, BRANCH_IDS.poniente, "MAINTENANCE"], // 6
  [P.nissan, 400427, "Nissan", "Versa", 2023, "Blanco", 289900, BRANCH_IDS.centro, "AVAILABLE"], // 7 bloqueo vigente (otra persona)
  [P.nissan, 400862, "Nissan", "Sentra", 2022, "Plata", 329900, BRANCH_IDS.poniente, "SOLD"], // 8
  [P.chevrolet, 500239, "Chevrolet", "Onix", 2023, "Rojo", 279900, BRANCH_IDS.norte, "AVAILABLE"], // 9
  [P.chevrolet, 500764, "Chevrolet", "Tracker", 2024, "Azul", 419900, BRANCH_IDS.poniente, "AVAILABLE"], // 10
  [P.ford, 600183, "Ford", "Mustang", 2022, "Amarillo", 1189000, BRANCH_IDS.centro, "AVAILABLE"], // 11
  [P.ford, 600519, "Ford", "Escape", 2021, "Blanco", 449900, BRANCH_IDS.norte, "AVAILABLE"], // 12 bloqueo vencido
  [P.vw, 700346, "Volkswagen", "Jetta", 2023, "Gris", 429900, BRANCH_IDS.poniente, "AVAILABLE"], // 13
  [P.vw, 700891, "Volkswagen", "Tiguan", 2022, "Negro", 639900, BRANCH_IDS.centro, "MAINTENANCE"], // 14
  [P.kia, 800274, "Kia", "Forte", 2024, "Rojo", 389900, BRANCH_IDS.norte, "AVAILABLE"], // 15 bloqueo vigente (asesor en sesión)
  [P.kia, 800613, "Kia", "Seltos", 2023, "Verde", 419900, BRANCH_IDS.poniente, "SOLD"], // 16
  [P.hyundai, 900152, "Hyundai", "Elantra", 2023, "Blanco", 399900, BRANCH_IDS.centro, "AVAILABLE"], // 17
  [P.hyundai, 900738, "Hyundai", "Tucson", 2024, "Azul", 599900, BRANCH_IDS.norte, "AVAILABLE"], // 18
  [P.bmw, 110467, "BMW", "Serie 3", 2022, "Negro", 879000, BRANCH_IDS.centro, "AVAILABLE"], // 19
  [P.bmw, 110925, "BMW", "X3", 2023, "Blanco", 1049000, BRANCH_IDS.poniente, "AVAILABLE"], // 20
  [P.toyota, 120386, "Toyota", "RAV4", 2024, "Gris", 679900, BRANCH_IDS.norte, "AVAILABLE"], // 21
  [P.toyota, 120847, "Toyota", "Hilux", 2022, "Blanco", 649900, BRANCH_IDS.poniente, "DECOMMISSIONED"], // 22
  [P.honda, 130291, "Honda", "HR-V", 2023, "Rojo", 459900, BRANCH_IDS.centro, "SOLD"], // 23
  [P.mazda, 130758, "Mazda", "CX-30", 2023, "Gris", 479900, BRANCH_IDS.centro, "AVAILABLE"], // 24
  [P.nissan, 140324, "Nissan", "Kicks", 2022, "Naranja", 359900, BRANCH_IDS.norte, "MAINTENANCE"], // 25
  [P.chevrolet, 140869, "Chevrolet", "Silverado", 2021, "Negro", 789900, BRANCH_IDS.poniente, "AVAILABLE"], // 26
  [P.ford, 150412, "Ford", "Ranger", 2023, "Azul", 719900, BRANCH_IDS.norte, "AVAILABLE"], // 27
  [P.vw, 150937, "Volkswagen", "Taos", 2024, "Plata", 469900, BRANCH_IDS.centro, "AVAILABLE"], // 28
  [P.kia, 160275, "Kia", "Sportage", 2022, "Blanco", 529900, BRANCH_IDS.poniente, "SOLD"], // 29
  [P.hyundai, 160684, "Hyundai", "Creta", 2023, "Gris", 389900, BRANCH_IDS.norte, "AVAILABLE"], // 30
  [P.toyota, 170158, "Toyota", "Yaris", 2021, "Rojo", 249900, BRANCH_IDS.oriente, "SOLD"], // 31
  [P.mazda, 170593, "Mazda", "Mazda2", 2021, "Blanco", 239900, BRANCH_IDS.oriente, "SOLD"], // 32
];

export const vehicleId = (n: number) => `veh-${String(n).padStart(3, "0")}`;

export function seedVehicles(now: number): VehicleRow[] {
  const locks: Record<number, VehicleLock> = {
    3: lock(SELLER, 28, now), // vence en 2 minutos
    7: lock(SELLER_2, 5, now), // vence en 25 minutos
    12: lock(SELLER_2, 36, now), // venció hace 6 minutos
    15: lock(SELLER, 12, now), // vence en 18 minutos
  };
  return ROWS.map(([prefix, serial, brand, model, year, color, price, branchId, status], i) => {
    const n = i + 1;
    return {
      id: vehicleId(n),
      vin: vin(prefix, serial),
      brand,
      model,
      year,
      color,
      price,
      branchId,
      status,
      lock: locks[n] ?? null,
      createdAt: iso(now - (120 - n * 3) * DAY),
      updatedAt: iso(now - (n % 9) * DAY),
    };
  });
}

export function seedMovements(now: number, branches: Branch[]): MovementRow[] {
  const name = (id: string) => branches.find((b) => b.id === id)?.name ?? id;
  const mv = (
    n: number,
    vehicleNumber: number,
    daysAgo: number,
    from: string,
    to: string,
    user: { name: string },
    reason: string,
  ): MovementRow => ({
    id: `mov-${String(n).padStart(3, "0")}`,
    vehicleId: vehicleId(vehicleNumber),
    date: iso(now - daysAgo * DAY),
    fromBranchId: from,
    fromBranchName: name(from),
    toBranchId: to,
    toBranchName: name(to),
    userName: user.name,
    reason,
  });
  const { centro, norte, poniente, oriente } = BRANCH_IDS;
  return [
    mv(1, 1, 14, norte, centro, INVENTORY, "Mayor demanda en la sucursal Centro."),
    mv(2, 4, 21, poniente, norte, INVENTORY, "Solicitud de un cliente de la zona norte."),
    mv(3, 11, 9, oriente, centro, ADMIN, "Cierre temporal de la sucursal Oriente."),
    mv(4, 19, 40, poniente, norte, INVENTORY, "Equilibrio de existencias."),
    mv(5, 19, 6, norte, centro, INVENTORY, "Exhibición en el salón principal."),
    mv(6, 31, 60, centro, oriente, ADMIN, "Reasignación por temporada."),
    mv(7, 32, 55, norte, oriente, INVENTORY, "Reasignación por temporada."),
    mv(8, 20, 3, centro, poniente, ADMIN, "Pedido de entrega en Guadalajara."),
    mv(9, 8, 30, norte, poniente, INVENTORY, "Traslado previo a la venta."),
  ];
}

// DATOS DE PRUEBA. Solo los usa personal-service.ts: ningún componente los importa.
// Al conectar la API, este archivo se puede borrar.
//
// Casos para probar:
//   - Correo duplicado ............ cualquier alta/edición con "duplicado@perrari.mx" (o el de otro usuario).
//   - Usuario ya en uso ........... nombre de usuario "reservado".
//   - Contraseña rechazada ........ cualquier contraseña que contenga "password" o "contraseña" (error del servidor).
//   - Último administrador ........ desactivar o quitarle el rol Administrador a "ultimo.admin".
//   - Intentar desactivarse ....... el usuario en sesión es "admin.general" (CURRENT_USER_ID).
//   - Cuenta bloqueada ............ "fernanda.cruz".
//   - Error al cargar el listado .. escribir "error" en la búsqueda.
//   - Acceso restringido .......... escribir "sinpermiso" en la búsqueda.
//   - Contraseña actual correcta .. MOCK_CURRENT_PASSWORD (para "Mi cuenta").

import type { Permission, PermissionAction, PermissionModule, Role, User } from "./types";

export const CURRENT_USER_ID = "u-001";
export const LAST_ADMIN_USERNAME = "ultimo.admin";
export const DUPLICATE_EMAIL = "duplicado@perrari.mx";
export const RESERVED_USERNAME = "reservado";
export const MOCK_CURRENT_PASSWORD = "Actual#12345678";

const inMinutes = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

type Seed = [
  id: string,
  username: string,
  roles: string[],
  isActive: boolean,
  twoFactorEnabled: boolean,
  createdAt: string,
  lockedUntil?: string,
];

const SEED: Seed[] = [
  ["u-001", "admin.general", ["ADMIN"], true, true, "2025-08-04T15:00:00Z"],
  ["u-002", "ultimo.admin", ["ADMIN"], true, true, "2025-08-04T15:10:00Z"],
  ["u-003", "maria.gomez", ["SELLER"], true, true, "2025-09-12T16:30:00Z"],
  ["u-004", "lucas.perez", ["INVENTORY_MANAGER"], true, false, "2025-09-15T14:05:00Z"],
  ["u-005", "sofia.ramirez", ["SELLER"], true, true, "2025-10-02T17:45:00Z"],
  ["u-006", "jorge.mendoza", ["SELLER", "INVENTORY_MANAGER"], true, false, "2025-10-20T13:20:00Z"],
  ["u-007", "ana.torres", ["INVENTORY_MANAGER"], false, false, "2025-11-03T18:00:00Z"],
  ["u-008", "carlos.vega", ["SELLER"], false, true, "2025-11-18T15:40:00Z"],
  ["u-009", "diana.lopez", ["SELLER"], true, true, "2025-12-01T16:10:00Z"],
  ["u-010", "eduardo.ruiz", ["INVENTORY_MANAGER"], true, false, "2025-12-09T19:25:00Z"],
  ["u-011", "fernanda.cruz", ["SELLER"], true, false, "2026-01-14T14:50:00Z", inMinutes(30)],
  ["u-012", "gabriel.soto", ["SELLER"], true, true, "2026-01-27T15:15:00Z"],
  ["u-013", "hilda.navarro", ["INVENTORY_MANAGER"], true, true, "2026-02-05T17:00:00Z"],
  ["u-014", "ivan.morales", ["SELLER"], false, false, "2026-02-19T16:35:00Z"],
  ["u-015", "julia.castillo", ["SELLER"], true, false, "2026-03-03T14:00:00Z"],
  ["u-016", "kevin.ortega", ["INVENTORY_MANAGER"], true, false, "2026-03-22T18:30:00Z"],
  ["u-017", "laura.dominguez", ["SELLER"], true, true, "2026-04-08T15:55:00Z"],
  ["u-018", "mario.herrera", ["INVENTORY_MANAGER"], false, true, "2026-05-11T13:45:00Z"],
  ["u-019", "natalia.silva", ["SELLER"], true, true, "2026-06-16T16:20:00Z"],
  ["u-020", "oscar.rivas", ["SELLER"], true, false, "2026-07-29T17:10:00Z"],
];

export function seedUsers(): User[] {
  return SEED.map(([id, username, roles, isActive, twoFactorEnabled, createdAt, lockedUntil]) => ({
    id,
    username,
    email: `${username}@perrari.mx`,
    roles,
    isActive,
    lockedUntil: lockedUntil ?? null,
    twoFactorEnabled,
    createdAt,
  }));
}

export function seedRoles(): Role[] {
  return [
    {
      id: "r-1",
      name: "ADMIN",
      description: "Acceso total al sistema, incluida la gestión de usuarios, roles y permisos.",
    },
    {
      id: "r-2",
      name: "SELLER",
      description: "Atiende clientes y registra ventas. Consulta el catálogo de vehículos.",
    },
    {
      id: "r-3",
      name: "INVENTORY_MANAGER",
      description: "Administra las unidades del inventario y consulta clientes y ventas.",
    },
  ];
}

const MODULES: PermissionModule[] = ["VEHICLES", "CLIENTS", "SALES", "USERS", "AUDIT"];
const ACTIONS: PermissionAction[] = ["READ", "CREATE", "UPDATE", "DELETE"];

export function seedPermissions(): Permission[] {
  const list: Permission[] = [];
  let n = 1;
  for (const mod of MODULES) {
    for (const action of ACTIONS) list.push({ id: `p-${n++}`, module: mod, action });
  }
  return list;
}

/** Matriz inicial: ids de permiso por id de rol. */
export function seedRolePermissions(): Record<string, string[]> {
  const catalog = seedPermissions();
  const pick = (module: PermissionModule, actions: PermissionAction[]) =>
    catalog.filter((p) => p.module === module && actions.includes(p.action)).map((p) => p.id);

  return {
    "r-1": catalog.map((p) => p.id),
    "r-2": [
      ...pick("VEHICLES", ["READ"]),
      ...pick("CLIENTS", ["READ", "CREATE", "UPDATE"]),
      ...pick("SALES", ["READ", "CREATE", "UPDATE"]),
    ],
    "r-3": [
      ...pick("VEHICLES", ["READ", "CREATE", "UPDATE"]),
      ...pick("CLIENTS", ["READ"]),
      ...pick("SALES", ["READ"]),
    ],
  };
}

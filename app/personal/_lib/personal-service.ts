// ÚNICO archivo de servicios del módulo de Personal.
// Los componentes solo llaman a estas funciones; ninguno toca los datos de prueba.
//
// Hoy trabajan en memoria con mock-data.ts. Para conectar la API real, se reemplaza el
// cuerpo de cada función por un fetch a NEXT_PUBLIC_API_URL conservando la firma y los tipos.
// Los errores deben lanzarse como ServiceError (título en español y, en validaciones, fieldErrors).

import {
  CURRENT_USER_ID,
  DUPLICATE_EMAIL,
  LAST_ADMIN_USERNAME,
  MOCK_CURRENT_PASSWORD,
  RESERVED_USERNAME,
  seedPermissions,
  seedRolePermissions,
  seedRoles,
  seedUsers,
} from "./mock-data";
import { passwordIsValid } from "./password-rules";
import {
  ServiceError,
  type ChangePasswordInput,
  type CreateUserInput,
  type ListUsersParams,
  type Paged,
  type Permission,
  type Role,
  type UpdateUserInput,
  type User,
} from "./types";
import { isLocked } from "./user-utils";

export { ServiceError } from "./types";

// ---------- Estado en memoria (se reinicia al recargar la página) ----------

let users: User[] = seedUsers();
const roles: Role[] = seedRoles();
const permissions: Permission[] = seedPermissions();
const rolePermissions: Record<string, string[]> = seedRolePermissions();
let storedPassword = MOCK_CURRENT_PASSWORD;

const DELAY_MS = 450;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, DELAY_MS));
const copy = <T>(value: T): T => structuredClone(value);

const findUser = (id: string): User => {
  const user = users.find((u) => u.id === id);
  if (!user) throw new ServiceError(404, "No se encontró el usuario solicitado.");
  return user;
};

const norm = (s: string) => s.trim().toLowerCase();

function emailTaken(email: string, exceptId?: string) {
  const e = norm(email);
  return e === DUPLICATE_EMAIL || users.some((u) => u.id !== exceptId && norm(u.email) === e);
}

function usernameTaken(username: string, exceptId?: string) {
  const n = norm(username);
  return n === RESERVED_USERNAME || users.some((u) => u.id !== exceptId && norm(u.username) === n);
}

const noLastAdminError = () =>
  new ServiceError(409, "No puede quedar el sistema sin un administrador activo.");

/** Simula la regla del backend: no se puede dejar al sistema sin administradores activos. */
function assertNotLastAdmin(target: User) {
  const otherActiveAdmins = users.filter(
    (u) => u.id !== target.id && u.isActive && u.roles.includes("ADMIN"),
  ).length;
  if (target.username === LAST_ADMIN_USERNAME || otherActiveAdmins === 0) throw noLastAdminError();
}

function validateIdentity(
  input: { username: string; email: string; roles: string[] },
  exceptId?: string,
) {
  const fieldErrors: Record<string, string> = {};
  if (!input.username.trim()) fieldErrors.username = "Ingrese el nombre de usuario.";
  else if (usernameTaken(input.username, exceptId)) fieldErrors.username = "El nombre de usuario ya está en uso.";
  if (!input.email.trim()) fieldErrors.email = "Ingrese el correo electrónico.";
  else if (emailTaken(input.email, exceptId)) fieldErrors.email = "El correo ya está registrado.";
  if (input.roles.length === 0) fieldErrors.roles = "Seleccione al menos un rol.";
  return fieldErrors;
}

const validationError = (fieldErrors: Record<string, string>) =>
  new ServiceError(422, "Revise los datos ingresados.", fieldErrors);

// ---------- Sesión (temporal) ----------

/** Id del usuario en sesión. TODO: reemplazar por la sesión real cuando exista. */
export function getCurrentUserId(): string {
  return CURRENT_USER_ID;
}

// ---------- Usuarios ----------

export async function listUsers(params: ListUsersParams = {}): Promise<Paged<User>> {
  await wait();
  const { search = "", role = "ALL", status = "ALL", page = 1, pageSize = 8 } = params;

  const term = norm(search);
  if (term === "error") throw new ServiceError(500, "No fue posible conectar con el servidor.");
  if (term === "sinpermiso") throw new ServiceError(403, "No tiene permiso para ver esta sección.");

  const filtered = users
    .filter((u) => !term || norm(u.username).includes(term) || norm(u.email).includes(term))
    .filter((u) => role === "ALL" || u.roles.includes(role))
    .filter((u) => {
      if (status === "ACTIVE") return u.isActive;
      if (status === "INACTIVE") return !u.isActive;
      if (status === "LOCKED") return isLocked(u);
      return true;
    })
    .sort((a, b) => a.username.localeCompare(b.username, "es"));

  const start = (Math.max(page, 1) - 1) * pageSize;
  return { items: copy(filtered.slice(start, start + pageSize)), total: filtered.length, page, pageSize };
}

export async function getUser(id: string): Promise<User> {
  await wait();
  return copy(findUser(id));
}

export async function createUser(input: CreateUserInput): Promise<User> {
  await wait();
  const fieldErrors = validateIdentity(input);
  if (!input.password) fieldErrors.password = "Ingrese la contraseña inicial.";
  else if (/password|contraseña/i.test(input.password)) fieldErrors.password = "La contraseña es demasiado común.";
  else if (!passwordIsValid(input.password, input)) fieldErrors.password = "La contraseña no cumple con los requisitos.";
  if (Object.keys(fieldErrors).length) throw validationError(fieldErrors);

  const user: User = {
    id: `u-${String(users.length + 1).padStart(3, "0")}`,
    username: input.username.trim(),
    email: input.email.trim(),
    roles: [...input.roles],
    isActive: true,
    lockedUntil: null,
    twoFactorEnabled: false,
    createdAt: new Date().toISOString(),
    // La contraseña nunca se guarda en el usuario.
  };
  users = [...users, user];
  return copy(user);
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  await wait();
  const user = findUser(id);
  const fieldErrors = validateIdentity(input, id);
  if (Object.keys(fieldErrors).length) throw validationError(fieldErrors);

  if (user.roles.includes("ADMIN") && !input.roles.includes("ADMIN")) {
    if (id === CURRENT_USER_ID) throw new ServiceError(409, "No puede quitarse a sí mismo el rol de Administrador.");
    assertNotLastAdmin(user);
  }
  Object.assign(user, { username: input.username.trim(), email: input.email.trim(), roles: [...input.roles] });
  return copy(user);
}

/** Activa o desactiva un usuario. Al desactivar, la persona pierde sus sesiones activas. */
export async function setUserActive(id: string, isActive: boolean): Promise<User> {
  await wait();
  const user = findUser(id);
  if (!isActive) {
    if (id === CURRENT_USER_ID) throw new ServiceError(409, "No puede desactivar su propia cuenta.");
    if (user.roles.includes("ADMIN")) assertNotLastAdmin(user);
  }
  user.isActive = isActive;
  return copy(user);
}

export async function assignRoles(id: string, roleNames: string[]): Promise<User> {
  await wait();
  const user = findUser(id);
  if (roleNames.length === 0) throw validationError({ roles: "Seleccione al menos un rol." });
  if (user.roles.includes("ADMIN") && !roleNames.includes("ADMIN")) {
    if (id === CURRENT_USER_ID) throw new ServiceError(409, "No puede quitarse a sí mismo el rol de Administrador.");
    assertNotLastAdmin(user);
  }
  user.roles = [...roleNames];
  return copy(user);
}

export async function unlockUser(id: string): Promise<User> {
  await wait();
  const user = findUser(id);
  user.lockedUntil = null;
  return copy(user);
}

/** Quita el 2FA del usuario. La persona pierde sus sesiones activas y debe configurarlo de nuevo. */
export async function resetTwoFactor(id: string): Promise<User> {
  await wait();
  const user = findUser(id);
  user.twoFactorEnabled = false;
  return copy(user);
}

// ---------- Roles y permisos ----------

export async function listRoles(): Promise<Role[]> {
  await wait();
  return copy(roles);
}

/** Catálogo completo de permisos (módulo × acción). */
export async function listPermissions(): Promise<Permission[]> {
  await wait();
  return copy(permissions);
}

/** Ids de los permisos que tiene asignados un rol. */
export async function getRolePermissionIds(roleId: string): Promise<string[]> {
  await wait();
  return copy(rolePermissions[roleId] ?? []);
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]): Promise<string[]> {
  await wait();
  const role = roles.find((r) => r.id === roleId);
  if (!role) throw new ServiceError(404, "No se encontró el rol solicitado.");
  if (role.name === "ADMIN") throw new ServiceError(403, "El rol Administrador no puede modificarse.");
  const valid = new Set(permissions.map((p) => p.id));
  rolePermissions[roleId] = permissionIds.filter((id) => valid.has(id));
  return copy(rolePermissions[roleId]);
}

// ---------- Cuenta propia ----------

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await wait();
  if (input.currentPassword !== storedPassword) {
    throw validationError({ currentPassword: "La contraseña actual es incorrecta." });
  }
  if (/password|contraseña/i.test(input.newPassword)) {
    throw validationError({ newPassword: "La contraseña es demasiado común." });
  }
  const me = findUser(CURRENT_USER_ID);
  if (!passwordIsValid(input.newPassword, me)) {
    throw validationError({ newPassword: "La contraseña no cumple con los requisitos." });
  }
  storedPassword = input.newPassword;
}

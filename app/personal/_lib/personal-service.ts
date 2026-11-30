// Único adaptador de Personal. Los componentes siguen usando las mismas firmas.

import axios from "axios";
import {
  changePassword as apiChangePassword,
  createUser as apiCreateUser,
  deactivateUser,
  getMe,
  getUser as apiGetUser,
  listPermissions as apiListPermissions,
  listRoles as apiListRoles,
  listUsers as apiListUsers,
  reactivateUser,
  resetUserTwoFactor,
  setRolePermissions,
  setUserRoles,
  unlockUser as apiUnlockUser,
  updateUser as apiUpdateUser,
} from "../../routes";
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

export { ServiceError } from "./types";

function toServiceError(error: unknown): ServiceError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as {
      title?: string;
      message?: string;
      errors?: Record<string, string[]>;
    } | undefined;

    const fieldErrors = data?.errors
      ? Object.fromEntries(Object.entries(data.errors).map(([field, messages]) => [
          field.charAt(0).toLowerCase() + field.slice(1),
          messages[0],
        ]))
      : undefined;

    return new ServiceError(
      error.response?.status ?? 500,
      data?.title ?? data?.message ?? "No fue posible completar la operación.",
      fieldErrors,
    );
  }

  return new ServiceError(500, "No fue posible conectar con el servidor.");
}

async function wrap<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw toServiceError(error);
  }
}

function toUser(detail: {
  id: string;
  username: string;
  email: string;
  isActive: boolean;
  lockedUntil: string | null;
  twoFactorEnabled: boolean;
  roles: Array<{ id: string; name: string }>;
  createdAt: string;
}): User {
  return {
    id: detail.id,
    username: detail.username,
    email: detail.email,
    isActive: detail.isActive,
    lockedUntil: detail.lockedUntil,
    twoFactorEnabled: detail.twoFactorEnabled,
    createdAt: detail.createdAt,
    roles: detail.roles.map((role) => role.name),
  };
}

export async function getCurrentUserId(): Promise<string> {
  const me = await wrap(() => getMe());
  return me.id;
}

export async function listUsers(params: ListUsersParams = {}): Promise<Paged<User>> {
  return wrap(async () => {
    const roleId = params.role && params.role !== "ALL"
      ? (await apiListRoles()).find((role) => role.name === params.role)?.id
      : undefined;

    const isActive = params.status === "ACTIVE"
      ? true
      : params.status === "INACTIVE"
        ? false
        : undefined;

    const paged = await apiListUsers({
      search: params.search || undefined,
      roleId,
      isActive,
      page: params.page,
      pageSize: params.pageSize,
    });

    const items = paged.items
      .filter((item) => params.status !== "LOCKED" || item.isLocked)
      .map((item) => ({
        id: item.id,
        username: item.username,
        email: item.email,
        roles: item.roles,
        isActive: item.isActive,
        lockedUntil: item.isLocked ? "2099-01-01T00:00:00Z" : null,
        twoFactorEnabled: item.twoFactorEnabled,
        createdAt: item.createdAt,
      }));

    return {
      items,
      total: paged.totalCount,
      totalCount: paged.totalCount,
      page: paged.page,
      pageSize: paged.pageSize,
      totalPages: paged.totalPages,
    };
  });
}

export async function getUser(id: string): Promise<User> {
  return wrap(async () => toUser(await apiGetUser(id)));
}

export async function createUser(input: CreateUserInput): Promise<User> {
  return wrap(async () => {
    const roles = await apiListRoles();
    const roleIds = roles
      .filter((role) => input.roles.includes(role.name))
      .map((role) => role.id);

    return toUser(await apiCreateUser({
      username: input.username.trim(),
      email: input.email.trim(),
      password: input.password,
      roleIds,
    }));
  });
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  return wrap(async () => {
    const detail = await apiUpdateUser(id, {
      username: input.username.trim(),
      email: input.email.trim(),
    });
    return toUser(detail);
  });
}

export async function setUserActive(id: string, isActive: boolean): Promise<User> {
  return wrap(async () => {
    if (isActive) await reactivateUser(id);
    else await deactivateUser(id);
    return toUser(await apiGetUser(id));
  });
}

export async function assignRoles(id: string, roleNames: string[]): Promise<User> {
  return wrap(async () => {
    const roles = await apiListRoles();
    const roleIds = roles
      .filter((role) => roleNames.includes(role.name))
      .map((role) => role.id);
    return toUser(await setUserRoles(id, roleIds));
  });
}

export async function unlockUser(id: string): Promise<User> {
  return wrap(async () => {
    await apiUnlockUser(id);
    return toUser(await apiGetUser(id));
  });
}

export async function resetTwoFactor(id: string): Promise<User> {
  return wrap(async () => {
    await resetUserTwoFactor(id);
    return toUser(await apiGetUser(id));
  });
}

export async function listRoles(): Promise<Role[]> {
  return wrap(async () => (await apiListRoles()).map((role) => ({
    id: role.id,
    name: role.name,
    description: role.description ?? "",
  })));
}

export async function listPermissions(): Promise<Permission[]> {
  return wrap(async () => (await apiListPermissions()).map((permission) => ({
    id: permission.id,
    module: permission.module as Permission["module"],
    action: permission.action as Permission["action"],
  })));
}

export async function getRolePermissionIds(roleId: string): Promise<string[]> {
  return wrap(async () => {
    const role = await apiListRoles();
    const found = role.find((item) => item.id === roleId);
    return found?.permissions.map((permission) => permission.id) ?? [];
  });
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]): Promise<string[]> {
  return wrap(async () => {
    const role = await setRolePermissions(roleId, permissionIds);
    return role.permissions.map((permission) => permission.id);
  });
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  return wrap(() => apiChangePassword(input.currentPassword, input.newPassword));
}

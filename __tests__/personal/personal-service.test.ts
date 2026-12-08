import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import {
  ServiceError,
  getCurrentUserId,
  listUsers,
  getUser,
  createUser,
  updateUser,
  setUserActive,
  assignRoles,
  unlockUser,
  resetTwoFactor,
  listRoles,
  listPermissions,
  getRolePermissionIds,
  updateRolePermissions,
  changePassword,
} from "../../app/personal/_lib/personal-service";

// Todas las peticiones se simulan con MSW; cualquiera no prevista hace fallar la prueba.
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- el cuerpo de cada peticion simulada cambia de forma segun la prueba
type Llamada = { metodo: string; ruta: string; query: URLSearchParams; cuerpo: any };
let llamadas: Llamada[] = [];

// Servicio simulado: responde lo indicado y registra cada petición.
function servir(metodo: "get" | "post" | "put", ruta: string, estado = 200, cuerpo: unknown = {}) {
  server.use(
    http[metodo](`*${ruta}`, async ({ request }) => {
      const url = new URL(request.url);
      const texto = await request.clone().text();
      llamadas.push({ metodo, ruta: url.pathname, query: url.searchParams, cuerpo: texto ? JSON.parse(texto) : null });
      if (estado === 204) return new HttpResponse(null, { status: 204 });
      return HttpResponse.json(cuerpo as Record<string, unknown>, { status: estado });
    }),
  );
}
const veces = (metodo: string, ruta: string) => llamadas.filter((l) => l.metodo === metodo && l.ruta === ruta);
const fallo = (promesa: Promise<unknown>) => promesa.catch((e) => e) as Promise<ServiceError>;

// Datos ficticios.
const detalle = (c: Record<string, unknown> = {}) => ({
  id: "usu-1",
  username: "ana.prueba",
  email: "ana@ejemplo.com",
  isActive: true,
  lockedUntil: null,
  twoFactorEnabled: false,
  roles: [
    { id: "rol-1", name: "ASESOR" },
    { id: "rol-2", name: "CONSULTA" },
  ],
  createdAt: "2026-01-10T08:00:00",
  ...c,
});
const itemLista = (c: Record<string, unknown> = {}) => ({
  id: "usu-1",
  username: "ana.prueba",
  email: "ana@ejemplo.com",
  roles: ["ASESOR"],
  isActive: true,
  isLocked: false,
  twoFactorEnabled: true,
  createdAt: "2026-01-10T08:00:00",
  ...c,
});
const pagina = (items: unknown[], c: Record<string, unknown> = {}) => ({
  items,
  page: 1,
  pageSize: 10,
  totalCount: items.length,
  totalPages: 1,
  ...c,
});
const rol = (c: Record<string, unknown> = {}) => ({
  id: "rol-1",
  name: "ASESOR",
  description: "Atiende ventas",
  permissions: [{ id: "perm-1" }, { id: "perm-2" }],
  ...c,
});

beforeEach(() => {
  window.localStorage.clear();
  llamadas = [];
});

afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
});

describe("getCurrentUserId", () => {
  it("devuelve el id de la persona en sesión", async () => {
    servir("get", "/api/auth/me", 200, { id: "usu-9", username: "luis.prueba" });
    expect(await getCurrentUserId()).toBe("usu-9");
  });
});

describe("listUsers", () => {
  it("convierte la lista y los datos de paginación", async () => {
    servir("get", "/api/users", 200, pagina([itemLista()], { totalCount: 25, totalPages: 3, page: 2, pageSize: 10 }));
    const r = await listUsers({ page: 2, pageSize: 10 });
    expect(r.items).toEqual([
      {
        id: "usu-1",
        username: "ana.prueba",
        email: "ana@ejemplo.com",
        roles: ["ASESOR"],
        isActive: true,
        lockedUntil: null,
        twoFactorEnabled: true,
        createdAt: "2026-01-10T08:00:00",
      },
    ]);
    expect(r.total).toBe(25);
    expect(r.totalCount).toBe(25);
    expect(r.totalPages).toBe(3);
    expect(r.page).toBe(2);
  });

  it("sin filtros solo envía la página", async () => {
    servir("get", "/api/users", 200, pagina([]));
    await listUsers({ page: 1, pageSize: 10 });
    const q = llamadas[0].query;
    expect(q.get("page")).toBe("1");
    expect(q.has("search")).toBe(false);
    expect(q.has("roleId")).toBe(false);
    expect(q.has("isActive")).toBe(false);
  });

  it("sin parámetros también funciona", async () => {
    servir("get", "/api/users", 200, pagina([]));
    const r = await listUsers();
    expect(r.items).toEqual([]);
  });

  it("envía la búsqueda", async () => {
    servir("get", "/api/users", 200, pagina([]));
    await listUsers({ search: "ana" });
    expect(llamadas[0].query.get("search")).toBe("ana");
  });

  it("un rol 'ALL' no consulta los roles", async () => {
    servir("get", "/api/users", 200, pagina([]));
    await listUsers({ role: "ALL" as never });
    expect(veces("get", "/api/roles")).toHaveLength(0);
    expect(llamadas[0].query.has("roleId")).toBe(false);
  });

  it("filtra por rol buscando su id por nombre", async () => {
    servir("get", "/api/roles", 200, [rol(), rol({ id: "rol-2", name: "CONSULTA" })]);
    servir("get", "/api/users", 200, pagina([]));
    await listUsers({ role: "CONSULTA" as never });
    expect(veces("get", "/api/users")[0].query.get("roleId")).toBe("rol-2");
  });

  it("si el rol no existe, no envía filtro de rol", async () => {
    servir("get", "/api/roles", 200, [rol()]);
    servir("get", "/api/users", 200, pagina([]));
    await listUsers({ role: "NO_EXISTE" as never });
    expect(veces("get", "/api/users")[0].query.has("roleId")).toBe(false);
  });

  it("el estatus activo y el inactivo se envían como isActive", async () => {
    servir("get", "/api/users", 200, pagina([]));
    await listUsers({ status: "ACTIVE" as never });
    await listUsers({ status: "INACTIVE" as never });
    expect(llamadas[0].query.get("isActive")).toBe("true");
    expect(llamadas[1].query.get("isActive")).toBe("false");
  });

  it("el filtro 'bloqueado' deja solo las cuentas bloqueadas y no envía isActive", async () => {
    servir(
      "get",
      "/api/users",
      200,
      pagina([itemLista({ id: "usu-1", isLocked: false }), itemLista({ id: "usu-2", isLocked: true })]),
    );
    const r = await listUsers({ status: "LOCKED" as never });
    expect(llamadas[0].query.has("isActive")).toBe(false);
    expect(r.items.map((u) => u.id)).toEqual(["usu-2"]);
    expect(r.items[0].lockedUntil).toBe("2099-01-01T00:00:00Z");
  });

  it("un 500 se muestra como error del servidor sin detalles internos", async () => {
    servir("get", "/api/users", 500, {});
    const e = await fallo(listUsers());
    expect(e).toBeInstanceOf(ServiceError);
    expect(e.status).toBe(500);
    expect(e.title).toBe("No fue posible completar la operación.");
  });
});

describe("getUser", () => {
  it("convierte el detalle y deja solo los nombres de los roles", async () => {
    servir("get", "/api/users/usu-1", 200, detalle({ lockedUntil: "2026-03-15T18:05:00Z", twoFactorEnabled: true }));
    const u = await getUser("usu-1");
    expect(u).toEqual({
      id: "usu-1",
      username: "ana.prueba",
      email: "ana@ejemplo.com",
      isActive: true,
      lockedUntil: "2026-03-15T18:05:00Z",
      twoFactorEnabled: true,
      createdAt: "2026-01-10T08:00:00",
      roles: ["ASESOR", "CONSULTA"],
    });
  });

  it("un 404 conserva el estado y el título de la API", async () => {
    servir("get", "/api/users/usu-1", 404, { title: "Usuario no encontrado." });
    const e = await fallo(getUser("usu-1"));
    expect(e.status).toBe(404);
    expect(e.title).toBe("Usuario no encontrado.");
  });
});

describe("errores de la API", () => {
  it("un 400 trae los errores por campo con la primera letra en minúscula y el primer mensaje", async () => {
    servir("post", "/api/users", 400, {
      title: "Revise los datos ingresados.",
      errors: { Email: ["El correo ya está registrado.", "Otro mensaje"], Username: ["Nombre muy corto."] },
    });
    servir("get", "/api/roles", 200, [rol()]);
    const e = await fallo(createUser({ username: "a", email: "a@x.com", password: "Dato-ficticio-1", roles: ["ASESOR"] } as never));
    expect(e.status).toBe(400);
    expect(e.title).toBe("Revise los datos ingresados.");
    expect(e.fieldErrors).toEqual({ email: "El correo ya está registrado.", username: "Nombre muy corto." });
  });

  it("un 409 muestra el título de la API", async () => {
    servir("post", "/api/users/usu-1/unlock", 409, { title: "La cuenta no está bloqueada." });
    const e = await fallo(unlockUser("usu-1"));
    expect(e.status).toBe(409);
    expect(e.title).toBe("La cuenta no está bloqueada.");
  });

  it("si no hay título usa el campo 'message'", async () => {
    servir("get", "/api/users/usu-1", 403, { message: "Acceso denegado." });
    const e = await fallo(getUser("usu-1"));
    expect(e.status).toBe(403);
    expect(e.title).toBe("Acceso denegado.");
  });

  it("si no hay título ni mensaje usa el texto general", async () => {
    servir("get", "/api/users/usu-1", 422, {});
    const e = await fallo(getUser("usu-1"));
    expect(e.status).toBe(422);
    expect(e.title).toBe("No fue posible completar la operación.");
  });

  it("si no hay conexión avisa que no se pudo conectar con el servidor", async () => {
    server.use(http.get("*/api/users/usu-1", () => HttpResponse.error()));
    const e = await fallo(getUser("usu-1"));
    expect(e).toBeInstanceOf(ServiceError);
    expect(e.status).toBe(500);
    expect(e.title).toBe("No fue posible conectar con el servidor.");
  });
});

describe("createUser", () => {
  it("envía los datos recortados y los ids de los roles elegidos", async () => {
    servir("get", "/api/roles", 200, [rol(), rol({ id: "rol-2", name: "CONSULTA" }), rol({ id: "rol-3", name: "ADMIN" })]);
    servir("post", "/api/users", 201, detalle());
    const u = await createUser({
      username: "  ana.prueba ",
      email: " ana@ejemplo.com ",
      password: "Dato-ficticio-1",
      roles: ["ASESOR", "ADMIN"],
    } as never);
    expect(veces("post", "/api/users")[0].cuerpo).toEqual({
      username: "ana.prueba",
      email: "ana@ejemplo.com",
      password: "Dato-ficticio-1",
      roleIds: ["rol-1", "rol-3"],
    });
    expect(u.username).toBe("ana.prueba");
  });

  it("ignora los roles que no existen", async () => {
    servir("get", "/api/roles", 200, [rol()]);
    servir("post", "/api/users", 201, detalle());
    await createUser({ username: "a", email: "a@x.com", password: "Dato-ficticio-1", roles: ["NO_EXISTE"] } as never);
    expect(veces("post", "/api/users")[0].cuerpo.roleIds).toEqual([]);
  });
});

describe("updateUser", () => {
  it("envía usuario y correo recortados", async () => {
    servir("put", "/api/users/usu-1", 200, detalle({ username: "nuevo.nombre" }));
    const u = await updateUser("usu-1", { username: " nuevo.nombre ", email: " nuevo@ejemplo.com " } as never);
    expect(llamadas[0].cuerpo).toEqual({ username: "nuevo.nombre", email: "nuevo@ejemplo.com" });
    expect(u.username).toBe("nuevo.nombre");
  });
});

describe("setUserActive", () => {
  it("activar reactiva la cuenta y devuelve el usuario actualizado", async () => {
    servir("post", "/api/users/usu-1/reactivate", 204);
    servir("get", "/api/users/usu-1", 200, detalle({ isActive: true }));
    const u = await setUserActive("usu-1", true);
    expect(veces("post", "/api/users/usu-1/reactivate")).toHaveLength(1);
    expect(veces("post", "/api/users/usu-1/deactivate")).toHaveLength(0);
    expect(u.isActive).toBe(true);
  });

  it("desactivar desactiva la cuenta", async () => {
    servir("post", "/api/users/usu-1/deactivate", 204);
    servir("get", "/api/users/usu-1", 200, detalle({ isActive: false }));
    const u = await setUserActive("usu-1", false);
    expect(veces("post", "/api/users/usu-1/deactivate")).toHaveLength(1);
    expect(u.isActive).toBe(false);
  });
});

describe("assignRoles", () => {
  it("envía los ids de los roles elegidos y devuelve el usuario", async () => {
    servir("get", "/api/roles", 200, [rol(), rol({ id: "rol-2", name: "CONSULTA" })]);
    servir("put", "/api/users/usu-1/roles", 200, detalle({ roles: [{ id: "rol-2", name: "CONSULTA" }] }));
    const u = await assignRoles("usu-1", ["CONSULTA"]);
    expect(veces("put", "/api/users/usu-1/roles")[0].cuerpo).toEqual({ roleIds: ["rol-2"] });
    expect(u.roles).toEqual(["CONSULTA"]);
  });
});

describe("unlockUser y resetTwoFactor", () => {
  it("desbloquear llama a unlock y devuelve el usuario sin bloqueo", async () => {
    servir("post", "/api/users/usu-1/unlock", 204);
    servir("get", "/api/users/usu-1", 200, detalle({ lockedUntil: null }));
    const u = await unlockUser("usu-1");
    expect(veces("post", "/api/users/usu-1/unlock")).toHaveLength(1);
    expect(u.lockedUntil).toBeNull();
  });

  it("restablecer el 2FA llama a reset y devuelve el usuario", async () => {
    servir("post", "/api/users/usu-1/2fa/reset", 204);
    servir("get", "/api/users/usu-1", 200, detalle({ twoFactorEnabled: false }));
    const u = await resetTwoFactor("usu-1");
    expect(veces("post", "/api/users/usu-1/2fa/reset")).toHaveLength(1);
    expect(u.twoFactorEnabled).toBe(false);
  });

  it("si la acción falla no consulta de nuevo al usuario", async () => {
    servir("post", "/api/users/usu-1/unlock", 403, { title: "Sin permiso." });
    const e = await fallo(unlockUser("usu-1"));
    expect(e.status).toBe(403);
    expect(veces("get", "/api/users/usu-1")).toHaveLength(0);
  });
});

describe("roles y permisos", () => {
  it("listRoles usa texto vacío cuando no hay descripción", async () => {
    servir("get", "/api/roles", 200, [rol(), rol({ id: "rol-2", name: "CONSULTA", description: null })]);
    const r = await listRoles();
    expect(r).toEqual([
      { id: "rol-1", name: "ASESOR", description: "Atiende ventas" },
      { id: "rol-2", name: "CONSULTA", description: "" },
    ]);
  });

  it("listPermissions devuelve id, módulo y acción", async () => {
    servir("get", "/api/permissions", 200, [
      { id: "perm-1", module: "VEHICLES", action: "READ", description: "otro dato" },
    ]);
    expect(await listPermissions()).toEqual([{ id: "perm-1", module: "VEHICLES", action: "READ" }]);
  });

  it("getRolePermissionIds devuelve los permisos del rol", async () => {
    servir("get", "/api/roles", 200, [rol(), rol({ id: "rol-2", permissions: [{ id: "perm-9" }] })]);
    expect(await getRolePermissionIds("rol-1")).toEqual(["perm-1", "perm-2"]);
    expect(await getRolePermissionIds("rol-2")).toEqual(["perm-9"]);
  });

  it("getRolePermissionIds devuelve una lista vacía si el rol no existe", async () => {
    servir("get", "/api/roles", 200, [rol()]);
    expect(await getRolePermissionIds("rol-inexistente")).toEqual([]);
  });

  it("updateRolePermissions envía los permisos y devuelve los que quedaron", async () => {
    servir("put", "/api/roles/rol-1/permissions", 200, rol({ permissions: [{ id: "perm-3" }] }));
    const ids = await updateRolePermissions("rol-1", ["perm-3"]);
    expect(llamadas[0].cuerpo).toEqual({ permissionIds: ["perm-3"] });
    expect(ids).toEqual(["perm-3"]);
  });
});

describe("changePassword", () => {
  it("envía la contraseña actual y la nueva, y no devuelve nada", async () => {
    servir("post", "/api/auth/change-password", 204);
    const r = await changePassword({ currentPassword: "Dato-ficticio-1", newPassword: "Dato-ficticio-2" } as never);
    expect(llamadas[0].cuerpo).toEqual({ currentPassword: "Dato-ficticio-1", newPassword: "Dato-ficticio-2" });
    expect(r).toBeUndefined();
  });

  it("un 400 trae el error en el campo correspondiente", async () => {
    servir("post", "/api/auth/change-password", 400, {
      title: "Revise los datos ingresados.",
      errors: { CurrentPassword: ["La contraseña actual no es correcta."] },
    });
    const e = await fallo(changePassword({ currentPassword: "x", newPassword: "y" } as never));
    expect(e.status).toBe(400);
    expect(e.fieldErrors).toEqual({ currentPassword: "La contraseña actual no es correcta." });
  });
});

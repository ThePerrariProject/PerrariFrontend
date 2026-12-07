"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { SelectField } from "../../components/ui/Fields";
import { PlusIcon, SearchIcon } from "../../components/ui/Icons";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { ROLE_LABELS, roleLabel } from "../_lib/dictionaries";
import { listRoles, listUsers, ServiceError } from "../_lib/personal-service";
import { ROUTES } from "../_lib/routes";
import type { User, UserStatusFilter } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { isLocked } from "../_lib/user-utils";

const PAGE_SIZE = 8;

const linkClass =
  "text-xs font-bold uppercase tracking-[0.04em] text-[#922f2f] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#922f2f]";

function StatusBadges({ user }: { user: User }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge tone={user.isActive ? "success" : "neutral"}>{user.isActive ? "Activo" : "Inactivo"}</Badge>
      {isLocked(user) && <Badge tone="warning">Bloqueado temporalmente</Badge>}
    </div>
  );
}

function RoleTags({ roles }: { roles: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {roles.map((r) => (
        <Badge key={r} tone="role">
          {roleLabel(r)}
        </Badge>
      ))}
    </div>
  );
}

const TwoFactorBadge = ({ enabled }: { enabled: boolean }) => (
  <Badge tone={enabled ? "success" : "neutral"}>{enabled ? "Activo" : "No activo"}</Badge>
);

function RowActions({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-4">
      <Link href={ROUTES.user(user.id)} className={linkClass}>
        Ver detalles<span className="sr-only"> de {user.username}</span>
      </Link>
      <Link href={ROUTES.editUser(user.id)} className={linkClass}>
        Editar<span className="sr-only"> a {user.username}</span>
      </Link>
    </div>
  );
}

function UsersTable({ users }: { users: User[] }) {
  return (
    <>
      {/* Pantallas medianas y grandes: tabla */}
      <div className="hidden md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Listado de usuarios</caption>
          <thead>
            <tr className="border-b border-[#e4e2df] text-xs text-[#6f6f6f]">
              <th scope="col" className="py-2 pr-3 font-semibold">Nombre de usuario</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Correo</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Roles</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Estado</th>
              <th scope="col" className="py-2 pr-3 font-semibold">2FA</th>
              <th scope="col" className="py-2 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-[#eeeceb] last:border-0">
                <td className="py-3 pr-3 font-semibold text-[#111]">{u.username}</td>
                <td className="break-all py-3 pr-3 text-[#2b2b2b]">{u.email}</td>
                <td className="py-3 pr-3"><RoleTags roles={u.roles} /></td>
                <td className="py-3 pr-3"><StatusBadges user={u} /></td>
                <td className="py-3 pr-3"><TwoFactorBadge enabled={u.twoFactorEnabled} /></td>
                <td className="py-3"><RowActions user={u} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Teléfono: una tarjeta por usuario, sin desplazamiento lateral */}
      <ul className="space-y-3 md:hidden" aria-label="Listado de usuarios">
        {users.map((u) => (
          <li key={u.id} className="rounded-md border border-[#e4e2df] p-3">
            <p className="font-semibold text-[#111]">{u.username}</p>
            <p className="mb-2 break-all text-sm text-[#2b2b2b]">{u.email}</p>
            <div className="mb-2"><RoleTags roles={u.roles} /></div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusBadges user={u} />
              <span className="text-xs text-[#6f6f6f]">2FA:</span>
              <TwoFactorBadge enabled={u.twoFactorEnabled} />
            </div>
            <RowActions user={u} />
          </li>
        ))}
      </ul>
    </>
  );
}

function TableSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <p className="mb-3 text-sm text-[#6f6f6f]">Cargando usuarios…</p>
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-md bg-[#eeeceb]" />
        ))}
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;

  const set = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...set].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push("gap");
    items.push(p);
  });

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-end gap-1.5">
      <Button onClick={() => onChange(page - 1)} disabled={page <= 1}>Anterior</Button>
      {items.map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-[#6f6f6f]">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Página ${item}`}
            className={`h-9 min-w-9 rounded-md px-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#922f2f] ${
              item === page ? "bg-[#111] text-white" : "border border-[#d9d9d9] bg-white text-[#111] hover:bg-[#f5f3f0]"
            }`}
          >
            {item}
          </button>
        ),
      )}
      <Button onClick={() => onChange(page + 1)} disabled={page >= totalPages}>Siguiente</Button>
    </nav>
  );
}

export default function UsersList() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [status, setStatus] = useState<UserStatusFilter>("ALL");
  const [page, setPage] = useState(1);

  // La búsqueda espera un momento después de escribir para no consultar en cada tecla.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const roles = useAsyncData(() => listRoles(), "roles");
  const users = useAsyncData(
    () => listUsers({ search, role, status, page, pageSize: PAGE_SIZE }),
    JSON.stringify({ search, role, status, page }),
  );

  const data = users.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const filtersActive = !!(search || role !== "ALL" || status !== "ALL");
  const forbidden = users.error instanceof ServiceError && users.error.status === 403;

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("ALL");
    setStatus("ALL");
    setPage(1);
  };

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Personal" },
        ]}
        title="Usuarios"
        actions={
          <>
            <ButtonLink href={ROUTES.roles}>Administrar acceso</ButtonLink>
            <ButtonLink href={ROUTES.newUser} variant="primary">
              <PlusIcon /> Nuevo usuario
            </ButtonLink>
          </>
        }
      />

      {forbidden ? (
        <SinPermiso backHref={ROUTES.modules} />
      ) : (
        <Card>
          <form
            role="search"
            aria-label="Filtros de usuarios"
            onSubmit={(e) => e.preventDefault()}
            className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end"
          >
            <div>
              <label htmlFor="buscar" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.04em] text-[#2b2b2b]">
                Buscar
              </label>
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6f6f]" />
                <input
                  id="buscar"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Nombre de usuario o correo"
                  autoComplete="off"
                  className="h-10 w-full rounded-md border border-[#d9d9d9] bg-[#fafafa] pl-9 pr-3 text-sm outline-none focus:border-[#922f2f] focus:bg-white focus:ring-2 focus:ring-[#922f2f]/20"
                />
              </div>
            </div>
            <SelectField
              id="filtro-rol"
              label="Rol"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Todos los roles</option>
              {(roles.data ?? Object.keys(ROLE_LABELS).map((name) => ({ id: name, name }))).map((r) => (
                <option key={r.id} value={r.name}>
                  {roleLabel(r.name)}
                </option>
              ))}
            </SelectField>
            <SelectField
              id="filtro-estado"
              label="Estado"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as UserStatusFilter);
                setPage(1);
              }}
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Activo</option>
              <option value="INACTIVE">Inactivo</option>
              <option value="LOCKED">Bloqueado temporalmente</option>
            </SelectField>
            {filtersActive && (
              <Button onClick={clearFilters}>Limpiar filtros</Button>
            )}
          </form>

          {users.loading ? (
            <TableSkeleton />
          ) : users.error ? (
            <div className="space-y-3">
              <Alert tone="error">No fue posible conectar con el servidor.</Alert>
              <Button onClick={users.reload}>Reintentar</Button>
            </div>
          ) : data && data.items.length === 0 ? (
            <div className="space-y-3">
              <Alert tone="info">No existen registros que coincidan con la búsqueda.</Alert>
              {filtersActive && <Button onClick={clearFilters}>Limpiar filtros</Button>}
            </div>
          ) : data ? (
            <>
              <UsersTable users={data.items} />
              <div className="mt-4 flex flex-col gap-3 border-t border-[#e4e2df] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p aria-live="polite" className="text-xs text-[#6f6f6f]">
                  Mostrando {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + data.items.length} de {data.total} usuarios
                </p>
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </div>
            </>
          ) : null}
        </Card>
      )}
    </>
  );
}

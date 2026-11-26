"use client";

import { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { ACTION_LABELS, ACTION_ORDER, MODULE_LABELS, MODULE_ORDER, roleLabel } from "../_lib/dictionaries";
import { getRolePermissionIds, listPermissions, listRoles, ServiceError, updateRolePermissions } from "../_lib/personal-service";
import { ROUTES } from "../_lib/routes";
import { errorTitle } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { useUnsavedGuard } from "../_lib/use-unsaved-guard";

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

export default function RolesPermissions() {
  const base = useAsyncData(async () => {
    const [roles, permissions] = await Promise.all([listRoles(), listPermissions()]);
    return { roles, permissions };
  }, "roles-base");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const roleId = selectedId ?? base.data?.roles[0]?.id ?? null;
  const role = base.data?.roles.find((r) => r.id === roleId);
  const readOnly = role?.name === "ADMIN";

  const saved = useAsyncData(() => (roleId ? getRolePermissionIds(roleId) : Promise.resolve([] as string[])), `perms-${roleId}`);

  // Permisos ya guardados en esta sesión: se muestran de inmediato, sin esperar a recargar.
  const [overrides, setOverrides] = useState<Record<string, string[]>>({});
  // Borrador de edición: solo existe mientras haya casillas modificadas para el rol elegido.
  const [draft, setDraft] = useState<{ roleId: string; ids: Set<string> } | null>(null);
  const loadingPerms = saved.loading && !(roleId && overrides[roleId]);
  const savedIds = new Set((roleId && overrides[roleId]) || (saved.loading ? [] : saved.data) || []);
  const effective = draft && draft.roleId === roleId ? draft.ids : savedIds;
  const dirty = !!draft && draft.roleId === roleId && !sameSet(draft.ids, savedIds);

  const [confirmSave, setConfirmSave] = useState(false);
  const [pendingRole, setPendingRole] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const guard = useUnsavedGuard(dirty);

  if (base.loading && !base.data) {
    return (
      <>
        <Header />
        <div role="status" aria-busy="true" className="text-sm text-[#6f6f6f]">Cargando roles y permisos…</div>
      </>
    );
  }
  if (base.error || !base.data) {
    const forbidden = base.error instanceof ServiceError && base.error.status === 403;
    return (
      <>
        <Header />
        {forbidden ? (
          <SinPermiso backHref={ROUTES.personal} />
        ) : (
          <div className="space-y-3">
            <Alert tone="error">{errorTitle(base.error)}</Alert>
            <Button onClick={base.reload}>Reintentar</Button>
          </div>
        )}
      </>
    );
  }

  const { roles, permissions } = base.data;
  const permissionId = (module: string, action: string) =>
    permissions.find((p) => p.module === module && p.action === action)?.id;

  const selectRole = (id: string) => {
    if (id === roleId) return;
    if (dirty) setPendingRole(id);
    else {
      setSelectedId(id);
      setDraft(null);
      setNotice(null);
    }
  };

  const toggle = (id: string, checked: boolean) => {
    const next = new Set(effective);
    if (checked) next.add(id);
    else next.delete(id);
    setDraft({ roleId: roleId!, ids: next });
    setNotice(null);
  };

  async function save() {
    if (!roleId) return;
    setSaving(true);
    setSaveError(null);
    try {
      const ids = await updateRolePermissions(roleId, [...effective]);
      setOverrides((prev) => ({ ...prev, [roleId]: ids }));
      setConfirmSave(false);
      setDraft(null);
      setNotice("La información se actualizó correctamente.");
    } catch (err) {
      setSaveError(errorTitle(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card title="Roles">
          <ul className="space-y-2">
            {roles.map((r) => {
              const active = r.id === roleId;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => selectRole(r.id)}
                    aria-current={active ? "true" : undefined}
                    className={`w-full rounded-md border p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#922f2f] ${
                      active ? "border-[#922f2f] bg-[#fbf3f3]" : "border-[#e4e2df] bg-white hover:bg-[#f5f3f0]"
                    }`}
                  >
                    <span className="block text-sm font-semibold text-[#111]">{roleLabel(r.name)}</span>
                    <span className="mt-0.5 block text-xs text-[#6f6f6f]">{r.description}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          {role && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">Permisos de {roleLabel(role.name)}</h2>
              {readOnly && <Badge tone="neutral">Solo lectura</Badge>}
            </div>
          )}

          <div className="mb-4 space-y-3" aria-live="polite">
            {readOnly && (
              <Alert tone="info">
                El rol Administrador no puede modificarse: no puede quedarse sin permisos.
              </Alert>
            )}
            {dirty && <Alert tone="warning">Tiene cambios sin guardar.</Alert>}
            {notice && <Alert tone="success">{notice}</Alert>}
          </div>

          {loadingPerms ? (
            <p role="status" className="text-sm text-[#6f6f6f]">Cargando permisos…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[300px] text-left text-sm">
                <caption className="sr-only">Matriz de permisos del rol {role ? roleLabel(role.name) : ""}</caption>
                <thead>
                  <tr className="border-b border-[#e4e2df] text-xs text-[#6f6f6f]">
                    <th scope="col" className="py-2 pr-3 font-semibold">Módulo</th>
                    {ACTION_ORDER.map((a) => (
                      <th key={a} scope="col" className="px-2 py-2 text-center font-semibold">
                        {ACTION_LABELS[a]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MODULE_ORDER.map((m) => (
                    <tr key={m} className="border-b border-[#eeeceb] last:border-0">
                      <th scope="row" className="py-3 pr-3 font-semibold text-[#111]">{MODULE_LABELS[m]}</th>
                      {ACTION_ORDER.map((a) => {
                        const pid = permissionId(m, a);
                        return (
                          <td key={a} className="px-2 py-3 text-center">
                            {pid ? (
                              <input
                                type="checkbox"
                                aria-label={`${MODULE_LABELS[m]}: ${ACTION_LABELS[a]}`}
                                checked={readOnly ? true : effective.has(pid)}
                                disabled={readOnly || saving}
                                onChange={(e) => toggle(pid, e.target.checked)}
                                className="h-4 w-4 accent-[#922f2f] disabled:cursor-not-allowed"
                              />
                            ) : (
                              <span aria-hidden="true">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-[#e4e2df] pt-4 sm:flex-row sm:justify-end">
            {dirty && (
              <Button
                onClick={() => {
                  setDraft(null);
                  setNotice(null);
                }}
              >
                Descartar cambios
              </Button>
            )}
            <Button
              variant="primary"
              disabled={!dirty || readOnly}
              onClick={() => {
                setSaveError(null);
                setConfirmSave(true);
              }}
            >
              Guardar cambios
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmSave}
        title="Guardar cambios"
        confirmLabel="Guardar cambios"
        busy={saving}
        error={saveError}
        onConfirm={save}
        onClose={() => !saving && setConfirmSave(false)}
      >
        <p>
          Se actualizarán los permisos del rol <strong>{role ? roleLabel(role.name) : ""}</strong>. El cambio aplica a
          todas las personas que tengan este rol.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!pendingRole}
        title="Cambios sin guardar"
        confirmLabel="Descartar cambios"
        cancelLabel="Seguir editando"
        tone="danger"
        onConfirm={() => {
          setSelectedId(pendingRole);
          setDraft(null);
          setNotice(null);
          setPendingRole(null);
        }}
        onClose={() => setPendingRole(null)}
      >
        <p>Si cambia de rol, se perderán los cambios que no haya guardado.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!guard.pendingHref}
        title="Cambios sin guardar"
        confirmLabel="Salir sin guardar"
        cancelLabel="Seguir editando"
        tone="danger"
        onConfirm={guard.leave}
        onClose={guard.stay}
      >
        <p>Tiene cambios sin guardar en los permisos. Si sale de esta pantalla, se perderán.</p>
      </ConfirmDialog>
    </>
  );
}

function Header() {
  return (
    <PageHeader
      crumbs={[
        { label: "Inicio", href: ROUTES.home },
        { label: "Elección", href: ROUTES.modules },
        { label: "Personal", href: ROUTES.personal },
        { label: "Administrar acceso" },
      ]}
      title="Administrar acceso"
    />
  );
}

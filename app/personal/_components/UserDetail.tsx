"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { roleLabel } from "../_lib/dictionaries";
import { takeFlash } from "../_lib/flash";
import {
  assignRoles,
  getCurrentUserId,
  getUser,
  listRoles,
  listUsers,
  resetTwoFactor,
  ServiceError,
  setUserActive,
  unlockUser,
} from "../_lib/personal-service";
import { ROUTES } from "../_lib/routes";
import { errorTitle, type User } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import { formatDate, formatDateTime, isLocked } from "../_lib/user-utils";

type DialogKind = "deactivate" | "reactivate" | "unlock" | "reset2fa" | "roles" | null;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-[#eeeceb] py-3 last:border-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6f]">{label}</dt>
      <dd className="break-words text-sm text-[#111]">{children}</dd>
    </div>
  );
}

function RolesDialogBody({
  selected,
  onToggle,
  isSelf,
}: {
  selected: string[];
  onToggle: (name: string, checked: boolean) => void;
  isSelf: boolean;
}) {
  const roles = useAsyncData(() => listRoles(), "roles");
  if (roles.loading) return <p role="status">Cargando roles…</p>;
  return (
    <fieldset className="mt-3 space-y-2">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#2b2b2b]">Roles</legend>
      {(roles.data ?? []).map((role) => {
        const locked = isSelf && role.name === "ADMIN";
        return (
          <label key={role.id} className="flex cursor-pointer items-start gap-3 rounded-md border border-[#e4e2df] p-2.5 has-[:disabled]:opacity-70">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[#922f2f]"
              checked={selected.includes(role.name)}
              disabled={locked}
              onChange={(e) => onToggle(role.name, e.target.checked)}
            />
            <span>
              <span className="block text-sm font-semibold">{roleLabel(role.name)}</span>
              {locked && <span className="block text-xs text-[#6b4a00]">No puede quitarse a sí mismo el rol de Administrador.</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export default function UserDetail() {
  const { id } = useParams<{ id: string }>();

  const detail = useAsyncData(async () => {
    const [user, activeAdmins] = await Promise.all([
      getUser(id),
      listUsers({ role: "ADMIN", status: "ACTIVE", page: 1, pageSize: 1 }),
    ]);
    return { user, activeAdminCount: activeAdmins.total, flash: takeFlash() };
  }, id);

  const currentUser = useAsyncData(() => getCurrentUserId(), "current-user");

  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [draftRoles, setDraftRoles] = useState<string[]>([]);
  // Usuario actualizado por una acción: se muestra de inmediato, sin esperar a recargar.
  const [updated, setUpdated] = useState<User | null>(null);

  const data = detail.data;
  const user: User | undefined = updated && data && updated.id === data.user.id ? updated : data?.user;

  if (!user) {
    if (detail.loading) {
      return (
        <div role="status" aria-busy="true" className="text-sm text-[#6f6f6f]">
          Cargando usuario…
        </div>
      );
    }
    if (detail.error instanceof ServiceError && detail.error.status === 403) return <SinPermiso backHref={ROUTES.personal} />;
    return (
      <div className="space-y-3">
        <Alert tone="error">{errorTitle(detail.error)}</Alert>
        <div className="flex gap-2">
          <Button onClick={detail.reload}>Reintentar</Button>
          <ButtonLink href={ROUTES.personal}>Regresar</ButtonLink>
        </div>
      </div>
    );
  }

  const isSelf = user.id === currentUser.data;
  const locked = isLocked(user);
  const isAdmin = user.roles.includes("ADMIN");
  const lastActiveAdmin = isAdmin && user.isActive && (data?.activeAdminCount ?? 0) <= 1;

  // Reglas que la interfaz refleja (el backend las vuelve a validar).
  const deactivateBlockedReason = isSelf
    ? "No puede desactivar su propia cuenta."
    : lastActiveAdmin
      ? "El sistema debe conservar al menos un administrador activo."
      : null;

  const openDialog = (kind: Exclude<DialogKind, null>) => {
    setDialogError(null);
    setNotice(null);
    if (kind === "roles") setDraftRoles(user.roles);
    setDialog(kind);
  };
  const closeDialog = () => {
    if (!busy) setDialog(null);
  };

  async function run(action: () => Promise<User>, success: string) {
    setBusy(true);
    setDialogError(null);
    try {
      setUpdated(await action());
      setDialog(null);
      setNotice(success);
      detail.reload();
    } catch (err) {
      setDialogError(errorTitle(err));
    } finally {
      setBusy(false);
    }
  }

  const dialogs: Record<
    Exclude<DialogKind, null>,
    { title: string; confirm: string; tone: "primary" | "danger"; body: React.ReactNode; action: () => Promise<User>; success: string }
  > = {
    deactivate: {
      title: "Desactivar usuario",
      confirm: "Desactivar usuario",
      tone: "danger",
      body: (
        <p>
          Se desactivará la cuenta de <strong>{user.username}</strong>. La persona perderá sus sesiones activas y no
          podrá ingresar al sistema hasta que se reactive.
        </p>
      ),
      action: () => setUserActive(user.id, false),
      success: "El usuario se desactivó correctamente.",
    },
    reactivate: {
      title: "Reactivar usuario",
      confirm: "Reactivar usuario",
      tone: "primary",
      body: (
        <p>
          Se reactivará la cuenta de <strong>{user.username}</strong>. La persona podrá volver a ingresar al sistema.
        </p>
      ),
      action: () => setUserActive(user.id, true),
      success: "El usuario se reactivó correctamente.",
    },
    unlock: {
      title: "Desbloquear cuenta",
      confirm: "Desbloquear cuenta",
      tone: "primary",
      body: (
        <p>
          Se desbloqueará la cuenta de <strong>{user.username}</strong>. La persona podrá intentar ingresar de nuevo de
          inmediato.
        </p>
      ),
      action: () => unlockUser(user.id),
      success: "La cuenta se desbloqueó correctamente.",
    },
    reset2fa: {
      title: "Restablecer 2FA",
      confirm: "Restablecer 2FA",
      tone: "danger",
      body: (
        <p>
          Se eliminará la verificación en dos pasos de <strong>{user.username}</strong>. La persona perderá sus sesiones
          activas y deberá configurar el 2FA nuevamente.
        </p>
      ),
      action: () => resetTwoFactor(user.id),
      success: "El 2FA se restableció correctamente.",
    },
    roles: {
      title: "Cambiar roles",
      confirm: "Guardar roles",
      tone: "primary",
      body: (
        <>
          <p>
            Seleccione los roles de <strong>{user.username}</strong>. El cambio aplica en su próximo acceso.
          </p>
          <RolesDialogBody
            selected={draftRoles}
            isSelf={isSelf}
            onToggle={(name, checked) =>
              setDraftRoles((prev) => (checked ? [...prev, name] : prev.filter((r) => r !== name)))
            }
          />
        </>
      ),
      action: () => assignRoles(user.id, draftRoles),
      success: "La información se actualizó correctamente.",
    },
  };

  const current = dialog ? dialogs[dialog] : null;
  const flash = data?.flash;

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Personal", href: ROUTES.personal },
          { label: user.username },
        ]}
        title={user.username}
        actions={<ButtonLink href={ROUTES.personal}>Regresar</ButtonLink>}
      />

      <div className="mb-4 space-y-3" aria-live="polite">
        {(notice || flash) && <Alert tone="success">{notice ?? flash}</Alert>}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card title="Información del usuario">
          <dl>
            <Row label="Estado">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={user.isActive ? "success" : "neutral"}>{user.isActive ? "Activo" : "Inactivo"}</Badge>
                {locked && <Badge tone="warning">Bloqueado temporalmente</Badge>}
              </div>
              {locked && user.lockedUntil && (
                <p className="mt-1.5 text-xs text-[#6f6f6f]">Bloqueada hasta {formatDateTime(user.lockedUntil)}.</p>
              )}
            </Row>
            <Row label="Nombre de usuario">{user.username}</Row>
            <Row label="Correo">{user.email}</Row>
            <Row label="Roles">
              <div className="flex flex-wrap gap-1.5">
                {user.roles.map((r) => (
                  <Badge key={r} tone="role">
                    {roleLabel(r)}
                  </Badge>
                ))}
              </div>
            </Row>
            <Row label="2FA">
              <Badge tone={user.twoFactorEnabled ? "success" : "neutral"}>
                {user.twoFactorEnabled ? "Activo" : "No activo"}
              </Badge>
            </Row>
            <Row label="Fecha de alta">{formatDate(user.createdAt)}</Row>
          </dl>
        </Card>

        <Card title="Acciones">
          <ul className="space-y-4">
            <li>
              <ButtonLink href={ROUTES.editUser(user.id)} className="w-full">Editar datos</ButtonLink>
            </li>
            <li>
              <Button className="w-full" onClick={() => openDialog("roles")}>Cambiar roles</Button>
            </li>
            <li>
              {user.isActive ? (
                <>
                  <Button
                    variant="danger"
                    className="w-full"
                    blocked={!!deactivateBlockedReason}
                    aria-describedby={deactivateBlockedReason ? "deactivate-reason" : undefined}
                    onClick={() => openDialog("deactivate")}
                  >
                    Desactivar usuario
                  </Button>
                  {deactivateBlockedReason && (
                    <p id="deactivate-reason" className="mt-1.5 text-xs text-[#6b4a00]">
                      {deactivateBlockedReason}
                    </p>
                  )}
                </>
              ) : (
                <Button variant="primary" className="w-full" onClick={() => openDialog("reactivate")}>
                  Reactivar usuario
                </Button>
              )}
            </li>
            {locked && (
              <li>
                <Button className="w-full" onClick={() => openDialog("unlock")}>Desbloquear cuenta</Button>
              </li>
            )}
            {user.twoFactorEnabled && (
              <li>
                <Button className="w-full" onClick={() => openDialog("reset2fa")}>Restablecer 2FA</Button>
              </li>
            )}
          </ul>
        </Card>
      </div>

      <ConfirmDialog
        open={!!current}
        title={current?.title ?? ""}
        confirmLabel={current?.confirm ?? ""}
        tone={current?.tone}
        busy={busy}
        error={dialogError}
        confirmDisabled={dialog === "roles" && draftRoles.length === 0}
        onConfirm={() => current && run(current.action, current.success)}
        onClose={closeDialog}
      >
        {current?.body}
      </ConfirmDialog>
    </>
  );
}

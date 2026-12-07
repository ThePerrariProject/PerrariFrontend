"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { FieldError, PasswordField, TextField } from "../../components/ui/Fields";
import { Card } from "../../components/ui/PageHeader";
import { PasswordRules } from "../../components/ui/PasswordRules";
import { roleLabel } from "../_lib/dictionaries";
import { setFlash } from "../_lib/flash";
import { createUser, getCurrentUserId, listRoles, ServiceError, updateUser } from "../_lib/personal-service";
import { passwordIsValid } from "../_lib/password-rules";
import { ROUTES } from "../_lib/routes";
import { errorTitle, type User } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";

type Errors = Record<string, string>;

const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Formulario de alta (sin `user`) y de edición (con `user`). En edición la contraseña no se muestra. */
export default function UserForm({ user }: { user?: User }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const editing = !!user;
  const currentUser = useAsyncData(() => getCurrentUserId(), "current-user");
  const isSelf = !!user && !!currentUser.data && user.id === currentUser.data;

  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>(user?.roles ?? []);
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const roles = useAsyncData(() => listRoles(), "roles");

  const clearError = (field: string) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });

  function validate(): Errors {
    const next: Errors = {};
    if (!username.trim()) next.username = "Ingrese el nombre de usuario.";
    else if (!USERNAME_PATTERN.test(username.trim()))
      next.username = "Use de 3 a 30 caracteres: letras, números, punto, guion o guion bajo.";
    if (!email.trim()) next.email = "Ingrese el correo electrónico.";
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = "Ingrese un correo válido.";
    if (!editing) {
      if (!password) next.password = "Ingrese la contraseña inicial.";
      else if (!passwordIsValid(password, { email, username })) next.password = "La contraseña no cumple con los requisitos.";
      if (!confirm) next.confirm = "Confirme la contraseña.";
      else if (confirm !== password) next.confirm = "Las contraseñas no coinciden.";
    }
    if (selectedRoles.length === 0) next.roles = "Seleccione al menos un rol.";
    return next;
  }

  // Lleva el foco al primer campo con error una vez que la pantalla ya se actualizó con los errores.
  const [focusTick, setFocusTick] = useState(0);
  useEffect(() => {
    if (focusTick > 0) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusTick]);
  const focusFirstInvalid = () => setFocusTick((t) => t + 1);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setBanner(null);

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    try {
      const saved = editing
        ? await updateUser(user.id, { username: username.trim(), email: email.trim(), roles: selectedRoles })
        : await createUser({ username: username.trim(), email: email.trim(), password, roles: selectedRoles });
      setPassword("");
      setConfirm("");
      setFlash(editing ? "La información se actualizó correctamente." : "Usuario creado correctamente.");
      router.push(ROUTES.user(saved.id));
    } catch (err) {
      setBanner(errorTitle(err));
      if (err instanceof ServiceError && err.fieldErrors) {
        // El servidor usa "password"; en pantalla puede ser el campo de contraseña inicial.
        setErrors(err.fieldErrors);
        focusFirstInvalid();
      }
      setSaving(false);
    }
  }

  const toggleRole = (name: string, checked: boolean) => {
    setSelectedRoles((prev) => (checked ? [...prev, name] : prev.filter((r) => r !== name)));
    clearError("roles");
  };

  return (
    <Card>
      <form ref={formRef} onSubmit={onSubmit} noValidate autoComplete="off" className="max-w-xl space-y-5">
        {banner && <Alert tone="error">{banner}</Alert>}

        <TextField
          id="username"
          label="Nombre de usuario"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            clearError("username");
          }}
          error={errors.username}
          autoComplete="off"
          maxLength={60}
        />

        <TextField
          id="email"
          label="Correo"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearError("email");
          }}
          error={errors.email}
          autoComplete="off"
          maxLength={120}
        />

        {!editing && (
          <>
            <PasswordField
              id="password"
              label="Contraseña inicial"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError("password");
              }}
              error={errors.password}
              autoComplete="new-password"
              describedById="password-rules"
            />
            <PasswordRules id="password-rules" password={password} context={{ email, username }} />
            <PasswordField
              id="confirm"
              label="Confirmar contraseña"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                clearError("confirm");
              }}
              error={errors.confirm}
              autoComplete="new-password"
            />
          </>
        )}

        <fieldset>
          <legend className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.04em] text-[#2b2b2b]">
            Roles
          </legend>
          {roles.loading ? (
            <p role="status" className="text-sm text-[#6f6f6f]">Cargando roles…</p>
          ) : roles.error ? (
            <div className="space-y-2">
              <Alert tone="error">No fue posible conectar con el servidor.</Alert>
              <Button onClick={roles.reload}>Reintentar</Button>
            </div>
          ) : (
            <div className="space-y-2">
              {(roles.data ?? []).map((role, i) => {
                const lockedAdmin = isSelf && role.name === "ADMIN";
                const checked = selectedRoles.includes(role.name);
                return (
                  <label
                    key={role.id}
                    className="flex cursor-pointer items-start gap-3 rounded-md border border-[#e4e2df] p-3 has-[:checked]:border-[#922f2f] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={lockedAdmin}
                      onChange={(e) => toggleRole(role.name, e.target.checked)}
                      aria-invalid={i === 0 && errors.roles ? true : undefined}
                      aria-describedby={errors.roles ? "roles-error" : undefined}
                      className="mt-0.5 h-4 w-4 accent-[#922f2f]"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-[#111]">{roleLabel(role.name)}</span>
                      <span className="block text-xs text-[#6f6f6f]">{role.description}</span>
                      {lockedAdmin && (
                        <span className="mt-1 block text-xs text-[#6b4a00]">
                          Advertencia: no puede quitarse a sí mismo el rol de Administrador.
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <FieldError id="roles-error">{errors.roles}</FieldError>
        </fieldset>

        <div className="flex flex-col-reverse gap-2 border-t border-[#e4e2df] pt-5 sm:flex-row sm:justify-end">
          <ButtonLink href={editing ? ROUTES.user(user.id) : ROUTES.personal}>Cancelar</ButtonLink>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

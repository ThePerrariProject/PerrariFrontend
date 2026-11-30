"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { PasswordField } from "../../components/ui/Fields";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { PasswordRules } from "../../components/ui/PasswordRules";
import { changePassword, getCurrentUserId, getUser, ServiceError } from "../../personal/_lib/personal-service";
import { passwordIsValid } from "../../personal/_lib/password-rules";
import { ROUTES } from "../../personal/_lib/routes";
import { errorTitle } from "../../personal/_lib/types";
import { useAsyncData } from "../../personal/_lib/use-async-data";

type Errors = Record<string, string>;

export default function ChangePasswordForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  // El correo y el nombre de usuario se necesitan solo para la regla "no sea igual a...".
  const me = useAsyncData(async () => getUser(await getCurrentUserId()), "me");

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const context = { email: me.data?.email, username: me.data?.username };

  const clearError = (field: string) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });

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
    setSuccess(null);

    const found: Errors = {};
    if (!current) found.currentPassword = "Ingrese su contraseña actual.";
    if (!next) found.newPassword = "Ingrese la contraseña nueva.";
    else if (next === current) found.newPassword = "La contraseña nueva debe ser distinta de la actual.";
    else if (!passwordIsValid(next, context)) found.newPassword = "La contraseña no cumple con los requisitos.";
    if (!confirm) found.confirm = "Confirme la contraseña nueva.";
    else if (confirm !== next) found.confirm = "Las contraseñas no coinciden.";

    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      // Las contraseñas no se conservan fuera del formulario.
      setCurrent("");
      setNext("");
      setConfirm("");
      setSuccess("La contraseña se actualizó correctamente. Inicie sesión nuevamente.");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      sessionStorage.removeItem("twoFactorToken");
      router.replace("/");
    } catch (err) {
      setBanner(errorTitle(err));
      if (err instanceof ServiceError && err.fieldErrors) {
        setErrors(err.fieldErrors);
        focusFirstInvalid();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Mi cuenta" },
          { label: "Cambiar contraseña" },
        ]}
        title="Cambiar contraseña"
      />
      <Card>
        <form ref={formRef} onSubmit={onSubmit} noValidate autoComplete="off" className="max-w-xl space-y-5">
          <div aria-live="polite" className="space-y-3 empty:hidden">
            {banner && <Alert tone="error">{banner}</Alert>}
            {success && <Alert tone="success">{success}</Alert>}
          </div>

          <PasswordField
            id="current"
            label="Contraseña actual"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              clearError("currentPassword");
            }}
            error={errors.currentPassword}
            autoComplete="current-password"
          />
          <PasswordField
            id="new"
            label="Contraseña nueva"
            value={next}
            onChange={(e) => {
              setNext(e.target.value);
              clearError("newPassword");
            }}
            error={errors.newPassword}
            autoComplete="new-password"
            describedById="new-rules"
          />
          <PasswordRules id="new-rules" password={next} context={context} />
          <PasswordField
            id="confirm-new"
            label="Confirmar contraseña nueva"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              clearError("confirm");
            }}
            error={errors.confirm}
            autoComplete="new-password"
          />

          <div className="flex justify-end border-t border-[#e4e2df] pt-5">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

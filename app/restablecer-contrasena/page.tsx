"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { PasswordField } from "../components/ui/Fields";
import { PasswordRules } from "../components/ui/PasswordRules";
import { passwordIsValid } from "../personal/_lib/password-rules";
import {
  getAuthError,
  getAuthFieldErrors,
  getAuthStatus,
  resetPassword,
  validatePasswordResetToken,
} from "../routes";

type FormErrors = Record<string, string>;

function InvalidResetLink() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
      <div className="w-full max-w-sm bg-white px-6 py-5 shadow-[0_5px_14px_rgba(0,0,0,0.28)]">
        <div className="mb-5 border-l-2 border-[#a12a2e] pl-2">
          <h1 className="text-base font-bold">Restablecer contraseña</h1>
        </div>
        <p className="mb-5 text-xs leading-5 text-zinc-600">
          El enlace no es válido o ya venció. Solicite uno nuevo.
        </p>
        <Link
          href="/recuperar-contrasena"
          className="flex h-9 items-center justify-center bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white"
        >
          Solicitar nuevo enlace
        </Link>
      </div>
    </main>
  );
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [initialToken] = useState(() => searchParams.get("token") || "");
  const [validation, setValidation] = useState<"loading" | "valid" | "invalid">(
    initialToken ? "loading" : "invalid",
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [banner, setBanner] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialToken) {
      router.replace("/restablecer-contrasena", { scroll: false });
    }

    if (!initialToken) return;

    let cancelled = false;

    validatePasswordResetToken(initialToken)
      .then(() => {
        if (!cancelled) setValidation("valid");
      })
      .catch((error) => {
        if (!cancelled) {
          const status = getAuthStatus(error);
          setValidation(status === 400 || status === 404 ? "invalid" : "invalid");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialToken, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setBanner("");
    const found: FormErrors = {};

    if (!newPassword) {
      found.newPassword = "Ingrese la contraseña nueva.";
    } else if (!passwordIsValid(newPassword, {})) {
      found.newPassword = "La contraseña no cumple con los requisitos.";
    }

    if (!confirmation) {
      found.confirm = "Confirme la contraseña nueva.";
    } else if (confirmation !== newPassword) {
      found.confirm = "Las contraseñas no coinciden.";
    }

    setErrors(found);
    if (Object.keys(found).length) return;

    setIsSubmitting(true);
    try {
      await resetPassword(initialToken, newPassword);
      setNewPassword("");
      setConfirmation("");
      sessionStorage.setItem("passwordResetSuccess", "Contraseña actualizada, inicie sesión");
      router.replace("/");
    } catch (error) {
      const status = getAuthStatus(error);
      const message = getAuthError(error);

      if (status === 400) {
        const fieldErrors = getAuthFieldErrors(error);
        const passwordMessage =
          fieldErrors.newPassword ??
          fieldErrors.NewPassword ??
          fieldErrors.password ??
          (/newPassword|contraseña actual|contraseña/i.test(message) ? message : "");

        if (passwordMessage) {
          setErrors({ newPassword: passwordMessage });
        } else {
          setValidation("invalid");
        }
      } else if (status === 429) {
        setBanner("Demasiados intentos, intente más tarde.");
      } else {
        setBanner(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (validation === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
        <p className="text-sm text-zinc-600">Validando enlace…</p>
      </main>
    );
  }

  if (validation === "invalid") return <InvalidResetLink />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
      <div className="w-full max-w-sm bg-white px-6 py-5 shadow-[0_5px_14px_rgba(0,0,0,0.28)]">
        <div className="mb-5 border-l-2 border-[#a12a2e] pl-2">
          <h1 className="text-base font-bold">Restablecer contraseña</h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {banner && <p role="alert" className="text-xs text-red-700">{banner}</p>}

          <PasswordField
            id="new-password"
            label="Nueva contraseña"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setErrors((current) => ({ ...current, newPassword: "" }));
            }}
            error={errors.newPassword}
            autoComplete="new-password"
            describedById="reset-password-rules"
            disabled={isSubmitting}
          />
          <PasswordRules
            id="reset-password-rules"
            password={newPassword}
            context={{}}
          />

          <PasswordField
            id="confirm-password"
            label="Confirmar contraseña"
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              setErrors((current) => ({ ...current, confirm: "" }));
            }}
            error={errors.confirm}
            autoComplete="new-password"
            disabled={isSubmitting}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 h-9 w-full bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Actualizando…" : "Actualizar contraseña"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function RestablecerContrasenaPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center text-sm text-zinc-600">Cargando…</main>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

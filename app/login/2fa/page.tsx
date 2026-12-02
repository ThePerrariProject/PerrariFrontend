"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getAuthError, getSessionTokens, verifyTwoFactor } from "../../routes";
import { AuthCard, Divider, FieldLabel, Hint, TextLink } from "../../components/auth/ui";

export default function VerificacionPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (code.length !== 6) {
      setError("Ingresa los 6 dígitos del código.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const twoFactorToken = sessionStorage.getItem("twoFactorToken");

      if (!twoFactorToken) {
        setError("Tu sesión de verificación expiró. Vuelve a iniciar sesión.");
        return;
      }

      const response = await verifyTwoFactor(code, twoFactorToken);
      const { accessToken, refreshToken } = getSessionTokens(response);

      if (!accessToken) {
        setError("La respuesta del servidor no contiene una sesión válida.");
        return;
      }

      localStorage.setItem("accessToken", accessToken);

      if (refreshToken) {
        localStorage.setItem("refreshToken", refreshToken);
      }

      sessionStorage.removeItem("twoFactorToken");
      router.replace("/menu_modulos");
    } catch (requestError) {
      setError(getAuthError(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title="Verificación">
      <form onSubmit={handleSubmit}>
        <Hint>Ingresa el código de 6 dígitos que muestra tu aplicación de autenticación.</Hint>

        <div className="mb-5">
          <FieldLabel>Código de verificación</FieldLabel>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            required
            disabled={isSubmitting}
            className="h-11 w-full rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] px-3 text-center text-lg font-semibold tracking-[0.35em] text-[#111] outline-none placeholder:text-[#b7b7b7] focus:border-[#922f2f] focus:bg-white focus:ring-2 focus:ring-[#922f2f]/15 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-[34px] w-full items-center justify-center rounded-[2px] bg-[#922f2f] text-[11px] font-bold uppercase tracking-[0.06em] text-white hover:bg-[#7a2525] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Verificando..." : "Verificar"}
        </button>
        {error && <p className="mt-3 text-xs text-red-700">{error}</p>}
      </form>

      <Divider />
      <div className="flex flex-col items-center gap-2">
        <TextLink href="/login/2fa/recuperacion">
          ¿No tienes tu teléfono? Usa un código de recuperación
        </TextLink>
        <TextLink href="/" muted>
          Volver al login
        </TextLink>
      </div>
    </AuthCard>
  );
}

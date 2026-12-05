"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { getAuthError, getSessionTokens, login } from "./routes";

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await login(email, password);

      if (response.requiresTwoFactor) {
        if (!response.twoFactorToken) {
          setError("La respuesta del servidor no contiene el token de verificación.");
          return;
        }

        sessionStorage.setItem("twoFactorToken", response.twoFactorToken);
        router.push("/login/2fa");
        return;
      }

      const { accessToken, refreshToken } = getSessionTokens(response);

      if (!accessToken) {
        setError("La respuesta del servidor no contiene una sesión válida.");
        return;
      }

      localStorage.setItem("accessToken", accessToken);

      if (refreshToken) {
        localStorage.setItem("refreshToken", refreshToken);
      }

      router.push("/perfil/seguridad/2fa");
    } catch (requestError) {
      setError(getAuthError(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="ui-theme flex min-h-screen overflow-x-hidden items-center justify-center bg-[var(--ui-bg,#f5f3f0)] dark:bg-[#16151a] px-4 py-8 text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] transition-colors">
      <div className="w-full max-w-sm min-w-0 space-y-3">
        <div className="rounded-xl border border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841] bg-[var(--ui-surface,#ffffff)] dark:bg-[#222126] px-6 py-6 shadow-md">
          <form className="flex w-full flex-col gap-3.5" onSubmit={handleSubmit}>
            <div className="mb-1 border-l-2 border-[var(--ui-accent,#8c2e2e)] dark:border-[#e8938f] pl-2.5">
              <h1 className="text-left text-base font-bold text-[var(--ui-text,#111111)] dark:text-[#f2f0f5]">
                Login
              </h1>
            </div>

            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
              CORREO
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Correo"
                required
                className="min-h-[44px] w-full rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] px-3 text-xs sm:text-sm text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] outline-none placeholder:text-[var(--ui-muted,#6f6f6f)] dark:placeholder:text-[#a8a4b1] focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
              />
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ui-text-2,#2b2b2b)] dark:text-[#d3d0da]">
              CONTRASEÑA
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Contraseña"
                required
                className="min-h-[44px] w-full rounded-md border border-[var(--ui-border-strong,#d9d9d9)] dark:border-[#4d4b56] bg-[var(--ui-field,#fafafa)] dark:bg-[#1a191e] px-3 text-xs sm:text-sm text-[var(--ui-text,#111111)] dark:text-[#f2f0f5] outline-none placeholder:text-[var(--ui-muted,#6f6f6f)] dark:placeholder:text-[#a8a4b1] focus:border-[var(--ui-accent,#8c2e2e)] focus:ring-2 focus:ring-[var(--ui-accent,#8c2e2e)]/20"
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 min-h-[44px] w-full rounded-md bg-[var(--ui-primary,#8c2e2e)] px-4 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[var(--ui-primary-hover,#732525)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Ingresando..." : "Ingresar"}
            </button>

            {error && (
              <p className="text-left text-xs font-medium text-[var(--ui-error,#b42318)] dark:text-[#ff9087]">
                {error}
              </p>
            )}

            <Link
              href="/recuperar-contrasena"
              className="min-h-[44px] sm:min-h-0 flex items-center text-left text-xs font-medium text-[var(--ui-accent,#8c2e2e)] dark:text-[#e8938f] hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </Link>

            <div className="border-t border-[var(--ui-border,#e4e2df)] dark:border-[#3a3841]" />
          </form>
        </div>

        {/* Botón auxiliar para ir directo al menú de módulos en pruebas locales:
        <button
          type="button"
          onClick={() => router.push("/menu_modulos")}
          className="min-h-[44px] w-full rounded-md bg-[var(--ui-primary,#8c2e2e)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--ui-primary-hover,#732525)]"
        >
          Ir a menú de módulos
        </button>
        */}
      </div>
    </main>
  );
}
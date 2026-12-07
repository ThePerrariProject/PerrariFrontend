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
  const [resetSuccess] = useState(() => {
    if (typeof window === "undefined") return "";
    const message = sessionStorage.getItem("passwordResetSuccess") || "";
    if (message) sessionStorage.removeItem("passwordResetSuccess");
    return message;
  });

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
    <main className="flex min-h-screen overflow-x-hidden items-center justify-center bg-[#f5f3f0] px-4 py-8 text-[#111111] transition-colors">
      <div className="w-full max-w-sm min-w-0 space-y-3">
        <div className="rounded-xl border border-[#e4e2df] bg-white px-6 py-6 shadow-md">
          <form className="flex w-full flex-col gap-3.5" onSubmit={handleSubmit}>
            {resetSuccess && (
              <p role="status" className="text-left text-xs font-medium text-green-700">
                {resetSuccess}
              </p>
            )}

            <div className="mb-1 border-l-2 border-[#8c2e2e] pl-2.5">
              <h1 className="text-left text-base font-bold text-[#111111]">
                Login
              </h1>
            </div>

            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#2b2b2b]">
              CORREO
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Correo"
                required
                className="min-h-[44px] w-full rounded-md border border-[#d9d9d9] bg-[#fafafa] px-3 text-xs sm:text-sm text-[#111111] outline-none placeholder:text-[#6f6f6f] focus:border-[#8c2e2e] focus:ring-2 focus:ring-[#8c2e2e]/20"
              />
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#2b2b2b]">
              CONTRASEÑA
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Contraseña"
                required
                className="min-h-[44px] w-full rounded-md border border-[#d9d9d9] bg-[#fafafa] px-3 text-xs sm:text-sm text-[#111111] outline-none placeholder:text-[#6f6f6f] focus:border-[#8c2e2e] focus:ring-2 focus:ring-[#8c2e2e]/20"
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 min-h-[44px] w-full rounded-md bg-[#8c2e2e] px-4 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#732525] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Ingresando..." : "Ingresar"}
            </button>

            {error && (
              <p className="text-left text-xs font-medium text-[#b42318]">
                {error}
              </p>
            )}

            <Link
              href="/recuperar-contrasena"
              className="min-h-[44px] sm:min-h-0 flex items-center text-left text-xs font-medium text-[#8c2e2e] hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </Link>

            <div className="border-t border-[#e4e2df]" />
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
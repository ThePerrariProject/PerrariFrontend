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
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
      <div className="w-full max-w-sm">
        <div className="bg-white px-6 py-5 shadow-[0_5px_14px_rgba(0,0,0,0.28)]">
          <form className="flex w-full flex-col gap-3" onSubmit={handleSubmit}>
            <div className="mb-2 border-l-2 border-[#a12a2e] pl-2">
              <h1 className="text-left text-base font-bold">Login</h1>
            </div>
            <h1 className="text-left text-[9px] font-semibold text-zinc-700">CORREO</h1>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Correo"
              required
              className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-[#a12a2e]"
            />
            <h1 className="flex text-sm opacity-75">CONTRASEÑA</h1>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña"
              required
              className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-400 focus:border-[#a12a2e]"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 h-9 bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Ingresando..." : "Ingresar"}
            </button>
            {error && <p className="text-left text-xs text-red-700">{error}</p>}
            <Link href="/recuperar-contrasena" className="text-left text-[10px] font-medium text-[#982d31] hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
            <div className="mt-1 border-t border-zinc-100" />
          </form>
        </div>
        {/* <button
          type="button"
          onClick={() => router.push("/menu_modulos")}
          className="bg-red-500 text-white rounded-sm p-2 hover:bg-red-900 transition-colors duration-300 w-full"
        >
          Ingresar
        </button> */}
      </div>
    </main>
  );
}
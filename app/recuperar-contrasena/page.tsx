"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { forgotPassword, getAuthError } from "../routes";

export default function RecuperarContrasenaPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Ingresa un correo válido.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await forgotPassword(email.trim());
      setMessage(response.message || "Si el correo existe, recibirás instrucciones para restablecer tu contraseña.");
      setSubmitted(true);
    } catch (requestError) {
      const status =
        typeof requestError === "object" && requestError !== null && "response" in requestError
          ? (requestError as { response?: { status?: number } }).response?.status
          : undefined;
      const authError = getAuthError(requestError);
      setError(status === 429
        ? "Demasiados intentos, intente más tarde."
        : authError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
      <div className="w-full max-w-sm">
        <div className="bg-white px-6 py-5 shadow-[0_5px_14px_rgba(0,0,0,0.28)]">
          <div className="mb-5 border-l-2 border-[#a12a2e] pl-2">
            <h1 className="text-left text-base font-bold">Recuperar contraseña</h1>
          </div>

          {submitted ? (
            <div className="flex flex-col gap-5">
              <p className="text-left text-xs leading-5 text-zinc-600">{message}</p>
              <Link
                href="/"
                className="flex h-9 items-center justify-center bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326]"
              >
                Volver al login
              </Link>
            </div>
          ) : (
            <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
              <p className="text-left text-xs leading-5 text-zinc-600">
                Ingresa tu correo y te enviaremos instrucciones para recuperar tu contraseña.
              </p>
              <label className="mt-1 text-left text-[9px] font-semibold uppercase text-zinc-700" htmlFor="email">
                Correo
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="correo@ejemplo.com"
                required
                disabled={isSubmitting}
                aria-invalid={error ? true : undefined}
                className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-[#a12a2e] disabled:opacity-60"
              />
              {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-9 bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Enviando…" : "Enviar instrucciones"}
              </button>
              <Link href="/" className="text-left text-[10px] font-medium text-[#982d31] hover:underline">
                Volver al login
              </Link>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

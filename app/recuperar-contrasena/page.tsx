"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function RecuperarContrasenaPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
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
              <p className="text-left text-xs leading-5 text-zinc-600">
                Si existe una cuenta asociada a <span className="font-semibold">{email}</span>, recibirás las instrucciones para recuperar tu contraseña.
              </p>
              <Link
                href="/"
                className="flex h-9 items-center justify-center bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326]"
              >
                Volver al login
              </Link>
            </div>
          ) : (
            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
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
                className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-[#a12a2e]"
              />
              <button
                type="submit"
                className="mt-1 h-9 bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326]"
              >
                Enviar instrucciones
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

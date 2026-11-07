
"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  /*esto es temporal en loque hay backend*/
  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/verificacion");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
      <div className="w-full max-w-sm">
        <div className="bg-white px-6 py-5 shadow-[0_5px_14px_rgba(0,0,0,0.28)]">
          <form className="flex w-full flex-col gap-3" onSubmit={handleLogin}>
            <div className="mb-2 border-l-2 border-[#a12a2e] pl-2">
              <h1 className="text-left text-base font-bold">Login</h1>
            </div>
            <h1 className="text-left text-[9px] font-semibold text-zinc-700">CORREO</h1>
            <input
              type="email"
              placeholder="Correo"
              className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-[#a12a2e]"
            />
            <h1 className="text-sm opacity-75 flex">CONTRASEÑA</h1>
            <input
              type="password"
              placeholder="Contraseña"
              className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-400 focus:border-[#a12a2e]"
            />
            <button
              type="submit"
              className="mt-1 h-9 bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326]"
            >
              Ingresar
            </button>
            <div className="mt-1 border-t border-zinc-100" />
          </form>
        </div>
      </div>

    </main>
  );
}

export default function VerificacionPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
      <div className="w-full max-w-sm">
        <div className="bg-white px-6 py-5 shadow-[0_5px_14px_rgba(0,0,0,0.28)]">
          <form className="flex w-full flex-col gap-3">
            <div className="mb-2 border-l-2 border-[#a12a2e] pl-2">
              <h1 className="text-left text-base font-bold">Verificación</h1>
            </div>

            <p className="text-left text-xs leading-5 text-zinc-600">
              Te enviamos un código de verificación a tu correo electrónico.
            </p>

            <label
              className="mt-1 text-left text-[9px] font-semibold uppercase text-zinc-700"
              htmlFor="verification-code"
            >
              Código de verificación
            </label>
            <input
              id="verification-code"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              className="h-9 border border-zinc-200 bg-zinc-50 px-2 text-xs tracking-[0.35em] text-zinc-700 outline-none placeholder:tracking-[0.35em] placeholder:text-zinc-300 focus:border-[#a12a2e]"
            />

            <button
              type="submit"
              className="mt-1 h-9 bg-[#982d31] text-[9px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#772326]"
            >
              Verificar código
            </button>

            <button
              type="button"
              className="text-left text-[10px] font-medium text-[#982d31] hover:underline"
            >
              Reenviar código
            </button>

            <div className="mt-1 border-t border-zinc-100" />
          </form>
        </div>
      </div>
    </main>
  );
}

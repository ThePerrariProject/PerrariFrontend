"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { AuthCard, Hint } from "../../../../components/auth/ui";

const EMPTY_CODES: string[] = [];
let cachedSource: string | null = null;
let cachedCodes: string[] = EMPTY_CODES;

function subscribe() {
  return () => {};
}

function getCodesSnapshot() {
  const savedCodes = sessionStorage.getItem("recoveryCodes");

  if (savedCodes === cachedSource) {
    return cachedCodes;
  }

  cachedSource = savedCodes;

  if (!savedCodes) {
    cachedCodes = EMPTY_CODES;
    return cachedCodes;
  }

  try {
    const parsedCodes: unknown = JSON.parse(savedCodes);
    cachedCodes = Array.isArray(parsedCodes)
      ? parsedCodes.filter((code): code is string => typeof code === "string")
      : EMPTY_CODES;
  } catch {
    cachedCodes = EMPTY_CODES;
  }

  return cachedCodes;
}

export default function CodigosPage() {
  const router = useRouter();
  const codes = useSyncExternalStore(subscribe, getCodesSnapshot, () => EMPTY_CODES);

  function handleContinue() {
    sessionStorage.removeItem("recoveryCodes");
    router.replace("/menu_modulos");
  }

  return (
    <AuthCard title="Códigos de recuperación" wide>
      <Hint>
        La verificación en dos pasos quedó activada. Guarda estos códigos en un lugar seguro.
      </Hint>

      {codes.length > 0 ? (
        <div className="mb-4 grid grid-cols-2 gap-2">
          {codes.map((code) => (
            <div
              key={code}
              className="rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] py-2 text-center font-mono text-[12.5px] tracking-[0.06em]"
            >
              {code}
            </div>
          ))}
        </div>
      ) : (
        <p className="mb-4 text-xs text-[#7a2525]">El servidor no devolvió códigos de recuperación.</p>
      )}



      <div className="mb-[18px] border-l-[3px] border-[#922f2f] bg-[#f8eded] px-2.5 py-2 text-xs leading-normal text-[#7a2525]">
        Solo se muestran esta vez. Cada código sirve una sola vez si pierdes acceso a tu teléfono.
      </div>

      <button
        type="button"
        onClick={handleContinue}
        className="flex h-[34px] w-full items-center justify-center rounded-[2px] bg-[#922f2f] text-[11px] font-bold uppercase tracking-[0.06em] text-white hover:bg-[#7a2525]"
      >
        Entendido
      </button>
    </AuthCard>
  );
}

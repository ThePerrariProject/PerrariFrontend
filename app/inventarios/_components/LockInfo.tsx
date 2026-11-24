"use client";

import { LockIcon } from "../../components/ui/Icons";
import { formatCountdown, formatDateTime, isLockActive, remainingMs } from "../_lib/format";
import { mutedText } from "../_lib/classes";
import { usePermissions } from "../_lib/permissions";
import type { VehicleLock } from "../_lib/types";
import { useNow } from "../_lib/use-now";

const SOON_MS = 5 * 60_000;

/** Quién tiene la unidad bloqueada y cuánto falta para que venza (cuenta regresiva, texto + ícono). */
export function LockInfo({ lock, layout = "compact" }: { lock: VehicleLock | null; layout?: "compact" | "full" }) {
  const now = useNow();
  const { profile } = usePermissions();

  if (now === 0) return <span className={mutedText}>—</span>;
  if (!isLockActive(lock, now)) return <span className={`text-xs ${mutedText}`}>Sin bloqueo</span>;

  const remaining = remainingMs(lock, now);
  const soon = remaining <= SOON_MS;
  const who = lock.userId === profile.userId ? "usted" : lock.userName;

  if (layout === "full") {
    return (
      <div className="space-y-1 text-sm">
        <p className="flex items-center gap-1.5 font-semibold">
          <LockIcon className="h-4 w-4" />
          Bloqueada por {who}
        </p>
        <p className={mutedText}>Desde: {formatDateTime(lock.lockedAt)}</p>
        <p className={mutedText}>Vence: {formatDateTime(lock.expiresAt)}</p>
        <p>
          Tiempo restante: <strong className="tabular-nums">{formatCountdown(remaining)}</strong>
          {soon && <span className="ml-1.5 font-semibold">(por vencer)</span>}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-0.5 text-xs">
      <p className="flex items-center gap-1 font-semibold">
        <LockIcon className="h-3.5 w-3.5 shrink-0" />
        <span>Bloqueada por {who}</span>
      </p>
      <p className={mutedText}>
        Vence en <span className="font-semibold tabular-nums">{formatCountdown(remaining)}</span>
        {soon && <span className="font-semibold"> · por vencer</span>}
      </p>
    </div>
  );
}

"use client";

import { PROFILES, setProfile, type ProfileId } from "../_lib/simulated-session";
import { usePermissions } from "../_lib/permissions";

/**
 * SELECTOR TEMPORAL de perfil de permisos. Solo aparece en desarrollo (npm run dev).
 * Se borra, junto con simulated-session.ts, cuando existan los permisos reales de la sesión.
 */
export default function DevProfileSwitcher() {
  const { profile } = usePermissions();
  if (process.env.NODE_ENV !== "development") return null;

  return (
    <div className="mb-4 ml-auto w-full max-w-xs rounded-md border border-dashed border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-surface,#fff)] p-2.5 text-xs">
      <label htmlFor="dev-profile" className="mb-1 block font-semibold text-[var(--ui-text-2,#2b2b2b)]">
        Perfil de permisos (solo desarrollo)
      </label>
      <select
        id="dev-profile"
        value={profile.id}
        onChange={(e) => setProfile(e.target.value as ProfileId)}
        className="h-9 w-full rounded-md border border-[var(--ui-border-strong,#d9d9d9)] bg-[var(--ui-field,#fafafa)] px-2 text-xs text-[var(--ui-text,#111)] focus-visible:outline-2 focus-visible:outline-[var(--ui-accent,#922f2f)]"
      >
        {PROFILES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );
}

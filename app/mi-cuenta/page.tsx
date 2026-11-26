"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAuthError, getMe, type AuthUser } from "../routes";
import { Badge } from "../components/ui/Badge";
import { Card, PageHeader } from "../components/ui/PageHeader";

export default function MiCuentaPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const profile = await getMe();

        if (active) {
          setUser(profile);
        }
      } catch (requestError) {
        if (active) {
          setError(getAuthError(requestError));
        }
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader crumbs={[{ label: "Inicio", href: "/personal" }, { label: "Mi cuenta" }]} title="Mi cuenta" />

      {error ? (
        <Card>
          <p className="text-sm text-[#922f2f]">{error}</p>
        </Card>
      ) : !user ? (
        <Card>
          <div className="space-y-3" role="status" aria-live="polite">
            <div className="h-5 w-40 animate-pulse rounded bg-[#eeeceb]" />
            <div className="h-4 w-64 animate-pulse rounded bg-[#eeeceb]" />
            <div className="h-4 w-52 animate-pulse rounded bg-[#eeeceb]" />
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Card title="Información personal">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="mb-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6f]">Usuario</dt>
                <dd className="font-semibold text-[#111]">{user.username}</dd>
              </div>
              <div>
                <dt className="mb-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6f]">Correo</dt>
                <dd className="break-all text-[#2b2b2b]">{user.email}</dd>
              </div>
              <div>
                <dt className="mb-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6f]">Identificador</dt>
                <dd className="break-all font-mono text-xs text-[#2b2b2b]">{user.id}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Seguridad">
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#2b2b2b]">Verificación en dos pasos</span>
                <Badge tone={user.twoFactorEnabled ? "success" : "neutral"}>
                  {user.twoFactorEnabled ? "Activa" : "No activa"}
                </Badge>
              </div>
              <Link
                href="/mi-cuenta/contrasena"
                className="inline-flex h-9 items-center justify-center rounded-md border border-[#d9d9d9] bg-white px-3.5 text-xs font-bold uppercase tracking-[0.04em] text-[#111] hover:bg-[#f5f3f0]"
              >
                Cambiar contraseña
              </Link>
            </div>
          </Card>

          <Card title="Roles" className="lg:col-span-2">
            <div className="flex flex-wrap gap-2">
              {user.roles.map((role) => (
                <Badge key={role} tone="role">{role}</Badge>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

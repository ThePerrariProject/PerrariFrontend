"use client";

import { useParams } from "next/navigation";
import { Alert } from "../../components/ui/Alert";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { SinPermiso } from "../../components/ui/SinPermiso";
import { getUser, ServiceError } from "../_lib/personal-service";
import { ROUTES } from "../_lib/routes";
import { errorTitle } from "../_lib/types";
import { useAsyncData } from "../_lib/use-async-data";
import UserForm from "./UserForm";

export default function EditUser() {
  const { id } = useParams<{ id: string }>();
  const query = useAsyncData(() => getUser(id), id);
  const user = query.data;

  if (!user) {
    if (query.loading) {
      return (
        <div role="status" aria-busy="true" className="text-sm text-[#6f6f6f]">
          Cargando usuario…
        </div>
      );
    }
    if (query.error instanceof ServiceError && query.error.status === 403) return <SinPermiso backHref={ROUTES.personal} />;
    return (
      <div className="space-y-3">
        <Alert tone="error">{errorTitle(query.error)}</Alert>
        <div className="flex gap-2">
          <Button onClick={query.reload}>Reintentar</Button>
          <ButtonLink href={ROUTES.personal}>Regresar</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Personal", href: ROUTES.personal },
          { label: user.username, href: ROUTES.user(user.id) },
          { label: "Editar" },
        ]}
        title="Editar usuario"
      />
      <UserForm key={user.id} user={user} />
    </>
  );
}

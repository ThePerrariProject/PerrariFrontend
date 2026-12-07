import type { Metadata } from "next";
import { PageHeader } from "../../components/ui/PageHeader";
import UserForm from "../_components/UserForm";
import { ROUTES } from "../_lib/routes";

export const metadata: Metadata = { title: "Nuevo usuario | Personal" };

export default function NewUserPage() {
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Inicio", href: ROUTES.home },
          { label: "Elección", href: ROUTES.modules },
          { label: "Personal", href: ROUTES.personal },
          { label: "Nuevo usuario" },
        ]}
        title="Nuevo usuario"
      />
      <UserForm />
    </>
  );
}

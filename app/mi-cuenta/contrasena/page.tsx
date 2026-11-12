import type { Metadata } from "next";
import ChangePasswordForm from "../_components/ChangePasswordForm";

export const metadata: Metadata = { title: "Cambiar contraseña | Mi cuenta" };

export default function ChangePasswordPage() {
  return <ChangePasswordForm />;
}

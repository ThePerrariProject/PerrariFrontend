import type { Metadata } from "next";
import RolesPermissions from "../_components/RolesPermissions";

export const metadata: Metadata = { title: "Administrar acceso | Personal" };

export default function RolesPage() {
  return <RolesPermissions />;
}

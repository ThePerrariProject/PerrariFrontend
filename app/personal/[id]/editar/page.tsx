import type { Metadata } from "next";
import { Suspense } from "react";
import EditUser from "../../_components/EditUser";

export const metadata: Metadata = { title: "Editar usuario | Personal" };

export default function EditUserPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-[#6f6f6f]">Cargando usuario…</p>}>
      <EditUser />
    </Suspense>
  );
}

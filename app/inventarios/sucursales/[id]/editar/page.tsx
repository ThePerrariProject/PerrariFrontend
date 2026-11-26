import type { Metadata } from "next";
import { Suspense } from "react";
import EditBranch from "../../../_components/EditBranch";

export const metadata: Metadata = { title: "Editar sucursal | Inventarios" };

export default function EditBranchPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-[var(--ui-muted,#6f6f6f)]">Cargando sucursal…</p>}>
      <EditBranch />
    </Suspense>
  );
}

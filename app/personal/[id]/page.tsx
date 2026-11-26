import type { Metadata } from "next";
import { Suspense } from "react";
import UserDetail from "../_components/UserDetail";

export const metadata: Metadata = { title: "Detalle de usuario | Personal" };

export default function UserDetailPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-[#6f6f6f]">Cargando usuario…</p>}>
      <UserDetail />
    </Suspense>
  );
}

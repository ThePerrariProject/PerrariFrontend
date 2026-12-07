import type { Metadata } from "next";
import { Suspense } from "react";
import SaleDetail from "../_components/SaleDetail";

export const metadata: Metadata = { title: "Detalle de venta | Perrari" };

async function SaleContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SaleDetail id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p role="status">Cargando venta…</p>}>
      <SaleContent params={params} />
    </Suspense>
  );
}

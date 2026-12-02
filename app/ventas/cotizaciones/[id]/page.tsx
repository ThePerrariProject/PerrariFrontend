import type { Metadata } from "next";
import { Suspense } from "react";
import QuoteDetail from "../../_components/QuoteDetail";

export const metadata: Metadata = { title: "Detalle de cotización | Perrari" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<p role="status">Cargando cotización…</p>}>
      <QuoteDetail id={id} />
    </Suspense>
  );
}

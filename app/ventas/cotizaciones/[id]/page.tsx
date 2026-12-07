import type { Metadata } from "next";
import { Suspense } from "react";
import QuoteDetail from "../../_components/QuoteDetail";

export const metadata: Metadata = { title: "Detalle de cotización | Perrari" };

async function QuoteContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuoteDetail id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p role="status">Cargando cotización…</p>}>
      <QuoteContent params={params} />
    </Suspense>
  );
}

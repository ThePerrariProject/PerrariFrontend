import type { Metadata } from "next";
import { Suspense } from "react";
import Receipt from "../../_components/Receipt";

export const metadata: Metadata = { title: "Comprobante | Perrari" };

async function ReceiptContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Receipt id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p role="status">Cargando comprobante…</p>}>
      <ReceiptContent params={params} />
    </Suspense>
  );
}

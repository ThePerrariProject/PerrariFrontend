import type { Metadata } from "next";
import { Suspense } from "react";
import QuoteForm from "../../_components/QuoteForm";

export const metadata: Metadata = { title: "Nueva cotización | Perrari" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Cargando cotizador…</p>}>
      <QuoteForm />
    </Suspense>
  );
}

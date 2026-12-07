import type { Metadata } from "next";import { Suspense } from "react";import CloseSale from "../_components/CloseSale";
export const metadata: Metadata={title:"Cerrar venta | Perrari"};export default function Page(){return<Suspense fallback={<p role="status">Cargando cierre…</p>}><CloseSale/></Suspense>}

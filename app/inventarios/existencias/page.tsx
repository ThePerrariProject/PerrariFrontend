import type { Metadata } from "next";
import StockSummary from "../_components/StockSummary";

export const metadata: Metadata = { title: "Existencias | Inventarios" };

export default function StockPage() {
  return <StockSummary />;
}

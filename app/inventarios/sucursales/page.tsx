import type { Metadata } from "next";
import BranchesList from "../_components/BranchesList";

export const metadata: Metadata = { title: "Sucursales | Inventarios" };

export default function BranchesPage() {
  return <BranchesList />;
}

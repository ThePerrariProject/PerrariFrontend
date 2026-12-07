import type { Metadata } from "next";
import NewVehicle from "../_components/NewVehicle";

export const metadata: Metadata = { title: "Registrar vehículo | Inventarios" };

export default function NewVehiclePage() {
  return <NewVehicle />;
}

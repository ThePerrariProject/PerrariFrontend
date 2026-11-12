import type { Metadata } from "next";
import UsersList from "./_components/UsersList";

export const metadata: Metadata = { title: "Usuarios | Personal" };

export default function PersonalPage() {
  return <UsersList />;
}

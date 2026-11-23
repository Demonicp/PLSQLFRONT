import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { PacientesView } from "@/components/pacientes/pacientes-view";

export const metadata: Metadata = {
  title: "Pacientes",
};

export const dynamic = "force-dynamic";

export default async function PacientesPage() {
  const pacientes = await getRepository().getPacientes();
  return <PacientesView pacientes={pacientes} />;
}

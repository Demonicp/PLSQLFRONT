import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { PacientesView } from "@/components/pacientes/pacientes-view";

export const metadata: Metadata = {
  title: "Pacientes",
};

export const dynamic = "force-dynamic";

export default async function PacientesPage() {
  const sesion = await requireSesionConEntidad();
  const pacientes = await getRepository().getPacientes(
    sesion.rol === "MEDICO" ? { medicoId: sesion.idEntidad } : undefined
  );
  return <PacientesView pacientes={pacientes} />;
}

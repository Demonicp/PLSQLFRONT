import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { AgendasView } from "@/components/agendas/agendas-view";

export const metadata: Metadata = {
  title: "Agenda médica",
};

export const dynamic = "force-dynamic";

export default async function AgendasPage() {
  const sesion = await requireSesionConEntidad();
  const esMedico = sesion.rol === "MEDICO";
  const repository = getRepository();

  const [agendas, medicos] = await Promise.all([
    repository.getAgendas(esMedico ? { medicoId: sesion.idEntidad } : undefined),
    repository.getMedicos(),
  ]);

  const medicosFiltrados = esMedico
    ? medicos.filter((medico) => medico.id === sesion.idEntidad)
    : medicos;

  return <AgendasView agendas={agendas} medicos={medicosFiltrados} />;
}

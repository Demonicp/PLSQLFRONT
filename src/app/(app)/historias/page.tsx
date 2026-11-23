import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { HistoriasView } from "@/components/historias/historias-view";

export const metadata: Metadata = {
  title: "Historias clínicas",
};

export const dynamic = "force-dynamic";

export default async function HistoriasPage() {
  const repository = getRepository();
  const [historias, pacientes, medicos] = await Promise.all([
    repository.getHistorias(),
    repository.getPacientes(),
    repository.getMedicos(),
  ]);

  return <HistoriasView historias={historias} pacientes={pacientes} medicos={medicos} />;
}

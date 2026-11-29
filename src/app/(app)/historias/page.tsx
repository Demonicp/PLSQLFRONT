import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { HistoriasView } from "@/components/historias/historias-view";

export const metadata: Metadata = {
  title: "Historias clínicas",
};

export const dynamic = "force-dynamic";

export default async function HistoriasPage() {
  const sesion = await requireSesionConEntidad();
  const repository = getRepository();
  const filtros =
    sesion.rol === "PACIENTE"
      ? { pacienteId: sesion.idEntidad }
      : sesion.rol === "MEDICO"
        ? { medicoId: sesion.idEntidad }
        : undefined;

  const [historias, pacientes, medicos] = await Promise.all([
    repository.getHistorias(filtros),
    sesion.rol === "MEDICO"
      ? repository.getPacientes({ medicoId: sesion.idEntidad })
      : sesion.rol === "PACIENTE"
        ? repository.getPacientes().then((lista) => lista.filter((p) => p.id === sesion.idEntidad))
        : repository.getPacientes(),
    sesion.rol === "MEDICO"
      ? repository.getMedicos().then((lista) => lista.filter((m) => m.id === sesion.idEntidad))
      : repository.getMedicos(),
  ]);

  return <HistoriasView historias={historias} pacientes={pacientes} medicos={medicos} />;
}

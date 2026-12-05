import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { RecetasView } from "@/components/recetas/recetas-view";

export const metadata: Metadata = {
  title: "Recetas médicas",
};

export const dynamic = "force-dynamic";

export default async function RecetasPage() {
  const sesion = await requireSesionConEntidad();
  const repository = getRepository();
  const filtros =
    sesion.rol === "PACIENTE"
      ? { pacienteId: sesion.idEntidad }
      : sesion.rol === "MEDICO"
        ? { medicoId: sesion.idEntidad }
        : undefined;

  const [recetas, pacientes] = await Promise.all([
    repository.getRecetas(filtros),
    sesion.rol === "MEDICO"
      ? repository.getPacientes({ medicoId: sesion.idEntidad })
      : sesion.rol === "PACIENTE"
        ? repository.getPacientes().then((lista) => lista.filter((p) => p.id === sesion.idEntidad))
        : repository.getPacientes(),
  ]);

  const puedeEmitir = sesion.rol === "ADMIN" || sesion.rol === "MEDICO";

  return (
    <RecetasView recetas={recetas} pacientes={pacientes} puedeEmitir={puedeEmitir} />
  );
}

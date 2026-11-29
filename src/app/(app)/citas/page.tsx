import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { CitasView } from "@/components/citas/citas-view";

export const metadata: Metadata = {
  title: "Citas",
};

export const dynamic = "force-dynamic";

export default async function CitasPage() {
  const sesion = await requireSesionConEntidad();
  const repository = getRepository();
  const filtros =
    sesion.rol === "PACIENTE"
      ? { pacienteId: sesion.idEntidad }
      : sesion.rol === "MEDICO"
        ? { medicoId: sesion.idEntidad }
        : undefined;

  const [citas, medicos] = await Promise.all([
    repository.getCitas(filtros),
    repository.getMedicos(),
  ]);

  return <CitasView citas={citas} medicos={medicos} />;
}

import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { PageHeader } from "@/components/common/page-header";
import { NuevaCitaForm } from "@/components/citas/nueva-cita-form";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Agendar cita",
};

export const dynamic = "force-dynamic";

export default async function NuevaCitaPage({
  searchParams,
}: {
  searchParams: Promise<{ agendaId?: string; inicio?: string }>;
}) {
  const params = await searchParams;
  const sesion = await requireSesionConEntidad();
  const esPaciente = sesion.rol === "PACIENTE";
  const esMedico = sesion.rol === "MEDICO";
  const repository = getRepository();

  const [todosPacientes, todosMedicos, agendas] = await Promise.all([
    repository.getPacientes(),
    repository.getMedicos(),
    esMedico ? repository.getAgendas({ medicoId: sesion.idEntidad }) : repository.getAgendas(),
  ]);

  const pacientes = esPaciente
    ? todosPacientes.filter((paciente) => paciente.id === sesion.idEntidad)
    : todosPacientes;
  const medicos = esMedico
    ? todosMedicos.filter((medico) => medico.id === sesion.idEntidad)
    : todosMedicos;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nueva cita"
        title="Agendar una consulta"
        description="Elige el paciente, el profesional, el bloque y la hora de inicio. Cada cita dura 1 hora y media y el cupo se libera si se cancela."
        actions={
          <ButtonLink href="/citas" variant="outline">
            <ArrowLeft className="size-4" />
            Volver a citas
          </ButtonLink>
        }
      />
      <NuevaCitaForm
        pacientes={pacientes}
        medicos={medicos}
        agendas={agendas}
        sesion={sesion}
        preseleccion={{
          agendaId: params.agendaId ? Number(params.agendaId) : undefined,
          inicio: params.inicio,
        }}
      />
    </div>
  );
}

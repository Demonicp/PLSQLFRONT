import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getRepository } from "@/lib/data";
import { PageHeader } from "@/components/common/page-header";
import { NuevaCitaForm } from "@/components/citas/nueva-cita-form";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Agendar cita",
};

export const dynamic = "force-dynamic";

export default async function NuevaCitaPage() {
  const repository = getRepository();
  const [pacientes, medicos, agendas] = await Promise.all([
    repository.getPacientes(),
    repository.getMedicos(),
    repository.getAgendas(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nueva cita"
        title="Agendar una consulta"
        description="Elige el paciente, el profesional y un horario disponible. La agenda se libera automáticamente si la cita se cancela."
        actions={
          <ButtonLink href="/citas" variant="outline">
            <ArrowLeft className="size-4" />
            Volver a citas
          </ButtonLink>
        }
      />
      <NuevaCitaForm pacientes={pacientes} medicos={medicos} agendas={agendas} />
    </div>
  );
}

import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { PageHeader } from "@/components/common/page-header";
import { NuevaConsultaForm } from "@/components/consultas/nueva-consulta-form";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Registrar consulta",
};

export const dynamic = "force-dynamic";

export default async function NuevaConsultaPage({
  searchParams,
}: {
  searchParams: Promise<{ citaId?: string }>;
}) {
  const { citaId } = await searchParams;
  const sesion = await requireSesionConEntidad();
  const citas = await getRepository().getCitas({
    estado: "PROGRAMADA",
    ...(sesion.rol === "MEDICO" ? { medicoId: sesion.idEntidad } : {}),
  });
  const parsed = Number(citaId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Atención clínica"
        title="Registrar consulta"
        description="Completa el diagnóstico y las notas para cerrar la atención. La historia clínica quedará disponible enseguida."
        actions={
          <ButtonLink href="/consultas" variant="outline">
            <ArrowLeft className="size-4" />
            Volver
          </ButtonLink>
        }
      />
      <NuevaConsultaForm citas={citas} citaInicial={Number.isFinite(parsed) && parsed > 0 ? parsed : null} />
    </div>
  );
}

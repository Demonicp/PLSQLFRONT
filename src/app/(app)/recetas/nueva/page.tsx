import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getRepository } from "@/lib/data";
import { PageHeader } from "@/components/common/page-header";
import { NuevaRecetaForm } from "@/components/recetas/nueva-receta-form";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Nueva receta",
};

export const dynamic = "force-dynamic";

export default async function NuevaRecetaPage({
  searchParams,
}: {
  searchParams: Promise<{ historiaId?: string }>;
}) {
  const { historiaId } = await searchParams;
  const repository = getRepository();
  const [historias, medicamentos] = await Promise.all([
    repository.getHistorias(),
    repository.getMedicamentos(),
  ]);
  const parsed = Number(historiaId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prescripciones"
        title="Emitir una receta"
        description="Asocia la prescripción a una atención registrada y descuenta el inventario al dispensarla."
        actions={
          <ButtonLink href="/recetas" variant="outline">
            <ArrowLeft className="size-4" />
            Volver
          </ButtonLink>
        }
      />
      <NuevaRecetaForm
        historias={historias}
        medicamentos={medicamentos}
        historiaInicial={Number.isFinite(parsed) && parsed > 0 ? parsed : null}
      />
    </div>
  );
}

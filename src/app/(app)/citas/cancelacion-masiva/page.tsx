import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getRepository } from "@/lib/data";
import { requireRol } from "@/lib/auth/dal";
import { PageHeader } from "@/components/common/page-header";
import { CancelacionMasivaForm } from "@/components/citas/cancelacion-masiva-form";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Cancelación masiva",
};

export const dynamic = "force-dynamic";

export default async function CancelacionMasivaPage() {
  await requireRol(["ADMIN"]);
  const repository = getRepository();
  const [medicos, citas] = await Promise.all([
    repository.getMedicos(),
    repository.getCitas({ estado: "PROGRAMADA" }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Cancelación masiva de citas"
        description="Libera de una sola vez todos los horarios de un profesional en una fecha determinada."
        actions={
          <ButtonLink href="/citas" variant="outline">
            <ArrowLeft className="size-4" />
            Volver a citas
          </ButtonLink>
        }
      />
      <CancelacionMasivaForm medicos={medicos} citas={citas} />
    </div>
  );
}

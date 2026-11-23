import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { CitasView } from "@/components/citas/citas-view";

export const metadata: Metadata = {
  title: "Citas",
};

export const dynamic = "force-dynamic";

export default async function CitasPage() {
  const repository = getRepository();
  const [citas, medicos] = await Promise.all([
    repository.getCitas(),
    repository.getMedicos(),
  ]);

  return <CitasView citas={citas} medicos={medicos} />;
}

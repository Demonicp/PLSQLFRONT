import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { RecetasView } from "@/components/recetas/recetas-view";

export const metadata: Metadata = {
  title: "Recetas médicas",
};

export const dynamic = "force-dynamic";

export default async function RecetasPage() {
  const repository = getRepository();
  const [recetas, pacientes] = await Promise.all([
    repository.getRecetas(),
    repository.getPacientes(),
  ]);

  return <RecetasView recetas={recetas} pacientes={pacientes} />;
}

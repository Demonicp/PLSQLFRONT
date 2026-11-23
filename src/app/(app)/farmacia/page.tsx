import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { FarmaciaView } from "@/components/farmacia/farmacia-view";

export const metadata: Metadata = {
  title: "Farmacia",
};

export const dynamic = "force-dynamic";

export default async function FarmaciaPage() {
  const repository = getRepository();
  const [medicamentos, recetas] = await Promise.all([
    repository.getMedicamentos(),
    repository.getRecetas({ estado: "PENDIENTE" }),
  ]);

  return <FarmaciaView medicamentos={medicamentos} recetasPendientes={recetas} />;
}

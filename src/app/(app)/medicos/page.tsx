import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { MedicosView } from "@/components/medicos/medicos-view";

export const metadata: Metadata = {
  title: "Médicos",
};

export const dynamic = "force-dynamic";

export default async function MedicosPage() {
  const medicos = await getRepository().getMedicos();
  return <MedicosView medicos={medicos} />;
}

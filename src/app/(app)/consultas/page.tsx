import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { ConsultasView } from "@/components/consultas/consultas-view";

export const metadata: Metadata = {
  title: "Consultas",
};

export const dynamic = "force-dynamic";

export default async function ConsultasPage() {
  const citas = await getRepository().getCitas({ estado: "PROGRAMADA" });
  return <ConsultasView citas={citas} />;
}

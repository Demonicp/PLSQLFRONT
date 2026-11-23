import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { AgendasView } from "@/components/agendas/agendas-view";

export const metadata: Metadata = {
  title: "Agenda médica",
};

export const dynamic = "force-dynamic";

export default async function AgendasPage() {
  const repository = getRepository();
  const [agendas, medicos] = await Promise.all([
    repository.getAgendas(),
    repository.getMedicos(),
  ]);

  return <AgendasView agendas={agendas} medicos={medicos} />;
}

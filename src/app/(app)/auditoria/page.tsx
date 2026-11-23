import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { AuditoriaView } from "@/components/auditoria/auditoria-view";

export const metadata: Metadata = {
  title: "Auditoría",
};

export const dynamic = "force-dynamic";

export default async function AuditoriaPage() {
  const registros = await getRepository().getAuditoria();
  return <AuditoriaView registros={registros} />;
}

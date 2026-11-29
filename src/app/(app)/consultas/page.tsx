import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { ConsultasView } from "@/components/consultas/consultas-view";

export const metadata: Metadata = {
  title: "Consultas",
};

export const dynamic = "force-dynamic";

export default async function ConsultasPage() {
  const sesion = await requireSesionConEntidad();
  const citas = await getRepository().getCitas({
    estado: "PROGRAMADA",
    ...(sesion.rol === "MEDICO" ? { medicoId: sesion.idEntidad } : {}),
  });
  return <ConsultasView citas={citas} />;
}

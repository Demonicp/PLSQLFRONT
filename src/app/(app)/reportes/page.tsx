import type { Metadata } from "next";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { addDaysKey, todayKey } from "@/lib/format";
import { ReportesView } from "@/components/reportes/reportes-view";

export const metadata: Metadata = {
  title: "Reportes",
};

export const dynamic = "force-dynamic";

function normalize(value: string | undefined, fallback: string): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; hasta?: string }>;
}) {
  const params = await searchParams;
  const sesion = await requireSesionConEntidad();
  const desde = normalize(params.desde, addDaysKey(todayKey(), -30));
  const hasta = normalize(params.hasta, todayKey());

  const reporte = await getRepository().getReportes(
    desde,
    hasta,
    sesion.rol === "MEDICO" ? { medicoId: sesion.idEntidad } : undefined
  );

  return <ReportesView reporte={reporte} desde={desde} hasta={hasta} />;
}

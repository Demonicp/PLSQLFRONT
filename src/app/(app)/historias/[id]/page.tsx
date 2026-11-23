import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  FileText,
  Pill,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { getRepository } from "@/lib/data";
import { formatDateLong, formatDateTime, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { RecetaEstadoBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Detalle de historia",
};

export const dynamic = "force-dynamic";

export default async function HistoriaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();

  const historia = await getRepository().getHistoria(numericId);
  if (!historia) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Historia clínica"
        title={`Historia #${historia.id}`}
        description={`${historia.pacienteNombre} · ${formatDateLong(historia.fechaAtencion)}`}
        actions={
          <>
            <ButtonLink href="/historias" variant="outline">
              <ArrowLeft className="size-4" />
              Volver
            </ButtonLink>
            {!historia.recetaId ? (
              <ButtonLink href={`/recetas/nueva?historiaId=${historia.id}`}>
                <Pill className="size-4" />
                Emitir receta
              </ButtonLink>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex-row items-start gap-4">
              <Avatar size="lg" className="h-12 w-12">
                <AvatarFallback className="bg-gradient-to-br from-teal-500 to-sky-600 text-sm font-semibold text-white">
                  {initials(historia.pacienteNombre)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <CardTitle>{historia.pacienteNombre}</CardTitle>
                <CardDescription>
                  {historia.especialidad} · atendido por {historia.medicoNombre}
                </CardDescription>
              </div>
              <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-700">
                <Stethoscope className="size-3" />
                Atención finalizada
              </Badge>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">
                  <FileText className="size-3.5" />
                  Diagnóstico
                </p>
                <p className="mt-2 text-base font-medium leading-relaxed text-slate-900">
                  {historia.diagnostico}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Notas médicas
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {historia.notas}
                </p>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">Fecha de atención</p>
                  <p className="text-sm font-medium">{formatDateTime(historia.fechaAtencion)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Cita asociada</p>
                  <p className="text-sm font-medium">#{historia.citaId}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Historia</p>
                  <p className="text-sm font-medium">#{historia.id}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="size-4 text-primary" />
                Receta asociada
              </CardTitle>
              <CardDescription>Estado de la prescripción médica</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {historia.recetaId ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Receta</span>
                    <span className="text-sm font-medium">#{historia.recetaId}</span>
                  </div>
                  {historia.recetaEstado ? <RecetaEstadoBadge estado={historia.recetaEstado} /> : null}
                  <ButtonLink href={`/recetas/${historia.recetaId}`} className="w-full">
                    <ClipboardList className="size-4" />
                    Ver receta
                  </ButtonLink>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Esta atención todavía no tiene receta médica emitida.
                  </p>
                  <ButtonLink href={`/recetas/nueva?historiaId=${historia.id}`} className="w-full">
                    <Pill className="size-4" />
                    Emitir receta
                  </ButtonLink>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-4 text-primary" />
                Profesional
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <p className="text-sm font-medium">{historia.medicoNombre}</p>
              <p className="text-xs text-muted-foreground">{historia.especialidad}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

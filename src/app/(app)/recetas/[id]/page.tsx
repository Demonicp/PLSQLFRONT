import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ClipboardList, Pill, Stethoscope, UserRound } from "lucide-react";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { formatDateLong, formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { RecetaEstadoBadge } from "@/components/common/status-badge";
import { AnularRecetaButton } from "@/components/recetas/anular-receta-button";
import { DispensarButton } from "@/components/recetas/dispensar-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Detalle de receta",
};

export const dynamic = "force-dynamic";

export default async function RecetaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();

  const sesion = await requireSesionConEntidad();
  const receta = await getRepository().getReceta(numericId);
  if (!receta) notFound();
  if (sesion.rol === "PACIENTE" && receta.pacienteId !== sesion.idEntidad) notFound();
  if (sesion.rol === "MEDICO" && receta.medicoId !== sesion.idEntidad) notFound();

  const puedeDispensar = sesion.rol === "ADMIN" || sesion.rol === "FARMACEUTICO";
  const puedeAnular =
    (sesion.rol === "ADMIN" ||
      (sesion.rol === "MEDICO" && receta.medicoId === sesion.idEntidad)) &&
    (receta.estado === "PENDIENTE" || receta.estado === "PARCIAL");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prescripción médica"
        title={`Receta #${receta.id}`}
        description={`${receta.pacienteNombre} · emitida el ${formatDateLong(receta.fechaEmision)}`}
        actions={
          <>
            <ButtonLink href="/recetas" variant="outline">
              <ArrowLeft className="size-4" />
              Volver
            </ButtonLink>
            {receta.estado === "PENDIENTE" || receta.estado === "PARCIAL" ? (
              <>
                {puedeDispensar ? <DispensarButton recetaId={receta.id} /> : null}
                {puedeAnular ? <AnularRecetaButton recetaId={receta.id} /> : null}
              </>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Pill className="size-4 text-primary" />
                Medicamentos prescritos
              </CardTitle>
              <CardDescription>
                {receta.items.length} medicamento{receta.items.length === 1 ? "" : "s"} en esta receta
              </CardDescription>
            </div>
            <RecetaEstadoBadge estado={receta.estado} />
          </CardHeader>
          <CardContent className="px-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Medicamento</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Pendiente</TableHead>
                    <TableHead>Indicaciones</TableHead>
                    <TableHead className="pr-6">Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {receta.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="pl-6">
                        <p className="text-sm font-medium">{item.medicamento}</p>
                        <p className="text-xs text-muted-foreground">{item.presentacion}</p>
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">{item.cantidad}</TableCell>
                      <TableCell className="text-sm tabular-nums">{item.cantidadPendiente}</TableCell>
                      <TableCell className="max-w-[280px] text-sm text-muted-foreground">
                        {item.indicaciones}
                      </TableCell>
                      <TableCell className="pr-6">
                        <Badge
                          variant="outline"
                          className={
                            item.estado === "DISPENSADA"
                              ? "border-teal-200 bg-teal-50 text-teal-700"
                              : item.estado === "ANULADA"
                                ? "border-slate-200 bg-slate-50 text-slate-600"
                                : item.estado === "PARCIAL"
                                  ? "border-orange-200 bg-orange-50 text-orange-700"
                                  : "border-amber-200 bg-amber-50 text-amber-700"
                          }
                        >
                          {item.estado === "DISPENSADA"
                            ? "Dispensado"
                            : item.estado === "ANULADA"
                              ? "Anulado"
                              : item.estado === "PARCIAL"
                                ? "Parcial"
                                : "Pendiente"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-4 text-primary" />
                Datos de la receta
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Paciente</span>
                <span className="text-right font-medium">{receta.pacienteNombre}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Prescriptor</span>
                <span className="text-right font-medium">{receta.medicoNombre}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Especialidad</span>
                <span className="text-right font-medium">{receta.especialidad}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Emitida</span>
                <span className="text-right font-medium tabular-nums">
                  {formatDateTime(receta.fechaEmision)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="size-4 text-primary" />
                Atención relacionada
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Historia clínica <strong className="text-foreground">#{receta.historiaId}</strong>
                {receta.citaId ? (
                  <>
                    {" "}
                    · cita <strong className="text-foreground">#{receta.citaId}</strong>
                  </>
                ) : null}
              </p>
              <ButtonLink href={`/historias/${receta.historiaId}`} className="w-full"
                variant="outline">
                <Stethoscope className="size-4" />
                Ver historia clínica
              </ButtonLink>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

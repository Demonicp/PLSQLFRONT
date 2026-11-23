"use client";

import { useRouter } from "next/navigation";
import { CalendarRange, Download, FileBarChart } from "lucide-react";
import type { ReporteData } from "@/lib/domain/types";
import { formatPercent } from "@/lib/format";
import { KpiCard } from "@/components/common/kpi-card";
import { CitaEstadoBadge } from "@/components/common/status-badge";
import { CitasEstadoChart, CitasPorDiaChart, EspecialidadChart } from "@/components/dashboard/charts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDayNumber, formatMonth, formatTime } from "@/lib/format";

export function ReportesView({ reporte, desde, hasta }: { reporte: ReporteData; desde: string; hasta: string }) {
  const router = useRouter();

  function aplicarRango(nextDesde: string, nextHasta: string) {
    router.push(`/reportes?desde=${nextDesde}&hasta=${nextHasta}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Análisis
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Reportes de gestión</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Indicadores de citas, especialidades y recetas para el rango seleccionado.
          </p>
        </div>

        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const nextDesde = String(data.get("desde") ?? desde);
            const nextHasta = String(data.get("hasta") ?? hasta);
            aplicarRango(nextDesde, nextHasta);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="desde" className="text-xs">
              Desde
            </Label>
            <Input id="desde" name="desde" type="date" defaultValue={desde} className="w-[150px]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hasta" className="text-xs">
              Hasta
            </Label>
            <Input id="hasta" name="hasta" type="date" defaultValue={hasta} className="w-[150px]" />
          </div>
          <Button type="submit" size="sm" className="h-8">
            <CalendarRange className="size-3.5" />
            Aplicar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8"
            onClick={() => window.print()}
          >
            <Download className="size-3.5" />
            Imprimir
          </Button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Total citas"
          value={reporte.resumen.totalCitas}
          hint={`${reporte.resumen.programadas} programadas`}
          icon={FileBarChart}
          tone="teal"
        />
        <KpiCard
          label="Completadas"
          value={reporte.resumen.completadas}
          hint="Atenciones finalizadas"
          icon={FileBarChart}
          tone="blue"
        />
        <KpiCard
          label="Canceladas"
          value={reporte.resumen.canceladas}
          hint="Citas no realizadas"
          icon={FileBarChart}
          tone="rose"
        />
        <KpiCard
          label="% Cancelación"
          value={formatPercent(reporte.resumen.porcentajeCancelacion)}
          hint="Sobre el total del rango"
          icon={FileBarChart}
          tone="amber"
        />
        <KpiCard
          label="Recetas emitidas"
          value={reporte.resumen.recetasEmitidas}
          hint="En el rango seleccionado"
          icon={FileBarChart}
          tone="teal"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Evolución diaria</CardTitle>
            <CardDescription>
              Citas totales y canceladas por día entre {desde} y {hasta}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reporte.porDia.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No hay citas en este rango de fechas.
              </p>
            ) : (
              <CitasPorDiaChart data={reporte.porDia} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado de citas</CardTitle>
            <CardDescription>Distribución del rango</CardDescription>
          </CardHeader>
          <CardContent>
            <CitasEstadoChart data={reporte.porEstado} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Distribución por especialidad</CardTitle>
          <CardDescription>Volumen de citas en el periodo</CardDescription>
        </CardHeader>
        <CardContent>
          {reporte.porEspecialidad.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Sin datos para graficar.</p>
          ) : (
            <EspecialidadChart data={reporte.porEspecialidad} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detalle de citas</CardTitle>
          <CardDescription>{reporte.detalle.length} citas en el rango seleccionado</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {reporte.detalle.length === 0 ? (
            <p className="px-6 pb-4 text-sm text-muted-foreground">No hay citas para mostrar.</p>
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    <TableHead className="pl-6">Paciente</TableHead>
                    <TableHead>Médico</TableHead>
                    <TableHead>Especialidad</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Hora</TableHead>
                    <TableHead className="pr-6">Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reporte.detalle.map((cita) => (
                    <TableRow key={cita.id}>
                      <TableCell className="pl-6 text-sm font-medium">{cita.pacienteNombre}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{cita.medicoNombre}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{cita.especialidad}</TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {formatDayNumber(cita.fechaHora)} {formatMonth(cita.fechaHora)}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">{formatTime(cita.fechaHora)}</TableCell>
                      <TableCell className="pr-6">
                        <CitaEstadoBadge estado={cita.estado} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

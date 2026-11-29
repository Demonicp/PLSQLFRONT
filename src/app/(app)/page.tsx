import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ClipboardList,
  Pill,
  Stethoscope,
  Users,
} from "lucide-react";
import { getRepository } from "@/lib/data";
import { requireSesionConEntidad } from "@/lib/auth/dal";
import { formatDateLong, formatDayNumber, formatDateTime, formatMonth, formatTime, formatWeekday, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { KpiCard } from "@/components/common/kpi-card";
import { CitaEstadoBadge, StockEstadoBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { CitasEstadoChart, EspecialidadChart } from "@/components/dashboard/charts";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const sesion = await requireSesionConEntidad();
  const repository = getRepository();
  const esGlobal = sesion.rol === "ADMIN" || sesion.rol === "RECEPCION";
  const opciones =
    sesion.rol === "PACIENTE"
      ? { pacienteId: sesion.idEntidad }
      : sesion.rol === "MEDICO"
        ? { medicoId: sesion.idEntidad }
        : undefined;
  const data = await repository.getDashboard(opciones);
  const now = new Date().toISOString();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatDateLong(now)}
        title={esGlobal ? "Buenos días, equipo MediCitas" : `Hola, ${sesion.nombre}`}
        description={
          esGlobal
            ? "Este es el pulso de la clínica hoy: agenda, consultas, recetas y alertas de inventario en un solo vistazo."
            : "Tus citas, recetas y agenda en un solo vistazo."
        }
        actions={
          <>
            {esGlobal ? (
              <ButtonLink href="/agendas" variant="outline">
                <CalendarDays className="size-4" />
                Ver agendas
              </ButtonLink>
            ) : null}
            <ButtonLink href="/citas/nueva">
              <CalendarPlus className="size-4" />
              Nueva cita
            </ButtonLink>
          </>
        }
      />

      {esGlobal && (data.stockCritico > 0 || data.recetasPendientes > 0) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2 sm:items-center">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 sm:mt-0" />
            <p>
              <strong className="font-semibold">{data.stockCritico} medicamentos</strong> en stock crítico y{" "}
              <strong className="font-semibold">{data.recetasPendientes} recetas</strong> por dispensar.
            </p>
          </div>
          <ButtonLink href="/farmacia" variant="link"
            size="sm"
            className="ml-auto h-auto p-0 text-amber-800">
            Revisar farmacia
            <ArrowUpRight className="size-3.5" />
          </ButtonLink>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Citas de hoy"
          value={data.citasHoy}
          hint={`${data.citasCompletadas} completadas · ${data.citasProgramadas} programadas`}
          icon={CalendarClock}
          tone="teal"
        />
        {esGlobal ? (
          <>
            <KpiCard
              label="Pacientes activos"
              value={data.pacientesActivos}
              hint="Con atención en los últimos 12 meses"
              icon={Users}
              tone="blue"
            />
            <KpiCard
              label="Recetas pendientes"
              value={data.recetasPendientes}
              hint="Listas para dispensar en farmacia"
              icon={Pill}
              tone="amber"
            />
            <KpiCard
              label="Stock crítico"
              value={data.stockCritico}
              hint={`${data.medicosActivos} médicos disponibles`}
              icon={AlertTriangle}
              tone="rose"
            />
          </>
        ) : (
          <KpiCard
            label="Recetas pendientes"
            value={data.recetasPendientes}
            hint="Tus recetas pendientes de dispensar"
            icon={Pill}
            tone="amber"
          />
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Citas por especialidad</CardTitle>
              <CardDescription>Distribución de la demanda en el periodo actual</CardDescription>
            </div>
            {esGlobal || sesion.rol === "MEDICO" ? (
              <ButtonLink href="/reportes" variant="ghost" size="sm">
                Ver reportes
                <ArrowUpRight className="size-3.5" />
              </ButtonLink>
            ) : null}
          </CardHeader>
          <CardContent>
            <EspecialidadChart data={data.citasPorEspecialidad} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado de las citas</CardTitle>
            <CardDescription>Programadas, completadas y canceladas</CardDescription>
          </CardHeader>
          <CardContent>
            <CitasEstadoChart data={data.citasPorEstado} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Próximas citas</CardTitle>
              <CardDescription>Agenda de los siguientes días</CardDescription>
            </div>
            <ButtonLink href="/citas" variant="outline" size="sm">
              Ver todas
            </ButtonLink>
          </CardHeader>
          <CardContent className="px-0">
            {data.proximasCitas.length === 0 ? (
              <div className="px-6">
                <EmptyState
                  icon={CalendarDays}
                  title="No hay citas próximas"
                  description="Crea una nueva cita para comenzar a llenar la agenda."
                  action={
                    <ButtonLink href="/citas/nueva" size="sm">
                      <CalendarPlus className="size-4" />
                      Nueva cita
                    </ButtonLink>
                  }
                />
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-6">Paciente</TableHead>
                        <TableHead>Médico</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Hora</TableHead>
                        <TableHead className="pr-6">Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.proximasCitas.slice(0, 6).map((cita) => (
                        <TableRow key={cita.id}>
                          <TableCell className="pl-6">
                            <div className="flex items-center gap-2.5">
                              <Avatar size="sm">
                                <AvatarFallback className="bg-teal-50 text-[0.65rem] font-semibold text-teal-700">
                                  {initials(cita.pacienteNombre)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-sm font-medium">{cita.pacienteNombre}</p>
                                <p className="text-xs text-muted-foreground">{cita.especialidad}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{cita.medicoNombre}</TableCell>
                          <TableCell className="text-sm">
                            <span className="capitalize">{formatWeekday(cita.fechaHora)}</span>{" "}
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
                <div className="space-y-3 px-6 md:hidden">
                  {data.proximasCitas.slice(0, 5).map((cita) => (
                    <div key={cita.id} className="rounded-xl border border-border/70 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium">{cita.pacienteNombre}</p>
                          <p className="text-xs text-muted-foreground">{cita.medicoNombre}</p>
                        </div>
                        <CitaEstadoBadge estado={cita.estado} />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatWeekday(cita.fechaHora)} {formatDayNumber(cita.fechaHora)} de{" "}
                        {formatMonth(cita.fechaHora)} · {formatTime(cita.fechaHora)}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {esGlobal ? (
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Alertas de inventario</CardTitle>
                <CardDescription>Medicamentos por debajo del mínimo</CardDescription>
              </div>
              <ButtonLink href="/farmacia" aria-label="Ver farmacia" variant="ghost" size="icon-sm">
                <ArrowUpRight className="size-4" />
              </ButtonLink>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.alertasStock.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin alertas: el inventario está por encima del mínimo.</p>
              ) : (
                data.alertasStock.slice(0, 4).map((medicamento) => {
                  const percentage =
                    medicamento.stockMinimo > 0
                      ? Math.min(100, Math.round((medicamento.stockDisponible / medicamento.stockMinimo) * 100))
                      : 0;
                  return (
                    <div key={medicamento.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{medicamento.nombre}</p>
                        <StockEstadoBadge estado={medicamento.estadoStock} />
                      </div>
                      <Progress
                        value={percentage}
                        className={medicamento.estadoStock === "AGOTADO" ? "[&>div]:bg-rose-500" : "[&>div]:bg-amber-500"}
                      />
                      <p className="text-xs text-muted-foreground">
                        {medicamento.stockDisponible} disponibles · mínimo {medicamento.stockMinimo}
                      </p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Accesos rápidos</CardTitle>
              <CardDescription>Las tareas más frecuentes del día</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              {(esGlobal
                ? [
                    { href: "/citas/nueva", label: "Agendar cita", icon: CalendarPlus },
                    { href: "/consultas", label: "Registrar consulta", icon: Stethoscope },
                    { href: "/recetas/nueva", label: "Emitir receta", icon: ClipboardList },
                    { href: "/farmacia", label: "Dispensar recetas", icon: Pill },
                  ]
                : sesion.rol === "MEDICO"
                  ? [
                      { href: "/citas/nueva", label: "Agendar cita", icon: CalendarPlus },
                      { href: "/consultas", label: "Registrar consulta", icon: Stethoscope },
                      { href: "/recetas/nueva", label: "Emitir receta", icon: ClipboardList },
                    ]
                  : [{ href: "/citas/nueva", label: "Agendar cita", icon: CalendarPlus }]
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 rounded-xl border border-border/70 px-3 py-2.5 text-sm font-medium transition-colors hover:border-primary/30 hover:bg-primary/5"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    {item.label}
                    <ArrowUpRight className="ml-auto size-3.5 text-muted-foreground" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {esGlobal ? (
      <Card>
        <CardHeader>
          <CardTitle>Actividad reciente</CardTitle>
          <CardDescription>Últimos eventos registrados en auditoría</CardDescription>
        </CardHeader>
        <CardContent>
          {data.actividadReciente.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavía no hay actividad registrada.</p>
          ) : (
            <div className="grid gap-x-8 gap-y-1 md:grid-cols-2">
              {data.actividadReciente.slice(0, 8).map((evento, index) => (
                <div key={evento.id}>
                  <div className="flex items-start gap-3 py-2.5">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Activity className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">
                        <span className="font-medium">{evento.usuarioActor}</span>{" "}
                        <span className="text-muted-foreground">{evento.accion.toLowerCase()}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {evento.detalles} · {formatDateTime(evento.fechaHora)}
                      </p>
                    </div>
                  </div>
                  {index < 7 ? <Separator className="md:hidden" /> : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      ) : null}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, CalendarX2, Clock, DoorOpen, UserRound } from "lucide-react";
import type { Agenda, Medico } from "@/lib/domain/types";
import { finCita } from "@/lib/domain/agenda";
import { dateKey } from "@/lib/format";
import {
  addDaysKey,
  formatDate,
  formatDayNumber,
  formatMonth,
  formatTime,
  formatWeekday,
  todayKey,
} from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ESTADO_AGENDA: Record<Agenda["estado"], { label: string; className: string }> = {
  DISPONIBLE: { label: "Disponible", className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  OCUPADA: { label: "Llena", className: "border-sky-200 bg-sky-50 text-sky-700" },
  BLOQUEADA: { label: "Bloqueada", className: "border-slate-200 bg-slate-50 text-slate-600" },
};

export function AgendasView({ agendas, medicos }: { agendas: Agenda[]; medicos: Medico[] }) {
  const [fecha, setFecha] = useState(todayKey());
  const [medicoId, setMedicoId] = useState("TODOS");

  const dias = useMemo(() => Array.from({ length: 14 }, (_, index) => addDaysKey(todayKey(), index)), []);

  const delDia = useMemo(() => {
    return agendas.filter((agenda) => {
      if (dateKey(agenda.inicio) !== fecha) return false;
      if (medicoId !== "TODOS" && agenda.medicoId !== Number(medicoId)) return false;
      return true;
    });
  }, [agendas, fecha, medicoId]);

  const conCupo = delDia.filter((agenda) => agenda.cupos.length > 0).length;
  const llenas = delDia.filter((agenda) => agenda.estado === "OCUPADA").length;
  const bloqueadas = delDia.filter((agenda) => agenda.estado === "BLOQUEADA").length;
  const cuposLibres = delDia.reduce((sum, agenda) => sum + agenda.cupos.length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agenda médica"
        title="Disponibilidad por día"
        description="Cada bloque muestra la jornada del profesional y las horas libres de 1 h 30 min para agendar."
        actions={
          <ButtonLink href="/citas/nueva">
            <CalendarPlus className="size-4" />
            Agendar cita
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-emerald-200 bg-emerald-50/60">
          <CardContent className="flex items-center gap-3 py-4">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white text-emerald-600 ring-1 ring-emerald-100">
              <DoorOpen className="size-4" />
            </span>
            <div>
              <p className="text-2xl font-semibold leading-none">{conCupo}</p>
              <p className="text-xs text-emerald-700">Bloques con cupo · {cuposLibres} cupos</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-sky-200 bg-sky-50/60">
          <CardContent className="flex items-center gap-3 py-4">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white text-sky-600 ring-1 ring-sky-100">
              <UserRound className="size-4" />
            </span>
            <div>
              <p className="text-2xl font-semibold leading-none">{llenas}</p>
              <p className="text-xs text-sky-700">Bloques llenos</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-slate-50/60">
          <CardContent className="flex items-center gap-3 py-4">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white text-slate-500 ring-1 ring-slate-100">
              <CalendarX2 className="size-4" />
            </span>
            <div>
              <p className="text-2xl font-semibold leading-none">{bloqueadas}</p>
              <p className="text-xs text-slate-600">Bloqueos / vencidos</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Fecha</Label>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {dias.map((day) => {
                const activo = day === fecha;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setFecha(day)}
                    className={cn(
                      "flex min-w-[64px] flex-col items-center rounded-xl border px-2 py-2 transition-colors",
                      activo
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:border-primary/40 hover:bg-primary/5"
                    )}
                  >
                    <span className="text-[0.65rem] font-medium uppercase opacity-80">
                      {formatWeekday(`${day}T12:00:00Z`).slice(0, 3)}
                    </span>
                    <span className="text-base font-semibold leading-tight">
                      {formatDayNumber(`${day}T12:00:00Z`)}
                    </span>
                    <span className="text-[0.6rem] opacity-80">
                      {formatMonth(`${day}T12:00:00Z`).slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-2">
              <Label htmlFor="filtro-medico" className="text-xs uppercase tracking-wide text-muted-foreground">
                Médico
              </Label>
              <Select
                value={medicoId}
                onValueChange={(value) => setMedicoId(value ?? "TODOS")}
                items={{
                  TODOS: "Todos los médicos",
                  ...Object.fromEntries(medicos.map((medico) => [String(medico.id), medico.nombreCompleto])),
                }}
              >
                <SelectTrigger id="filtro-medico" className="w-[230px]">
                  <SelectValue placeholder="Todos los médicos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODOS">Todos los médicos</SelectItem>
                  {medicos.map((medico) => (
                    <SelectItem key={medico.id} value={String(medico.id)}>
                      {medico.nombreCompleto}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fecha-input" className="text-xs uppercase tracking-wide text-muted-foreground">
                O elegir fecha
              </Label>
              <Input
                id="fecha-input"
                type="date"
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
                className="w-[160px]"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="size-4" />
        <span>
          {delDia.length} bloque{delDia.length === 1 ? "" : "s"} el{" "}
          <strong className="font-medium text-foreground">{formatDate(`${fecha}T12:00:00Z`)}</strong>
        </span>
      </div>

      {delDia.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Sin agenda para esa fecha"
          description="No hay bloques configurados para el profesional y la fecha seleccionados."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {delDia.map((agenda) => {
            const estado = ESTADO_AGENDA[agenda.estado];
            return (
              <div
                key={agenda.id}
                className={cn(
                  "soft-ring rounded-2xl border border-border/70 bg-card p-4",
                  agenda.estado !== "DISPONIBLE" && "bg-muted/40"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Clock className="size-3.5" />
                    </span>
                    <div>
                      <p className="text-[0.62rem] uppercase tracking-wide text-muted-foreground">
                        Bloque de atención
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {formatTime(agenda.inicio)} – {formatTime(agenda.fin)}
                      </p>
                      <p className="text-xs text-muted-foreground">{agenda.especialidad}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className={estado.className}>
                    {estado.label}
                  </Badge>
                </div>

                <div className="mt-3 border-t border-border/60 pt-3">
                  <p className="text-sm font-medium">{agenda.medicoNombre}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {agenda.cuposLibres === 0
                      ? "Sin cupos de 1 h 30 min libres"
                      : agenda.cuposLibres === 1
                        ? "1 cupo de 1 h 30 min libre"
                        : `${agenda.cuposLibres} cupos de 1 h 30 min libres`}
                  </p>

                  {agenda.cupos.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {agenda.cupos.map((cupo) => (
                        <ButtonLink
                          key={cupo}
                          href={`/citas/nueva?agendaId=${agenda.id}&inicio=${encodeURIComponent(cupo)}`}
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 px-2 text-[0.7rem] tabular-nums"
                        >
                          <CalendarPlus className="size-3" />
                          {formatTime(cupo)}–{formatTime(finCita(cupo))}
                        </ButtonLink>
                      ))}
                    </div>
                  ) : null}

                  {agenda.citas.length > 0 ? (
                    <div className="mt-3 space-y-1 border-t border-border/60 pt-2 text-xs text-muted-foreground">
                      {agenda.citas.map((cita) => (
                        <p key={cita.id} className="flex items-center gap-1.5">
                          <UserRound className="size-3.5 shrink-0" />
                          <span className="tabular-nums">
                            {formatTime(cita.inicio)}–{formatTime(cita.fin)}
                          </span>
                          <span className="truncate">· {cita.pacienteNombre ?? "Paciente"}</span>
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

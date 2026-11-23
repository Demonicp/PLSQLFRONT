"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, CalendarX2, Clock, DoorOpen, UserRound } from "lucide-react";
import type { Agenda, Medico } from "@/lib/domain/types";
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
  OCUPADA: { label: "Ocupada", className: "border-sky-200 bg-sky-50 text-sky-700" },
  BLOQUEADA: { label: "Bloqueada", className: "border-slate-200 bg-slate-50 text-slate-600" },
};

export function AgendasView({ agendas, medicos }: { agendas: Agenda[]; medicos: Medico[] }) {
  const [fecha, setFecha] = useState(todayKey());
  const [medicoId, setMedicoId] = useState("TODOS");

  const dias = useMemo(() => Array.from({ length: 14 }, (_, index) => addDaysKey(todayKey(), index)), []);

  const delDia = useMemo(() => {
    return agendas.filter((agenda) => {
      if (agenda.inicio.slice(0, 10) !== fecha) return false;
      if (medicoId !== "TODOS" && agenda.medicoId !== Number(medicoId)) return false;
      return true;
    });
  }, [agendas, fecha, medicoId]);

  const disponibles = delDia.filter((agenda) => agenda.disponible).length;
  const ocupadas = delDia.filter((agenda) => agenda.estado === "OCUPADA").length;
  const bloqueadas = delDia.filter((agenda) => agenda.estado === "BLOQUEADA").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agenda médica"
        title="Disponibilidad por día"
        description="Consulta los cupos libres, las citas ocupadas y los bloques de cada profesional."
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
              <p className="text-2xl font-semibold leading-none">{disponibles}</p>
              <p className="text-xs text-emerald-700">Cupos disponibles</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-sky-200 bg-sky-50/60">
          <CardContent className="flex items-center gap-3 py-4">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white text-sky-600 ring-1 ring-sky-100">
              <UserRound className="size-4" />
            </span>
            <div>
              <p className="text-2xl font-semibold leading-none">{ocupadas}</p>
              <p className="text-xs text-sky-700">Horarios ocupados</p>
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
              <p className="text-xs text-slate-600">Bloqueos</p>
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
              <Select value={medicoId} onValueChange={(value) => setMedicoId(value ?? "TODOS")}>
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
          {delDia.length} horario{delDia.length === 1 ? "" : "s"} el{" "}
          <strong className="font-medium text-foreground">{formatDate(`${fecha}T12:00:00Z`)}</strong>
        </span>
      </div>

      {delDia.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Sin agenda para esa fecha"
          description="No hay horarios configurados para el profesional y la fecha seleccionados."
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
                  !agenda.disponible && "bg-muted/40"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Clock className="size-3.5" />
                    </span>
                    <div>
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
                  {agenda.pacienteNombre ? (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <UserRound className="size-3.5" />
                      {agenda.pacienteNombre}
                    </p>
                  ) : agenda.disponible ? (
                    <ButtonLink href="/citas/nueva" size="sm"
                      variant="outline"
                      className="mt-2 h-7 w-full">
                      <CalendarPlus className="size-3.5" />
                      Agendar en este horario
                    </ButtonLink>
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

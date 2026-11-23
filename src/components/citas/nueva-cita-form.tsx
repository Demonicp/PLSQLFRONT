"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Check, Clock, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import type { Agenda, Medico, Paciente } from "@/lib/domain/types";
import { crearCitaAction } from "@/app/actions/citas";
import {
  addDaysKey,
  formatDate,
  formatDayNumber,
  formatMonth,
  formatTime,
  formatWeekday,
  todayKey,
} from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface NuevaCitaFormProps {
  pacientes: Paciente[];
  medicos: Medico[];
  agendas: Agenda[];
}

export function NuevaCitaForm({ pacientes, medicos, agendas }: NuevaCitaFormProps) {
  const router = useRouter();
  const [pacienteId, setPacienteId] = useState("");
  const [medicoId, setMedicoId] = useState("");
  const [fecha, setFecha] = useState(todayKey());
  const [agendaId, setAgendaId] = useState("");
  const [motivo, setMotivo] = useState("");
  const [pending, startTransition] = useTransition();

  const dias = useMemo(
    () => Array.from({ length: 10 }, (_, index) => addDaysKey(todayKey(), index)),
    []
  );

  const agendasFiltradas = useMemo(() => {
    const id = Number(medicoId);
    return agendas.filter((agenda) => {
      if (id && agenda.medicoId !== id) return false;
      if (!agenda.disponible) return false;
      return agenda.inicio.slice(0, 10) === fecha;
    });
  }, [agendas, medicoId, fecha]);

  const agendasDelMedico = useMemo(() => {
    const id = Number(medicoId);
    return id ? agendas.filter((agenda) => agenda.medicoId === id && agenda.disponible) : [];
  }, [agendas, medicoId]);

  const fechasConCupo = useMemo(() => {
    const set = new Set(agendasDelMedico.map((agenda) => agenda.inicio.slice(0, 10)));
    return set;
  }, [agendasDelMedico]);

  const puedeEnviar = Boolean(pacienteId && medicoId && agendaId);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!puedeEnviar) return;
    startTransition(async () => {
      const result = await crearCitaAction({
        pacienteId: Number(pacienteId),
        medicoId: Number(medicoId),
        agendaId: Number(agendaId),
        motivo: motivo.trim() || undefined,
      });
      if (result.ok) {
        toast.success(result.message, { description: "Puedes verla en la lista de citas." });
        router.push("/citas");
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4 text-primary" />
              1. Paciente y profesional
            </CardTitle>
            <CardDescription>Selecciona quién será atendido y por cuál médico.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="paciente">Paciente</Label>
              <Select value={pacienteId} onValueChange={(value) => setPacienteId(value ?? "")}>
                <SelectTrigger id="paciente" className="w-full">
                  <SelectValue placeholder="Buscar paciente…" />
                </SelectTrigger>
                <SelectContent>
                  {pacientes.map((paciente) => (
                    <SelectItem key={paciente.id} value={String(paciente.id)}>
                      {paciente.nombreCompleto}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="medico">Médico</Label>
              <Select
                value={medicoId}
                onValueChange={(value) => {
                  setMedicoId(value ?? "");
                  setAgendaId("");
                }}
              >
                <SelectTrigger id="medico" className="w-full">
                  <SelectValue placeholder="Seleccionar médico…" />
                </SelectTrigger>
                <SelectContent>
                  {medicos.map((medico) => (
                    <SelectItem key={medico.id} value={String(medico.id)}>
                      {medico.nombreCompleto} · {medico.especialidad}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarPlus className="size-4 text-primary" />
              2. Fecha disponible
            </CardTitle>
            <CardDescription>
              {medicoId
                ? "Los días resaltados tienen cupos libres para este profesional."
                : "Elige primero un médico para ver sus días con cupos."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {dias.map((day) => {
                const disponible = fechasConCupo.has(day);
                const activo = day === fecha;
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={!medicoId || !disponible}
                    onClick={() => {
                      setFecha(day);
                      setAgendaId("");
                    }}
                    className={cn(
                      "flex flex-col items-center rounded-xl border px-1 py-2 text-center transition-colors",
                      activo
                        ? "border-primary bg-primary text-primary-foreground"
                        : disponible
                          ? "border-border bg-card hover:border-primary/40 hover:bg-primary/5"
                          : "cursor-not-allowed border-dashed border-border bg-muted/40 text-muted-foreground/60"
                    )}
                  >
                    <span className="text-[0.65rem] font-medium uppercase opacity-80">
                      {formatWeekday(`${day}T12:00:00Z`).slice(0, 3)}
                    </span>
                    <span className="text-lg font-semibold leading-tight">{formatDayNumber(`${day}T12:00:00Z`)}</span>
                    <span className="text-[0.6rem] opacity-80">{formatMonth(`${day}T12:00:00Z`).slice(0, 3)}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              3. Horario
            </CardTitle>
            <CardDescription>
              {agendasFiltradas.length > 0
                ? `${agendasFiltradas.length} horario${agendasFiltradas.length === 1 ? "" : "s"} disponible${agendasFiltradas.length === 1 ? "" : "s"} para el ${formatDate(`${fecha}T12:00:00Z`)}.`
                : "No hay cupos libres para esa combinación."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {agendasFiltradas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                {medicoId
                  ? "Prueba con otra fecha o selecciona un médico diferente."
                  : "Selecciona un paciente y un médico para continuar."}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {agendasFiltradas.map((agenda) => {
                  const activo = agenda.id === Number(agendaId);
                  return (
                    <button
                      key={agenda.id}
                      type="button"
                      onClick={() => setAgendaId(String(agenda.id))}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-medium tabular-nums transition-colors",
                        activo
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card hover:border-primary/40 hover:bg-primary/5"
                      )}
                    >
                      {activo ? <Check className="size-3.5" /> : null}
                      {formatTime(agenda.inicio)}
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="sticky top-28">
          <CardHeader>
            <CardTitle>Resumen de la cita</CardTitle>
            <CardDescription>Verifica los datos antes de confirmar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border/70 bg-muted/40 p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Paciente</span>
                <span className="text-right font-medium">
                  {pacienteId
                    ? pacientes.find((item) => item.id === Number(pacienteId))?.nombreCompleto
                    : "Sin seleccionar"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Médico</span>
                <span className="text-right font-medium">
                  {medicoId
                    ? medicos.find((item) => item.id === Number(medicoId))?.nombreCompleto
                    : "Sin seleccionar"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Fecha</span>
                <span className="text-right font-medium">{formatDate(`${fecha}T12:00:00Z`)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Hora</span>
                <span className="text-right font-medium tabular-nums">
                  {agendaId
                    ? formatTime(agendas.find((item) => item.id === Number(agendaId))?.inicio ?? "")
                    : "Sin seleccionar"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="motivo">Motivo de la consulta (opcional)</Label>
              <Textarea
                id="motivo"
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ej. Dolor de cabeza recurrente desde hace una semana"
              />
            </div>

            <Button type="submit" size="lg" className="w-full gap-2" disabled={!puedeEnviar || pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {pending ? "Agendando…" : "Confirmar cita"}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={() => router.back()}
              disabled={pending}
            >
              <ArrowLeft className="size-4" />
              Volver
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

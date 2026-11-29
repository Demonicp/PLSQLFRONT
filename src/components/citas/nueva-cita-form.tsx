"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Check, Clock, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import type { Agenda, Medico, Paciente, Sesion } from "@/lib/domain/types";
import { finCita } from "@/lib/domain/agenda";
import { crearCitaAction } from "@/app/actions/citas";
import {
  addDaysKey,
  dateKey,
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
  sesion: Sesion;
  preseleccion?: { agendaId?: number; inicio?: string };
}

export function NuevaCitaForm({
  pacientes,
  medicos,
  agendas,
  sesion,
  preseleccion,
}: NuevaCitaFormProps) {
  const router = useRouter();
  const esPaciente = sesion.rol === "PACIENTE";
  const esMedico = sesion.rol === "MEDICO";
  const especialidadFija = medicos.find((medico) => medico.id === sesion.idEntidad)?.especialidad;
  const preAgenda = preseleccion?.agendaId
    ? agendas.find((agenda) => agenda.id === preseleccion.agendaId)
    : undefined;

  const [pacienteId, setPacienteId] = useState(esPaciente ? String(sesion.idEntidad ?? "") : "");
  const [medicoId, setMedicoId] = useState(
    preAgenda ? String(preAgenda.medicoId) : esMedico ? String(sesion.idEntidad ?? "") : ""
  );
  const [fecha, setFecha] = useState(preAgenda ? dateKey(preAgenda.inicio) : todayKey());
  const [agendaId, setAgendaId] = useState(preAgenda ? String(preAgenda.id) : "");
  const [horaInicio, setHoraInicio] = useState(
    preseleccion?.inicio ?? preAgenda?.cupos[0] ?? ""
  );
  const [motivo, setMotivo] = useState("");
  const [pending, startTransition] = useTransition();

  const dias = useMemo(
    () => Array.from({ length: 14 }, (_, index) => addDaysKey(todayKey(), index)),
    []
  );

  const agendasDelMedico = useMemo(() => {
    const id = Number(medicoId);
    return id ? agendas.filter((agenda) => agenda.medicoId === id && agenda.cupos.length > 0) : [];
  }, [agendas, medicoId]);

  const fechasConCupo = useMemo(
    () => new Set(agendasDelMedico.map((agenda) => dateKey(agenda.inicio))),
    [agendasDelMedico]
  );

  const agendasFiltradas = useMemo(
    () => agendasDelMedico.filter((agenda) => dateKey(agenda.inicio) === fecha),
    [agendasDelMedico, fecha]
  );

  const puedeEnviar = Boolean(pacienteId && medicoId && agendaId && horaInicio);

  const pacienteItems = useMemo(
    () => Object.fromEntries(pacientes.map((paciente) => [String(paciente.id), paciente.nombreCompleto])),
    [pacientes]
  );

  const medicoItems = useMemo(
    () =>
      Object.fromEntries(
        medicos.map((medico) => [
          String(medico.id),
          `${medico.nombreCompleto} · ${medico.especialidad}`,
        ])
      ),
    [medicos]
  );

  function seleccionarMedico(value: string | null) {
    const next = value ?? "";
    setMedicoId(next);
    setAgendaId("");
    setHoraInicio("");

    if (!next) return;

    const fechas = agendas
      .filter((agenda) => agenda.medicoId === Number(next) && agenda.cupos.length > 0)
      .map((agenda) => dateKey(agenda.inicio))
      .sort();

    if (fechas.length > 0 && !fechas.includes(fecha)) {
      setFecha(fechas[0]);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!puedeEnviar) return;
    startTransition(async () => {
      const result = await crearCitaAction({
        pacienteId: Number(pacienteId),
        medicoId: Number(medicoId),
        agendaId: Number(agendaId),
        inicio: horaInicio,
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
            {esPaciente ? (
              <div className="space-y-2">
                <Label>Paciente</Label>
                <div className="flex h-8 items-center rounded-lg border border-input bg-muted/40 px-2.5 text-sm">
                  {sesion.nombre}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="paciente">Paciente</Label>
                <Select
                  value={pacienteId}
                  onValueChange={(value) => setPacienteId(value ?? "")}
                  items={pacienteItems}
                >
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
            )}

            {esMedico ? (
              <div className="space-y-2">
                <Label>Médico</Label>
                <div className="flex h-8 items-center rounded-lg border border-input bg-muted/40 px-2.5 text-sm">
                  {sesion.nombre}
                  {especialidadFija ? ` · ${especialidadFija}` : ""}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="medico">Médico</Label>
                <Select
                  value={medicoId}
                  onValueChange={seleccionarMedico}
                  items={medicoItems}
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
            )}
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
                ? "Los días resaltados tienen bloques de atención con cupos de 1 h 30 min libres."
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
                      setHoraInicio("");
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
              3. Bloque y hora de inicio
            </CardTitle>
            <CardDescription>
              {agendasFiltradas.length > 0
                ? `${agendasFiltradas.length} bloque${agendasFiltradas.length === 1 ? "" : "s"} con cupo para el ${formatDate(`${fecha}T12:00:00Z`)}. Cada cita dura 1 hora y media.`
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
              <div className="space-y-3">
                {agendasFiltradas.map((agenda) => (
                  <div key={agenda.id} className="rounded-xl border border-border/70 bg-card p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[0.62rem] uppercase tracking-wide text-muted-foreground">
                          Bloque de atención
                        </p>
                        <p className="text-sm font-medium tabular-nums">
                          {formatTime(agenda.inicio)} – {formatTime(agenda.fin)}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {agenda.cuposLibres === 1
                          ? "1 cupo de 1 h 30 min"
                          : `${agenda.cuposLibres} cupos de 1 h 30 min`}
                      </span>
                    </div>
                    <p className="mt-2 text-[0.62rem] uppercase tracking-wide text-muted-foreground">
                      Horas disponibles
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {agenda.cupos.map((cupo) => {
                        const activo = agenda.id === Number(agendaId) && cupo === horaInicio;
                        return (
                          <button
                            key={cupo}
                            type="button"
                            onClick={() => {
                              setAgendaId(String(agenda.id));
                              setHoraInicio(cupo);
                            }}
                            className={cn(
                              "flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-sm font-medium tabular-nums transition-colors",
                              activo
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background hover:border-primary/40 hover:bg-primary/5"
                            )}
                          >
                            {activo ? <Check className="size-3.5" /> : null}
                            {formatTime(cupo)} – {formatTime(finCita(cupo))}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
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
                  {horaInicio
                    ? `${formatTime(horaInicio)} – ${formatTime(finCita(horaInicio))}`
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

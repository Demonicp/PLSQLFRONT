"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CalendarX2, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Cita, Medico } from "@/lib/domain/types";
import { cancelarCitasAction } from "@/app/actions/citas";
import { formatDate, formatTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function CancelacionMasivaForm({
  medicos,
  citas,
}: {
  medicos: Medico[];
  citas: Cita[];
}) {
  const router = useRouter();
  const [medicoId, setMedicoId] = useState("");
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [motivo, setMotivo] = useState("");
  const [pending, startTransition] = useTransition();

  const afectadas = useMemo(() => {
    if (!medicoId) return [];
    return citas.filter(
      (cita) =>
        cita.medicoId === Number(medicoId) &&
        cita.estado === "PROGRAMADA" &&
        cita.fechaHora.slice(0, 10) === fecha
    );
  }, [citas, medicoId, fecha]);

  const medico = medicos.find((item) => item.id === Number(medicoId)) ?? null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!medicoId) return;
    startTransition(async () => {
      const result = await cancelarCitasAction({
        medicoId: Number(medicoId),
        fecha,
        motivo: motivo.trim() || undefined,
      });
      if (result.ok) {
        toast.success(result.message, { description: "Los horarios volvieron a quedar disponibles." });
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <p>
            Esta acción cancela <strong>todas las citas programadas</strong> de un médico en una fecha
            específica. Las citas completadas y ya canceladas no se ven afectadas.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarX2 className="size-4 text-primary" />
              Alcance de la cancelación
            </CardTitle>
            <CardDescription>Selecciona el profesional y la fecha objetivo.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="medico-masivo">Médico</Label>
              <Select
                value={medicoId}
                onValueChange={(value) => setMedicoId(value ?? "")}
                items={Object.fromEntries(
                  medicos.map((item) => [String(item.id), `${item.nombreCompleto} · ${item.especialidad}`])
                )}
              >
                <SelectTrigger id="medico-masivo" className="w-full">
                  <SelectValue placeholder="Selecciona un médico…" />
                </SelectTrigger>
                <SelectContent>
                  {medicos.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.nombreCompleto} · {item.especialidad}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fecha-masiva">Fecha</Label>
              <Input
                id="fecha-masiva"
                type="date"
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
                className="w-full"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="motivo-masivo">Motivo (opcional)</Label>
              <Textarea
                id="motivo-masivo"
                rows={3}
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                maxLength={300}
                placeholder="Ej. Jornada de capacitación del equipo médico"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Citas que serán canceladas</CardTitle>
            <CardDescription>
              {medico ? `${medico.nombreCompleto} · ${formatDate(`${fecha}T12:00:00Z`)}` : "Selecciona un médico y una fecha."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {afectadas.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay citas programadas para esa combinación.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {afectadas.map((cita) => (
                  <li key={cita.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{cita.pacienteNombre}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        #{cita.id} · {cita.especialidad}
                        {cita.motivo ? ` · ${cita.motivo}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                      {formatTime(cita.fechaHora)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="sticky top-28">
          <CardHeader>
            <CardTitle>Confirmar operación</CardTitle>
            <CardDescription>Se cancelarán {afectadas.length} cita{afectadas.length === 1 ? "" : "s"}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              <p className="font-medium">
                {afectadas.length} cita{afectadas.length === 1 ? "" : "s"} programada
                {afectadas.length === 1 ? "" : "s"}
              </p>
              <p className="mt-1 text-xs">Los horarios quedarán liberados en la agenda.</p>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full gap-2"
              disabled={!medicoId || afectadas.length === 0 || pending}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {pending ? "Cancelando…" : `Cancelar ${afectadas.length} cita${afectadas.length === 1 ? "" : "s"}`}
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

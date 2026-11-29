"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ClipboardPlus, Loader2, Stethoscope, UserRound } from "lucide-react";
import { toast } from "sonner";
import type { Cita } from "@/lib/domain/types";
import { registrarConsultaAction } from "@/app/actions/consultas";
import { formatDayNumber, formatMonth, formatTime, formatWeekday } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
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

export function NuevaConsultaForm({
  citas,
  citaInicial,
}: {
  citas: Cita[];
  citaInicial: number | null;
}) {
  const router = useRouter();
  const [citaId, setCitaId] = useState(
    citaInicial && citas.some((cita) => cita.id === citaInicial) ? String(citaInicial) : ""
  );
  const [diagnostico, setDiagnostico] = useState("");
  const [motivo, setMotivo] = useState("");
  const [notas, setNotas] = useState("");
  const [touched, setTouched] = useState(false);
  const [pending, startTransition] = useTransition();

  const cita = useMemo(
    () => citas.find((item) => item.id === Number(citaId)) ?? null,
    [citas, citaId]
  );

  const diagnosticoInvalido = touched && diagnostico.trim().length < 3;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (!cita || diagnostico.trim().length < 3) return;
    startTransition(async () => {
      const result = await registrarConsultaAction({
        citaId: cita.id,
        diagnostico: diagnostico.trim(),
        notas: notas.trim() || undefined,
        motivoConsulta: motivo.trim() || undefined,
      });
      if (result.ok) {
        toast.success(result.message);
        if (result.id) router.push(`/historias/${result.id}`);
        else router.push("/historias");
      } else {
        toast.error(result.message);
      }
    });
  }

  if (citas.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Check className="size-6" />
          </span>
          <div>
            <p className="font-medium">No hay citas pendientes de atención</p>
            <p className="text-sm text-muted-foreground">
              Todas las citas programadas ya fueron atendidas o canceladas.
            </p>
          </div>
          <ButtonLink href="/citas" variant="outline">
            Ver todas las citas
          </ButtonLink>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4 text-primary" />
              1. Cita a atender
            </CardTitle>
            <CardDescription>
              Solo aparecen las citas en estado Programada. Al confirmar, la cita pasa a Completada.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={citaId}
              onValueChange={(value) => setCitaId(value ?? "")}
              items={Object.fromEntries(
                citas.map((item) => [
                  String(item.id),
                  `${item.pacienteNombre} · ${item.medicoNombre} · ${formatDayNumber(item.fechaHora)} ${formatMonth(item.fechaHora)} ${formatTime(item.fechaHora)}`,
                ])
              )}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una cita pendiente…" />
              </SelectTrigger>
              <SelectContent>
                {citas.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.pacienteNombre} · {item.medicoNombre} ·{" "}
                    {formatDayNumber(item.fechaHora)} {formatMonth(item.fechaHora)}{" "}
                    {formatTime(item.fechaHora)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="size-4 text-primary" />
              2. Atención médica
            </CardTitle>
            <CardDescription>Registra el motivo, el diagnóstico y las notas de la consulta.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="motivo-consulta">Motivo de consulta</Label>
              <Textarea
                id="motivo-consulta"
                value={motivo}
                onChange={(event) => setMotivo(event.target.value)}
                rows={2}
                maxLength={300}
                placeholder="Ej. Dolor de cabeza recurrente desde hace una semana"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="diagnostico">
                Diagnóstico <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="diagnostico"
                value={diagnostico}
                onChange={(event) => setDiagnostico(event.target.value)}
                onBlur={() => setTouched(true)}
                rows={3}
                maxLength={1000}
                aria-invalid={diagnosticoInvalido}
                placeholder="Ej. Cefalea tensional leve, sin signos de alarma"
                className={diagnosticoInvalido ? "border-destructive focus-visible:border-destructive" : ""}
              />
              {diagnosticoInvalido ? (
                <p className="text-xs text-destructive">El diagnóstico es obligatorio (mínimo 3 caracteres).</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notas">Notas médicas / indicaciones</Label>
              <Textarea
                id="notas"
                value={notas}
                onChange={(event) => setNotas(event.target.value)}
                rows={5}
                maxLength={4000}
                placeholder="Ej. Se recomienda hidratación y control de síntomas. Control en 7 días."
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="sticky top-28">
          <CardHeader>
            <CardTitle>Resumen de la atención</CardTitle>
            <CardDescription>Verifica antes de registrar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border/70 bg-muted/40 p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Paciente</span>
                <span className="text-right font-medium">{cita?.pacienteNombre ?? "Sin seleccionar"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Médico</span>
                <span className="text-right font-medium">{cita?.medicoNombre ?? "Sin seleccionar"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Especialidad</span>
                <span className="text-right font-medium">{cita?.especialidad ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Fecha</span>
                <span className="text-right font-medium tabular-nums">
                  {cita
                    ? `${formatWeekday(cita.fechaHora)} ${formatDayNumber(cita.fechaHora)} · ${formatTime(cita.fechaHora)}`
                    : "—"}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full gap-2"
              disabled={pending || !cita}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ClipboardPlus className="size-4" />}
              {pending ? "Registrando…" : "Registrar consulta"}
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

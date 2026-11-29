"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ClipboardPlus, Loader2, Pill, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Historia, Medicamento } from "@/lib/domain/types";
import { crearRecetaAction } from "@/app/actions/recetas";
import { formatDate } from "@/lib/format";
import { StockEstadoBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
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

interface ItemForm {
  key: number;
  medicamentoId: string;
  cantidad: string;
  indicaciones: string;
}

export function NuevaRecetaForm({
  historias,
  medicamentos,
  historiaInicial,
}: {
  historias: Historia[];
  medicamentos: Medicamento[];
  historiaInicial: number | null;
}) {
  const router = useRouter();
  const disponibles = useMemo(() => historias.filter((historia) => !historia.recetaId), [historias]);

  const [historiaId, setHistoriaId] = useState(
    historiaInicial && disponibles.some((item) => item.id === historiaInicial)
      ? String(historiaInicial)
      : ""
  );
  const [items, setItems] = useState<ItemForm[]>([
    { key: 1, medicamentoId: "", cantidad: "1", indicaciones: "" },
  ]);
  const [touched, setTouched] = useState(false);
  const [pending, startTransition] = useTransition();

  const historia = useMemo(
    () => disponibles.find((item) => item.id === Number(historiaId)) ?? null,
    [disponibles, historiaId]
  );

  const totalUnidades = items.reduce((sum, item) => sum + (Number(item.cantidad) || 0), 0);

  const validos =
    items.length > 0 &&
    items.every((item) => item.medicamentoId && Number(item.cantidad) > 0);

  function updateItem(key: number, patch: Partial<ItemForm>) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (!historia || !validos) return;
    startTransition(async () => {
      const result = await crearRecetaAction({
        historiaId: historia.id,
        items: items.map((item) => ({
          medicamentoId: Number(item.medicamentoId),
          cantidad: Number(item.cantidad),
          indicaciones: item.indicaciones.trim() || undefined,
        })),
      });
      if (result.ok) {
        toast.success(result.message);
        if (result.id) router.push(`/recetas/${result.id}`);
        else router.push("/recetas");
      } else {
        toast.error(result.message);
      }
    });
  }

  if (disponibles.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <Pill className="size-6" />
          </span>
          <div>
            <p className="font-medium">No hay historias pendientes de receta</p>
            <p className="text-sm text-muted-foreground">
              Primero registra una consulta y luego emite su prescripción.
            </p>
          </div>
          <ButtonLink href="/consultas/nueva" variant="outline">
            Registrar consulta
          </ButtonLink>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardPlus className="size-4 text-primary" />
              1. Atención asociada
            </CardTitle>
            <CardDescription>
              Selecciona la historia clínica sin receta a la que pertenece esta prescripción.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={historiaId}
              onValueChange={(value) => setHistoriaId(value ?? "")}
              items={Object.fromEntries(
                disponibles.map((item) => [
                  String(item.id),
                  `#${item.id} · ${item.pacienteNombre} · ${formatDate(item.fechaAtencion)}`,
                ])
              )}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una historia clínica…" />
              </SelectTrigger>
              <SelectContent>
                {disponibles.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    #{item.id} · {item.pacienteNombre} · {formatDate(item.fechaAtencion)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {historia ? (
              <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-3 text-sm">
                <p>
                  <span className="text-muted-foreground">Paciente:</span>{" "}
                  <strong>{historia.pacienteNombre}</strong>
                </p>
                <p className="mt-1">
                  <span className="text-muted-foreground">Diagnóstico:</span> {historia.diagnostico}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {historia.medicoNombre} · {historia.especialidad}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Pill className="size-4 text-primary" />
                2. Medicamentos
              </CardTitle>
              <CardDescription>
                Agrega los medicamentos con su cantidad e indicaciones de uso.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setItems((current) => [
                  ...current,
                  {
                    key: Math.max(0, ...current.map((item) => item.key)) + 1,
                    medicamentoId: "",
                    cantidad: "1",
                    indicaciones: "",
                  },
                ])
              }
            >
              <Plus className="size-3.5" />
              Agregar
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map((item, index) => {
              const medicamento = medicamentos.find(
                (candidate) => candidate.id === Number(item.medicamentoId)
              );
              return (
                <div key={item.key} className="rounded-2xl border border-border/70 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Medicamento {index + 1}
                    </span>
                    {items.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Quitar medicamento"
                        onClick={() =>
                          setItems((current) => current.filter((candidate) => candidate.key !== item.key))
                        }
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    ) : null}
                  </div>

                  <div className="grid gap-3 md:grid-cols-[1fr_120px]">
                    <div className="space-y-2">
                      <Label>Medicamento</Label>
                      <Select
                        value={item.medicamentoId}
                        onValueChange={(value) => updateItem(item.key, { medicamentoId: value ?? "" })}
                        items={Object.fromEntries(
                          medicamentos.map((medicamentoItem) => [
                            String(medicamentoItem.id),
                            `${medicamentoItem.nombre} · ${medicamentoItem.presentacion}`,
                          ])
                        )}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Buscar medicamento…" />
                        </SelectTrigger>
                        <SelectContent>
                          {medicamentos.map((medicamentoItem) => (
                            <SelectItem key={medicamentoItem.id} value={String(medicamentoItem.id)}>
                              {medicamentoItem.nombre} · {medicamentoItem.presentacion}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {medicamento ? (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <StockEstadoBadge estado={medicamento.estadoStock} />
                          <span>
                            Stock disponible: <strong>{medicamento.stockDisponible}</strong>
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      <Label>Cantidad</Label>
                      <Input
                        type="number"
                        min={1}
                        value={item.cantidad}
                        onChange={(event) => updateItem(item.key, { cantidad: event.target.value })}
                      />
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <Label>Indicaciones de uso</Label>
                    <Textarea
                      rows={2}
                      value={item.indicaciones}
                      onChange={(event) => updateItem(item.key, { indicaciones: event.target.value })}
                      placeholder="Ej. Una tableta cada 8 horas después de los alimentos"
                    />
                  </div>
                </div>
              );
            })}
            {touched && !validos ? (
              <p className="text-xs text-destructive">
                Selecciona un medicamento y una cantidad válida en cada fila.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="sticky top-28">
          <CardHeader>
            <CardTitle>Resumen de la receta</CardTitle>
            <CardDescription>Verifica antes de emitir.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border/70 bg-muted/40 p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Paciente</span>
                <span className="text-right font-medium">{historia?.pacienteNombre ?? "Sin seleccionar"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Médico</span>
                <span className="text-right font-medium">{historia?.medicoNombre ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Medicamentos</span>
                <span className="text-right font-medium">{items.length}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Unidades totales</span>
                <span className="text-right font-medium tabular-nums">{totalUnidades}</span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full gap-2"
              disabled={pending || !historia || !validos}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {pending ? "Emitiendo…" : "Emitir receta"}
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

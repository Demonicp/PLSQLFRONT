"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardPlus, Pill } from "lucide-react";
import type { Paciente, Receta, RecetaEstado } from "@/lib/domain/types";
import { RECETA_ESTADO_LABEL } from "@/lib/domain/estados";
import { formatDayNumber, formatMonth, formatTime, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { RecetaEstadoBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ESTADOS: RecetaEstado[] = ["PENDIENTE", "PARCIAL", "DISPENSADA", "ANULADA"];

export function RecetasView({
  recetas,
  pacientes,
  puedeEmitir,
}: {
  recetas: Receta[];
  pacientes: Paciente[];
  puedeEmitir: boolean;
}) {
  const [estado, setEstado] = useState("TODOS");
  const [pacienteId, setPacienteId] = useState("TODOS");

  const filtradas = useMemo(
    () =>
      recetas.filter((receta) => {
        if (estado !== "TODOS" && receta.estado !== estado) return false;
        if (pacienteId !== "TODOS" && receta.pacienteId !== Number(pacienteId)) return false;
        return true;
      }),
    [recetas, estado, pacienteId]
  );

  const columns: ColumnDef<Receta, unknown>[] = [
    {
      accessorKey: "id",
      header: "Receta",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Pill className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium tabular-nums">#{row.original.id}</p>
            <p className="text-xs text-muted-foreground">
              {row.original.items.length} medicamento{row.original.items.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "pacienteNombre",
      header: "Paciente",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-sky-50 text-[0.65rem] font-semibold text-sky-700">
              {initials(row.original.pacienteNombre)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.pacienteNombre}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.especialidad}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "medicoNombre",
      header: "Prescriptor",
      cell: ({ row }) => <p className="text-sm">{row.original.medicoNombre}</p>,
    },
    {
      accessorKey: "fechaEmision",
      header: "Emitida",
      cell: ({ row }) => (
        <div className="text-sm tabular-nums">
          <p>
            {formatDayNumber(row.original.fechaEmision)} {formatMonth(row.original.fechaEmision)}
          </p>
          <p className="text-xs text-muted-foreground">{formatTime(row.original.fechaEmision)}</p>
        </div>
      ),
    },
    {
      accessorKey: "estado",
      header: "Estado",
      cell: ({ row }) => <RecetaEstadoBadge estado={row.original.estado} />,
    },
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <ButtonLink href={`/recetas/${row.original.id}`} size="sm" variant="outline">
            Ver detalle
          </ButtonLink>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prescripciones"
        title="Recetas médicas"
        description="Emite, revisa y da seguimiento a las recetas de los pacientes."
        actions={
          puedeEmitir ? (
            <ButtonLink href="/recetas/nueva">
              <ClipboardPlus className="size-4" />
              Nueva receta
            </ButtonLink>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={filtradas}
        searchPlaceholder="Buscar por paciente, médico o medicamento…"
        emptyMessage="No hay recetas que coincidan con los filtros."
        toolbar={
          <>
            <Select
              value={estado}
              onValueChange={(value) => setEstado(value ?? "TODOS")}
              items={{
                TODOS: "Todos los estados",
                ...Object.fromEntries(ESTADOS.map((item) => [item, RECETA_ESTADO_LABEL[item]])),
              }}
            >
              <SelectTrigger size="sm" className="w-[160px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos los estados</SelectItem>
                {ESTADOS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {RECETA_ESTADO_LABEL[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={pacienteId}
              onValueChange={(value) => setPacienteId(value ?? "TODOS")}
              items={{
                TODOS: "Todos los pacientes",
                ...Object.fromEntries(pacientes.map((paciente) => [String(paciente.id), paciente.nombreCompleto])),
              }}
            >
              <SelectTrigger size="sm" className="w-[200px]">
                <SelectValue placeholder="Paciente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos los pacientes</SelectItem>
                {pacientes.map((paciente) => (
                  <SelectItem key={paciente.id} value={String(paciente.id)}>
                    {paciente.nombreCompleto}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />
    </div>
  );
}

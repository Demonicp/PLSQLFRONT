"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardList, Pill, UserRound } from "lucide-react";
import type { Historia, Medico, Paciente } from "@/lib/domain/types";
import { formatDayNumber, formatMonth, formatTime, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { RecetaEstadoBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button-link";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function HistoriasView({
  historias,
  pacientes,
  medicos,
}: {
  historias: Historia[];
  pacientes: Paciente[];
  medicos: Medico[];
}) {
  const [pacienteId, setPacienteId] = useState("TODOS");
  const [medicoId, setMedicoId] = useState("TODOS");

  const filtradas = useMemo(
    () =>
      historias.filter((historia) => {
        if (pacienteId !== "TODOS" && historia.pacienteId !== Number(pacienteId)) return false;
        if (medicoId !== "TODOS" && historia.medicoId !== Number(medicoId)) return false;
        return true;
      }),
    [historias, pacienteId, medicoId]
  );

  const columns: ColumnDef<Historia, unknown>[] = [
    {
      accessorKey: "pacienteNombre",
      header: "Paciente",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-teal-50 text-[0.65rem] font-semibold text-teal-700">
              {initials(row.original.pacienteNombre)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.pacienteNombre}</p>
            <p className="truncate text-xs text-muted-foreground">#{row.original.id}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "fechaAtencion",
      header: "Fecha de atención",
      cell: ({ row }) => (
        <div className="text-sm tabular-nums">
          <p>
            {formatDayNumber(row.original.fechaAtencion)} {formatMonth(row.original.fechaAtencion)}
          </p>
          <p className="text-xs text-muted-foreground">{formatTime(row.original.fechaAtencion)}</p>
        </div>
      ),
    },
    {
      accessorKey: "medicoNombre",
      header: "Profesional",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate text-sm">{row.original.medicoNombre}</p>
          <p className="truncate text-xs text-muted-foreground">{row.original.especialidad}</p>
        </div>
      ),
    },
    {
      accessorKey: "diagnostico",
      header: "Diagnóstico",
      cell: ({ row }) => (
        <p className="max-w-[260px] truncate text-sm text-muted-foreground">
          {row.original.diagnostico}
        </p>
      ),
    },
    {
      id: "receta",
      header: "Receta",
      cell: ({ row }) =>
        row.original.recetaEstado ? (
          <RecetaEstadoBadge estado={row.original.recetaEstado} />
        ) : (
          <Badge variant="outline" className="border-dashed text-muted-foreground">
            Sin receta
          </Badge>
        ),
    },
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1.5">
          <ButtonLink href={`/historias/${row.original.id}`} size="sm" variant="outline">
            <ClipboardList className="size-3.5" />
            Ver
          </ButtonLink>
          {!row.original.recetaId ? (
            <ButtonLink href={`/recetas/nueva?historiaId=${row.original.id}`} size="sm">
              <Pill className="size-3.5" />
              Receta
            </ButtonLink>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Historia clínica"
        title="Historias clínicas"
        description="Consulta las atenciones registradas, sus diagnósticos y las recetas asociadas."
        actions={
          <ButtonLink href="/consultas/nueva" variant="outline">
            <UserRound className="size-4" />
            Nueva consulta
          </ButtonLink>
        }
      />

      <DataTable
        columns={columns}
        data={filtradas}
        searchPlaceholder="Buscar por paciente, diagnóstico o notas…"
        emptyMessage="No hay historias clínicas que coincidan con los filtros."
        toolbar={
          <>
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

            <Select
              value={medicoId}
              onValueChange={(value) => setMedicoId(value ?? "TODOS")}
              items={{
                TODOS: "Todos los médicos",
                ...Object.fromEntries(medicos.map((medico) => [String(medico.id), medico.nombreCompleto])),
              }}
            >
              <SelectTrigger size="sm" className="w-[200px]">
                <SelectValue placeholder="Médico" />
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
          </>
        }
      />
    </div>
  );
}

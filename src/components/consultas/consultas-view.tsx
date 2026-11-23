"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardPlus, Stethoscope } from "lucide-react";
import type { Cita } from "@/lib/domain/types";
import { formatDayNumber, formatMonth, formatTime, formatWeekday, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button-link";

export function ConsultasView({ citas }: { citas: Cita[] }) {
  const columns: ColumnDef<Cita, unknown>[] = [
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
      header: "Médico asignado",
      cell: ({ row }) => <p className="text-sm">{row.original.medicoNombre}</p>,
    },
    {
      accessorKey: "fechaHora",
      header: "Fecha y hora",
      cell: ({ row }) => (
        <div className="text-sm">
          <p className="capitalize">
            {formatWeekday(row.original.fechaHora)} {formatDayNumber(row.original.fechaHora)} de{" "}
            {formatMonth(row.original.fechaHora)}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">{formatTime(row.original.fechaHora)}</p>
        </div>
      ),
    },
    {
      accessorKey: "motivo",
      header: "Motivo",
      cell: ({ row }) => (
        <p className="max-w-[220px] truncate text-sm text-muted-foreground">
          {row.original.motivo ?? "Sin motivo registrado"}
        </p>
      ),
    },
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <ButtonLink href={`/consultas/nueva?citaId=${row.original.id}`} size="sm"
            variant="outline">
            <Stethoscope className="size-3.5" />
            Registrar
          </ButtonLink>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Atención clínica"
        title="Consultas por registrar"
        description="Citas en estado Programada listas para ser atendidas. Al registrar la consulta se completa la cita y se crea la historia clínica."
        actions={
          <ButtonLink href="/consultas/nueva">
            <ClipboardPlus className="size-4" />
            Nueva consulta
          </ButtonLink>
        }
      />

      <DataTable
        columns={columns}
        data={citas}
        searchPlaceholder="Buscar por paciente, médico, especialidad o motivo…"
        emptyMessage="No hay citas pendientes de atención. ¡La agenda está al día!"
      />
    </div>
  );
}

"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { BadgeCheck, Mail, Phone, Stethoscope, UserRound } from "lucide-react";
import type { Medico } from "@/lib/domain/types";
import { initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export function MedicosView({ medicos }: { medicos: Medico[] }) {
  const columns: ColumnDef<Medico, unknown>[] = [
    {
      accessorKey: "nombreCompleto",
      header: "Profesional",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-sky-50 text-[0.65rem] font-semibold text-sky-700">
              {initials(row.original.nombreCompleto)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.nombreCompleto}</p>
            <p className="truncate text-xs text-muted-foreground">#{row.original.id}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "especialidad",
      header: "Especialidad",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5 text-sm">
          <Stethoscope className="size-3.5 text-primary" />
          {row.original.especialidad}
        </div>
      ),
    },
    {
      accessorKey: "tarjetaProfesional",
      header: "Tarjeta profesional",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5 text-sm tabular-nums">
          <BadgeCheck className="size-3.5 text-emerald-600" />
          {row.original.tarjetaProfesional}
        </div>
      ),
    },
    {
      accessorKey: "correo",
      header: "Contacto",
      cell: ({ row }) => (
        <div className="min-w-0 space-y-0.5 text-sm">
          <p className="flex items-center gap-1.5 truncate text-muted-foreground">
            <Mail className="size-3.5 shrink-0" />
            {row.original.correo}
          </p>
          <p className="flex items-center gap-1.5 truncate text-muted-foreground">
            <Phone className="size-3.5 shrink-0" />
            {row.original.telefono}
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Equipo médico"
        title="Médicos"
        description="Profesionales disponibles, su especialidad y datos de contacto."
        actions={
          <Badge variant="outline" className="h-8 gap-1.5 px-3 text-xs">
            <UserRound className="size-3.5" />
            {medicos.length} médicos
          </Badge>
        }
      />

      <DataTable
        columns={columns}
        data={medicos}
        searchPlaceholder="Buscar por nombre, especialidad o tarjeta…"
        emptyMessage="No hay médicos registrados."
      />
    </div>
  );
}

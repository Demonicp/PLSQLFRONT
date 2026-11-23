"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Mail, Phone, UserRound } from "lucide-react";
import type { Paciente } from "@/lib/domain/types";
import { ageFromDate, formatDate, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export function PacientesView({ pacientes }: { pacientes: Paciente[] }) {
  const columns: ColumnDef<Paciente, unknown>[] = [
    {
      accessorKey: "nombreCompleto",
      header: "Paciente",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-teal-50 text-[0.65rem] font-semibold text-teal-700">
              {initials(row.original.nombreCompleto)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.nombreCompleto}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.genero} · {row.original.grupoSanguineo || "Sin grupo registrado"}
            </p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "fechaNacimiento",
      header: "Edad",
      cell: ({ row }) => (
        <div className="text-sm">
          <p className="tabular-nums">{ageFromDate(row.original.fechaNacimiento)} años</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatDate(row.original.fechaNacimiento)}
          </p>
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
    {
      id: "id",
      header: "Ficha",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="text-[0.65rem]">
            #{row.original.id}
          </Badge>
          <Badge variant="outline" className="border-sky-200 bg-sky-50 text-[0.65rem] text-sky-700">
            {row.original.grupoSanguineo || "N/D"}
          </Badge>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directorio"
        title="Pacientes"
        description="Listado general de pacientes registrados en la clínica con su información de contacto."
        actions={
          <Badge variant="outline" className="h-8 gap-1.5 px-3 text-xs">
            <UserRound className="size-3.5" />
            {pacientes.length} pacientes
          </Badge>
        }
      />

      <DataTable
        columns={columns}
        data={pacientes}
        searchPlaceholder="Buscar por nombre, correo o teléfono…"
        emptyMessage="No hay pacientes registrados."
      />
    </div>
  );
}

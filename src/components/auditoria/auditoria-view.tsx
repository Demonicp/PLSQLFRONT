"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { History, ScrollText } from "lucide-react";
import type { Auditoria } from "@/lib/domain/types";
import { formatDateTime, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function AuditoriaView({ registros }: { registros: Auditoria[] }) {
  const columns: ColumnDef<Auditoria, unknown>[] = [
    {
      accessorKey: "fechaHora",
      header: "Fecha y hora",
      cell: ({ row }) => (
        <p className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">
          {formatDateTime(row.original.fechaHora)}
        </p>
      ),
    },
    {
      accessorKey: "usuarioActor",
      header: "Usuario",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-muted text-[0.65rem] font-semibold">
              {initials(row.original.usuarioActor)}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium">{row.original.usuarioActor}</span>
        </div>
      ),
    },
    {
      accessorKey: "accion",
      header: "Acción",
      cell: ({ row }) => (
        <Badge
          variant="outline"
          className={
            row.original.accion.includes("CANCEL")
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : row.original.accion.includes("CREAR") || row.original.accion.includes("REGISTRAR")
                ? "border-teal-200 bg-teal-50 text-teal-700"
                : "border-sky-200 bg-sky-50 text-sky-700"
          }
        >
          {row.original.accion}
        </Badge>
      ),
    },
    {
      accessorKey: "tablaAfectada",
      header: "Tabla",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">{row.original.tablaAfectada}</span>
      ),
    },
    {
      accessorKey: "detalles",
      header: "Detalles",
      cell: ({ row }) => (
        <p className="max-w-[360px] truncate font-mono text-xs text-muted-foreground">
          {row.original.detalles}
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trazabilidad"
        title="Auditoría"
        description="Registro histórico de cada acción realizada sobre las tablas del sistema."
        actions={
          <Badge variant="outline" className="h-8 gap-1.5 px-3 text-xs">
            <History className="size-3.5" />
            {registros.length} eventos
          </Badge>
        }
      />

      <DataTable
        columns={columns}
        data={registros}
        searchPlaceholder="Buscar por usuario, acción, tabla o detalle…"
        emptyMessage="No hay eventos de auditoría registrados."
        pageSize={12}
      />

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ScrollText className="size-3.5" />
        En modo Oracle esta información proviene de la tabla LOG_AUDITORIA generada por los triggers del
        proyecto PL/SQL.
      </p>
    </div>
  );
}

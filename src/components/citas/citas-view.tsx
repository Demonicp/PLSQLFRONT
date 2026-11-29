"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { CalendarPlus, MoreHorizontal, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import type { Cita, CitaEstado, Medico } from "@/lib/domain/types";
import { CITA_ESTADO_LABEL } from "@/lib/domain/estados";
import { cancelarCitaAction } from "@/app/actions/citas";
import { formatDayNumber, formatMonth, formatTime, formatWeekday, initials } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { CitaEstadoBadge } from "@/components/common/status-badge";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { DataTable } from "@/components/common/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ESTADOS: CitaEstado[] = ["PROGRAMADA", "COMPLETADA", "CANCELADA"];

export function CitasView({ citas, medicos }: { citas: Cita[]; medicos: Medico[] }) {
  const [estado, setEstado] = useState<string>("TODOS");
  const [medicoId, setMedicoId] = useState<string>("TODOS");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [target, setTarget] = useState<Cita | null>(null);
  const [motivo, setMotivo] = useState("");
  const [pending, startTransition] = useTransition();

  const filtradas = useMemo(() => {
    return citas.filter((cita) => {
      if (estado !== "TODOS" && cita.estado !== estado) return false;
      if (medicoId !== "TODOS" && cita.medicoId !== Number(medicoId)) return false;
      const key = cita.fechaHora.slice(0, 10);
      if (desde && key < desde) return false;
      if (hasta && key > hasta) return false;
      return true;
    });
  }, [citas, estado, medicoId, desde, hasta]);

  const columns: ColumnDef<Cita, unknown>[] = [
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
            <p className="truncate text-xs text-muted-foreground">{row.original.pacienteTelefono ?? "—"}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "medicoNombre",
      header: "Médico",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate text-sm">{row.original.medicoNombre}</p>
          <p className="truncate text-xs text-muted-foreground">{row.original.especialidad}</p>
        </div>
      ),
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
      accessorKey: "estado",
      header: "Estado",
      cell: ({ row }) => <CitaEstadoBadge estado={row.original.estado} />,
    },
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" aria-label="Acciones de la cita" />}
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {row.original.historiaId ? (
                <DropdownMenuItem render={<Link href={`/historias/${row.original.historiaId}`} />}>
                  Ver historia clínica
                </DropdownMenuItem>
              ) : null}
              {row.original.estado === "PROGRAMADA" ? (
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => {
                    setTarget(row.original);
                    setMotivo("");
                  }}
                >
                  <XCircle className="size-4" />
                  Cancelar cita
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  function handleCancel() {
    if (!target) return;
    startTransition(async () => {
      const result = await cancelarCitaAction({ citaId: target.id, motivo: motivo.trim() || undefined });
      if (result.ok) {
        toast.success(result.message);
        setTarget(null);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gestión de citas"
        title="Citas médicas"
        description="Consulta, filtra y cancela las citas de todos los pacientes y profesionales."
        actions={
          <ButtonLink href="/citas/nueva">
            <CalendarPlus className="size-4" />
            Nueva cita
          </ButtonLink>
        }
      />

      <DataTable
        columns={columns}
        data={filtradas}
        searchPlaceholder="Buscar por paciente, médico, especialidad o motivo…"
        emptyMessage="No hay citas que coincidan con los filtros seleccionados."
        toolbar={
          <>
            <Select
              value={estado}
              onValueChange={(value) => setEstado(value ?? "TODOS")}
              items={{
                TODOS: "Todos los estados",
                ...Object.fromEntries(ESTADOS.map((item) => [item, CITA_ESTADO_LABEL[item]])),
              }}
            >
              <SelectTrigger size="sm" className="w-[150px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos los estados</SelectItem>
                {ESTADOS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {CITA_ESTADO_LABEL[item]}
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
              <SelectTrigger size="sm" className="w-[190px]">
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

            <Input
              type="date"
              value={desde}
              onChange={(event) => setDesde(event.target.value)}
              className="h-7 w-[142px]"
              aria-label="Desde"
            />
            <Input
              type="date"
              value={hasta}
              onChange={(event) => setHasta(event.target.value)}
              className="h-7 w-[142px]"
              aria-label="Hasta"
            />
          </>
        }
      />

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title="Cancelar cita"
        description={
          target ? (
            <>
              Se cancelará la cita de <strong>{target.pacienteNombre}</strong> con {target.medicoNombre} el{" "}
              {formatWeekday(target.fechaHora)} {formatDayNumber(target.fechaHora)} de{" "}
              {formatMonth(target.fechaHora)} a las {formatTime(target.fechaHora)}. El horario volverá a
              estar disponible.
            </>
          ) : null
        }
        confirmLabel="Sí, cancelar cita"
        destructive
        loading={pending}
        onConfirm={handleCancel}
      >
        <div className="space-y-2">
          <Label htmlFor="motivo-cancelacion">Motivo de cancelación (opcional)</Label>
          <Textarea
            id="motivo-cancelacion"
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            placeholder="Ej. El paciente se encuentra enfermo"
            rows={3}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

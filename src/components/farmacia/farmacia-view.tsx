"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, PackageCheck, PackageOpen, Pill, Stethoscope } from "lucide-react";
import type { Medicamento, Receta } from "@/lib/domain/types";
import { formatDayNumber, formatMonth } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/common/data-table";
import { RecetaEstadoBadge, StockEstadoBadge } from "@/components/common/status-badge";
import { KpiCard } from "@/components/common/kpi-card";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DispensarButton } from "@/components/recetas/dispensar-button";

export function FarmaciaView({
  medicamentos,
  recetasPendientes,
}: {
  medicamentos: Medicamento[];
  recetasPendientes: Receta[];
}) {
  const [filtro, setFiltro] = useState("TODOS");

  const filtrados = useMemo(
    () =>
      medicamentos.filter((medicamento) => {
        if (filtro === "TODOS") return true;
        return medicamento.estadoStock === filtro;
      }),
    [medicamentos, filtro]
  );

  const bajos = medicamentos.filter((item) => item.estadoStock === "BAJO").length;
  const agotados = medicamentos.filter((item) => item.estadoStock === "AGOTADO").length;

  const columns: ColumnDef<Medicamento, unknown>[] = [
    {
      accessorKey: "nombre",
      header: "Medicamento",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Pill className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.nombre}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.tipo}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "presentacion",
      header: "Presentación",
      cell: ({ row }) => <p className="text-sm text-muted-foreground">{row.original.presentacion}</p>,
    },
    {
      accessorKey: "stockDisponible",
      header: "Disponible",
      cell: ({ row }) => (
        <p className="text-sm font-medium tabular-nums">{row.original.stockDisponible}</p>
      ),
    },
    {
      accessorKey: "stockMinimo",
      header: "Mínimo",
      cell: ({ row }) => (
        <p className="text-sm tabular-nums text-muted-foreground">{row.original.stockMinimo}</p>
      ),
    },
    {
      id: "estado",
      header: "Estado",
      cell: ({ row }) => <StockEstadoBadge estado={row.original.estadoStock} />,
    },
    {
      accessorKey: "descripcion",
      header: "Descripción",
      cell: ({ row }) => (
        <p className="max-w-[240px] truncate text-sm text-muted-foreground">
          {row.original.descripcion}
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Farmacia"
        title="Inventario de medicamentos"
        description="Control de stock, alertas de reposición y recetas pendientes de dispensar."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Medicamentos"
          value={medicamentos.length}
          hint="Referencias en catálogo"
          icon={PackageOpen}
          tone="teal"
        />
        <KpiCard
          label="Stock bajo"
          value={bajos}
          hint="Alcanza el mínimo pronto"
          icon={AlertTriangle}
          tone="amber"
        />
        <KpiCard
          label="Agotados"
          value={agotados}
          hint="Requieren reposición urgente"
          icon={AlertTriangle}
          tone="rose"
        />
        <KpiCard
          label="Recetas pendientes"
          value={recetasPendientes.length}
          hint="Listas para dispensar"
          icon={PackageCheck}
          tone="blue"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div>
          <DataTable
            columns={columns}
            data={filtrados}
            searchPlaceholder="Buscar medicamento o presentación…"
            emptyMessage="No hay medicamentos con ese estado de stock."
            toolbar={
              <>
                {[
                  { value: "TODOS", label: "Todos" },
                  { value: "OK", label: "Disponibles" },
                  { value: "BAJO", label: "Stock bajo" },
                  { value: "AGOTADO", label: "Agotados" },
                ].map((opcion) => (
                  <Button
                    key={opcion.value}
                    size="sm"
                    variant={filtro === opcion.value ? "default" : "outline"}
                    onClick={() => setFiltro(opcion.value)}
                  >
                    {opcion.label}
                  </Button>
                ))}
              </>
            }
          />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="size-4 text-primary" />
              Recetas por dispensar
            </CardTitle>
            <CardDescription>Confirma la salida de inventario</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recetasPendientes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay recetas pendientes. El inventario está al día.
              </p>
            ) : (
              recetasPendientes.map((receta) => {
                const pendientes = receta.items.reduce(
                  (total, item) => total + item.cantidadPendiente,
                  0
                );
                return (
                <div key={receta.id} className="rounded-xl border border-border/70 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{receta.pacienteNombre}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        #{receta.id} · {receta.items.length} medicamento
                        {receta.items.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <RecetaEstadoBadge estado={receta.estado} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Emitida el {formatDayNumber(receta.fechaEmision)} {formatMonth(receta.fechaEmision)}
                  </p>
                  {pendientes > 0 ? (
                    <p className="mt-1 text-xs font-medium text-orange-700">
                      {pendientes} unidad{pendientes === 1 ? "" : "es"} pendiente
                      {pendientes === 1 ? "" : "s"}
                    </p>
                  ) : null}
                  <div className="mt-2 flex gap-2">
                    <ButtonLink href={`/recetas/${receta.id}`} size="sm"
                      variant="outline"
                      className="flex-1">
                      Ver receta
                    </ButtonLink>
                    <DispensarButton recetaId={receta.id} />
                  </div>
                </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

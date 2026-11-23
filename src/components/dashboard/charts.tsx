"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { CitaEstado } from "@/lib/domain/types";

const estadoConfig = {
  PROGRAMADA: { label: "Programadas", color: "var(--chart-2)" },
  COMPLETADA: { label: "Completadas", color: "var(--chart-3)" },
  CANCELADA: { label: "Canceladas", color: "var(--chart-5)" },
} satisfies ChartConfig;

export function CitasEstadoChart({
  data,
}: {
  data: { key: CitaEstado; name: string; value: number }[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="relative">
      <ChartContainer config={estadoConfig} className="mx-auto aspect-auto h-[240px] w-full">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="key"
            innerRadius={62}
            outerRadius={92}
            paddingAngle={3}
            strokeWidth={3}
            stroke="var(--card)"
          >
            {data.map((item) => (
              <Cell key={item.key} fill={estadoConfig[item.key].color} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight">{total}</span>
        <span className="text-xs text-muted-foreground">citas totales</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2">
        {data.map((item) => (
          <div key={item.key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-2 rounded-full" style={{ backgroundColor: estadoConfig[item.key].color }} />
            {estadoConfig[item.key].label}
            <span className="font-semibold text-foreground">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const especialidadConfig = {
  total: { label: "Citas", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function EspecialidadChart({ data }: { data: { especialidad: string; total: number }[] }) {
  return (
    <ChartContainer config={especialidadConfig} className="aspect-auto h-[260px] w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="especialidad"
          width={110}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11 }}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="total" fill="var(--color-total)" radius={[0, 8, 8, 0]} barSize={18} />
      </BarChart>
    </ChartContainer>
  );
}

const diaConfig = {
  total: { label: "Citas", color: "var(--chart-1)" },
  canceladas: { label: "Canceladas", color: "var(--chart-5)" },
} satisfies ChartConfig;

export function CitasPorDiaChart({
  data,
}: {
  data: { label: string; total: number; canceladas: number }[];
}) {
  return (
    <ChartContainer config={diaConfig} className="aspect-auto h-[280px] w-full">
      <AreaChart data={data} margin={{ left: 0, right: 12, top: 10, bottom: 0 }}>
        <defs>
          <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-total)" stopOpacity={0.32} />
            <stop offset="95%" stopColor="var(--color-total)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} minTickGap={16} />
        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={28} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Area
          dataKey="total"
          type="monotone"
          fill="url(#fillTotal)"
          stroke="var(--color-total)"
          strokeWidth={2}
        />
        <Area
          dataKey="canceladas"
          type="monotone"
          fill="transparent"
          stroke="var(--color-canceladas)"
          strokeWidth={2}
          strokeDasharray="4 4"
        />
      </AreaChart>
    </ChartContainer>
  );
}

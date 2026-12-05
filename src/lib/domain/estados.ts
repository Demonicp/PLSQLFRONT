import type { CitaEstado, RecetaEstado, StockEstado } from "@/lib/domain/types";

export const CITA_ESTADO_LABEL: Record<CitaEstado, string> = {
  PROGRAMADA: "Programada",
  COMPLETADA: "Completada",
  CANCELADA: "Cancelada",
};

export const CITA_ESTADO_CLASS: Record<CitaEstado, string> = {
  PROGRAMADA: "border-sky-200 bg-sky-50 text-sky-700",
  COMPLETADA: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELADA: "border-rose-200 bg-rose-50 text-rose-700",
};

export const CITA_ESTADO_DOT: Record<CitaEstado, string> = {
  PROGRAMADA: "bg-sky-500",
  COMPLETADA: "bg-emerald-500",
  CANCELADA: "bg-rose-500",
};

export const RECETA_ESTADO_LABEL: Record<RecetaEstado, string> = {
  PENDIENTE: "Pendiente",
  PARCIAL: "Parcial",
  DISPENSADA: "Dispensada",
  ANULADA: "Anulada",
};

export const RECETA_ESTADO_CLASS: Record<RecetaEstado, string> = {
  PENDIENTE: "border-amber-200 bg-amber-50 text-amber-700",
  PARCIAL: "border-orange-200 bg-orange-50 text-orange-700",
  DISPENSADA: "border-teal-200 bg-teal-50 text-teal-700",
  ANULADA: "border-slate-200 bg-slate-50 text-slate-600",
};

export const STOCK_ESTADO_LABEL: Record<StockEstado, string> = {
  OK: "Disponible",
  BAJO: "Stock bajo",
  AGOTADO: "Agotado",
};

export const STOCK_ESTADO_CLASS: Record<StockEstado, string> = {
  OK: "border-emerald-200 bg-emerald-50 text-emerald-700",
  BAJO: "border-amber-200 bg-amber-50 text-amber-700",
  AGOTADO: "border-rose-200 bg-rose-50 text-rose-700",
};

const CITA_DB_TO_ESTADO: Record<number, CitaEstado> = {
  3: "PROGRAMADA",
  23: "PROGRAMADA",
  4: "COMPLETADA",
  5: "CANCELADA",
  24: "CANCELADA",
};

const CITA_ESTADO_TO_DB: Record<CitaEstado, number> = {
  PROGRAMADA: 3,
  COMPLETADA: 4,
  CANCELADA: 5,
};

export function citaEstadoFromDb(id: number): CitaEstado {
  return CITA_DB_TO_ESTADO[id] ?? "PROGRAMADA";
}

export function citaEstadoToDb(estado: CitaEstado): number {
  return CITA_ESTADO_TO_DB[estado];
}

export function recetaEstadoFromDb(id: number): RecetaEstado {
  if (id === 30 || id === 34) return "PARCIAL";
  if (id === 31 || id === 35) return "DISPENSADA";
  if (id === 32 || id === 36) return "ANULADA";
  return "PENDIENTE";
}

export function stockEstado(stock: number, minimo: number): StockEstado {
  if (stock <= 0) return "AGOTADO";
  if (stock <= minimo) return "BAJO";
  return "OK";
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

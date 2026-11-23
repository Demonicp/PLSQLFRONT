import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  CITA_ESTADO_CLASS,
  CITA_ESTADO_LABEL,
  RECETA_ESTADO_CLASS,
  RECETA_ESTADO_LABEL,
  STOCK_ESTADO_CLASS,
  STOCK_ESTADO_LABEL,
} from "@/lib/domain/estados";
import type { CitaEstado, RecetaEstado, StockEstado } from "@/lib/domain/types";

export function CitaEstadoBadge({ estado, className }: { estado: CitaEstado; className?: string }) {
  return (
    <Badge variant="outline" className={cn(CITA_ESTADO_CLASS[estado], className)}>
      {CITA_ESTADO_LABEL[estado]}
    </Badge>
  );
}

export function RecetaEstadoBadge({ estado, className }: { estado: RecetaEstado; className?: string }) {
  return (
    <Badge variant="outline" className={cn(RECETA_ESTADO_CLASS[estado], className)}>
      {RECETA_ESTADO_LABEL[estado]}
    </Badge>
  );
}

export function StockEstadoBadge({ estado, className }: { estado: StockEstado; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STOCK_ESTADO_CLASS[estado], className)}>
      {STOCK_ESTADO_LABEL[estado]}
    </Badge>
  );
}

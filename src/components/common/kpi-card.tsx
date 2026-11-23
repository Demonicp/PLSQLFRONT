import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "teal" | "blue" | "amber" | "rose";
}

const toneClass = {
  teal: "metric-teal text-teal-700",
  blue: "metric-blue text-sky-700",
  amber: "metric-amber text-amber-700",
  rose: "metric-rose text-rose-700",
};

export function KpiCard({ label, value, hint, icon: Icon, tone = "teal" }: KpiCardProps) {
  return (
    <div className={cn("soft-ring rounded-2xl border border-border/70 p-5", toneClass[tone])}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
          <p className="text-3xl font-semibold tracking-tight text-foreground">{value}</p>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        <div className="flex size-10 items-center justify-center rounded-xl bg-white/70 ring-1 ring-current/10">
          <Icon className="size-5" />
        </div>
      </div>
    </div>
  );
}

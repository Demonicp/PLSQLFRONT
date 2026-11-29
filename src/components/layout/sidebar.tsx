"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Database, HeartPulse, Server, Sparkles } from "lucide-react";
import type { DataSource, RolPreview } from "@/lib/domain/types";
import { roleLabel } from "@/lib/domain/roles";
import { HOME_BY_ROLE } from "@/lib/auth/access";
import { visibleGroups } from "@/components/layout/nav";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavContentProps {
  role: RolPreview;
  mode: DataSource;
  onNavigate?: () => void;
}

export function NavContent({ role, mode, onNavigate }: NavContentProps) {
  const pathname = usePathname();
  const groups = visibleGroups(role);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
        <Link href={HOME_BY_ROLE[role]} onClick={onNavigate} className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-sm">
            <HeartPulse className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight text-sidebar-foreground">
              MediCitas
            </span>
            <span className="block text-[0.68rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Gestión clínica
            </span>
          </span>
        </Link>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
        <nav className="space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-2 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4",
                          active ? "text-sidebar-primary-foreground" : "text-muted-foreground group-hover:text-sidebar-accent-foreground"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-sidebar-border p-3">
        <div className="rounded-2xl border border-border/70 bg-gradient-to-br from-teal-50 to-sky-50 p-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-white text-teal-700 ring-1 ring-teal-100">
              {mode === "mock" ? <Database className="size-3.5" /> : <Server className="size-3.5" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">
                {mode === "mock" ? "Modo demostración" : "Oracle conectado"}
              </p>
              <p className="truncate text-[0.68rem] text-slate-500">
                {mode === "mock" ? "Datos simulados en memoria" : "Lecturas reales · escrituras pendientes"}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <Badge variant="outline" className="border-teal-200 bg-white/70 text-[0.65rem] text-teal-700">
              <Sparkles className="size-3" />
              {roleLabel(role)}
            </Badge>
            <span className="text-[0.65rem] text-slate-400">v0.1</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ role, mode }: { role: RolPreview; mode: DataSource }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] border-r border-sidebar-border bg-sidebar lg:block">
      <NavContent role={role} mode={mode} />
    </aside>
  );
}

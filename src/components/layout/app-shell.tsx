import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import type { DataSource, Sesion } from "@/lib/domain/types";
import { roleLabel } from "@/lib/domain/roles";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

interface AppShellProps {
  sesion: Sesion;
  mode: DataSource;
  children: ReactNode;
}

export function AppShell({ sesion, mode, children }: AppShellProps) {
  return (
    <div className="app-canvas min-h-dvh">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <Sidebar role={sesion.rol} mode={mode} />
      <div className="lg:pl-[272px]">
        <Topbar sesion={sesion} mode={mode} />
        <div className="border-b border-border/60 bg-primary/[0.04]">
          <div className="mx-auto flex w-full max-w-[1500px] items-center gap-2 px-4 py-2 text-[0.72rem] text-muted-foreground sm:px-6 lg:px-8">
            <Sparkles className="size-3.5 text-primary" />
            <span>
              Sesión de <strong className="font-semibold text-foreground">{sesion.nombre}</strong> ·{" "}
              {roleLabel(sesion.rol)} ·{" "}
              {mode === "mock" ? "datos simulados" : "lecturas Oracle"}
            </span>
          </div>
        </div>
        <main id="contenido" className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";
import { getRepositoryMode } from "@/lib/data";
import { requireSesion } from "@/lib/auth/dal";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const sesion = await requireSesion();
  const mode = getRepositoryMode();
  return (
    <AppShell sesion={sesion} mode={mode}>
      {children}
    </AppShell>
  );
}

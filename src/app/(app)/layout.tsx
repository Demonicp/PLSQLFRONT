import type { ReactNode } from "react";
import { getRepositoryMode } from "@/lib/data";
import { getPreviewRole } from "@/lib/preview-role";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [role, mode] = await Promise.all([getPreviewRole(), Promise.resolve(getRepositoryMode())]);
  return (
    <AppShell role={role} mode={mode}>
      {children}
    </AppShell>
  );
}

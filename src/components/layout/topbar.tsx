"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import type { DataSource, RolPreview } from "@/lib/domain/types";
import { roleLabel } from "@/lib/domain/roles";
import { pageTitle } from "@/components/layout/nav";
import { NavContent } from "@/components/layout/sidebar";
import { RoleSelector } from "@/components/layout/role-selector";
import { resetDemoAction } from "@/app/actions/preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface TopbarProps {
  role: RolPreview;
  mode: DataSource;
}

export function Topbar({ role, mode }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingReset, startReset] = useTransition();

  function handleReset() {
    startReset(async () => {
      const result = await resetDemoAction();
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            render={
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Abrir menú" />
            }
          >
            <Menu className="size-4" />
          </SheetTrigger>
          <SheetContent side="left" className="w-[290px] p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Navegación</SheetTitle>
              <SheetDescription>Menú principal de MediCitas</SheetDescription>
            </SheetHeader>
            <NavContent role={role} mode={mode} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{pageTitle(pathname)}</p>
          <p className="hidden text-xs text-muted-foreground sm:block">
            {roleLabel(role)} · {mode === "mock" ? "datos simulados" : "lecturas Oracle"}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="relative hidden w-64 md:block xl:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar paciente, cita o médico…"
              className="h-9 bg-card pl-9 pr-12"
              aria-label="Buscar"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-[0.65rem] font-medium text-muted-foreground xl:block">
              ⌘K
            </kbd>
          </div>

          <Badge
            variant="outline"
            className={
              mode === "mock"
                ? "hidden border-amber-200 bg-amber-50 text-amber-700 sm:flex"
                : "hidden border-teal-200 bg-teal-50 text-teal-700 sm:flex"
            }
          >
            {mode === "mock" ? "Demo" : "Oracle"}
          </Badge>

          <RoleSelector role={role} />

          <Separator orientation="vertical" className="hidden h-6 sm:block" />

          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon" className="relative" aria-label="Notificaciones" />}
            >
              <Bell className="size-4" />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-rose-500 ring-2 ring-background" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm font-semibold">Notificaciones</span>
                <Badge variant="secondary" className="text-[0.65rem]">
                  3 nuevas
                </Badge>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="items-start gap-2 px-3 py-2.5">
                <Stethoscope className="mt-0.5 size-4 text-teal-600" />
                <span>
                  <span className="block text-sm">Nueva cita agendada</span>
                  <span className="block text-xs text-muted-foreground">Camila Restrepo · hace 5 min</span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem className="items-start gap-2 px-3 py-2.5">
                <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" />
                <span>
                  <span className="block text-sm">Receta dispensada</span>
                  <span className="block text-xs text-muted-foreground">Farmacia · hace 18 min</span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem className="items-start gap-2 px-3 py-2.5">
                <Bell className="mt-0.5 size-4 text-amber-600" />
                <span>
                  <span className="block text-sm">Stock bajo de Ibuprofeno</span>
                  <span className="block text-xs text-muted-foreground">Inventario · hace 1 h</span>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label="Menú de usuario" />}
            >
              <Avatar size="sm" className="size-8">
                <AvatarFallback className="bg-gradient-to-br from-teal-500 to-sky-600 text-xs font-semibold text-white">
                  AD
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-semibold leading-tight">Admin Demo</span>
                <span className="block text-[0.68rem] leading-tight text-muted-foreground">
                  {roleLabel(role)}
                </span>
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <span className="block text-xs text-muted-foreground">Sesión de demostración</span>
                <span className="block text-sm font-medium text-foreground">admin.demo</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleReset} disabled={pendingReset}>
                <RotateCcw className="size-4" />
                {pendingReset ? "Restableciendo…" : "Reiniciar datos demo"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/login" />}>
                <LogOut className="size-4" />
                Ir al login
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

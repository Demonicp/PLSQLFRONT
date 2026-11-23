import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck2, HeartPulse, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import { LoginForm } from "@/components/login/login-form";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

const features = [
  {
    icon: CalendarCheck2,
    title: "Citas sin fricción",
    description: "Agenda, reprograma y cancela con disponibilidad en tiempo real.",
  },
  {
    icon: Stethoscope,
    title: "Historia clínica completa",
    description: "Consulta, diagnóstico, recetas y trazabilidad en un solo lugar.",
  },
  {
    icon: ShieldCheck,
    title: "Auditoría transparente",
    description: "Cada acción queda registrada para el equipo de calidad.",
  },
];

export default function LoginPage() {
  return (
    <div className="app-canvas flex min-h-dvh items-center justify-center p-4 sm:p-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xl shadow-slate-900/10 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-sky-800 p-10 text-white lg:flex lg:flex-col">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-24 -left-20 size-72 rounded-full bg-sky-300/20 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <HeartPulse className="size-6" />
            </span>
            <div>
              <p className="text-lg font-semibold tracking-tight">MediCitas</p>
              <p className="text-xs uppercase tracking-[0.2em] text-teal-100">Gestión clínica</p>
            </div>
          </div>

          <div className="relative mt-16 space-y-5">
            <Badge className="border-white/20 bg-white/10 text-white hover:bg-white/10">
              <Sparkles className="size-3" />
              Proyecto PL/SQL + Next.js
            </Badge>
            <h1 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
              Una agenda más humana, una clínica más eficiente.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-teal-50/90">
              Centraliza citas, consultas, historias clínicas, recetas y farmacia en una experiencia
              clara para pacientes y equipo médico.
            </p>
          </div>

          <div className="relative mt-10 space-y-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{feature.title}</p>
                    <p className="text-xs text-teal-50/75">{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative mt-auto flex items-center justify-between pt-10 text-xs text-teal-100/80">
            <span>Universidad del Valle · 2026</span>
            <span>Demo local</span>
          </div>
        </section>

        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white">
                <HeartPulse className="size-5" />
              </span>
              <div>
                <p className="text-base font-semibold">MediCitas</p>
                <p className="text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground">Gestión clínica</p>
              </div>
            </div>
            <Badge variant="outline">Demo</Badge>
          </div>

          <div className="space-y-2">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-primary">
              Bienvenido de nuevo
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">Inicia sesión en MediCitas</h2>
            <p className="text-sm text-muted-foreground">
              Acceso de demostración sin autenticación real. Todos los roles están disponibles.
            </p>
          </div>

          <div className="mt-7">
            <LoginForm />
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            ¿Solo quieres explorar?{" "}
            <Link href="/" className="font-medium text-primary hover:underline">
              Entrar directamente al dashboard
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

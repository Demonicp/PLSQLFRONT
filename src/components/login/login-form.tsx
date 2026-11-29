"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, UserRound } from "lucide-react";
import { loginAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DataSource } from "@/lib/domain/types";

const MOCK_USERS = [
  ["admin.demo", "Administrador"],
  ["medico.demo", "Médico"],
  ["paciente.demo", "Paciente"],
  ["farmaceutico.demo", "Farmacéutico"],
  ["recepcion.demo", "Recepción"],
  ["auditor.demo", "Auditor"],
];

const ORACLE_USERS = [
  ["ADMIN", "Administrador"],
  ["dr.jhon.cano", "Médico"],
  ["sergio.rivera", "Paciente"],
  ["FARMACEUTICO01", "Farmacéutico"],
  ["RECEPCION", "Recepción"],
  ["AUDITOR", "Auditor"],
];

export function LoginForm({ next, mode }: { next?: string; mode: DataSource }) {
  const [state, formAction, pending] = useActionState(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);
  const demo = mode === "oracle" ? ORACLE_USERS : MOCK_USERS;
  const password = mode === "oracle" ? "NuevaPassword1" : "demo1234";

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />

      <div className="space-y-2">
        <Label htmlFor="usuario">Usuario</Label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="usuario"
            name="usuario"
            defaultValue={demo[0][0]}
            autoComplete="username"
            className="h-11 pl-9"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="contrasena">Contraseña</Label>
          <span className="text-xs text-muted-foreground">Clave demo: {password}</span>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="contrasena"
            name="contrasena"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="h-11 pl-9 pr-10"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2 text-muted-foreground">
          <input
            type="checkbox"
            name="recordar"
            defaultChecked
            className="size-4 rounded border-border accent-teal-600"
          />
          Recordarme
        </label>
        <span className="cursor-default text-primary">¿Olvidaste tu contraseña?</span>
      </div>

      {state && !state.ok ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="h-11 w-full gap-2" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        {pending ? "Ingresando…" : "Iniciar sesión"}
        {!pending ? <ArrowRight className="size-4" /> : null}
      </Button>

      <div className="rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
        <p className="mb-1 font-medium text-foreground">Usuarios de prueba ({password})</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          {demo.map(([usuario, rol]) => (
            <span key={usuario} className="truncate">
              <span className="font-mono text-[0.7rem] text-foreground">{usuario}</span> · {rol}
            </span>
          ))}
        </div>
      </div>
    </form>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Check, Eye, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { NAV_GROUPS, visibleGroups } from "@/components/layout/nav";
import { ROLE_OPTIONS, roleLabel } from "@/lib/domain/roles";
import type { RolPreview } from "@/lib/domain/types";
import { requireRol } from "@/lib/auth/dal";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Seguridad y roles",
};

export const dynamic = "force-dynamic";

const TODOS: RolPreview[] = [
  "ADMIN",
  "MEDICO",
  "RECEPCION",
  "FARMACEUTICO",
  "AUDITOR",
  "PACIENTE",
];

export default async function SeguridadPage() {
  const sesion = await requireRol(["ADMIN", "AUDITOR"]);
  const rolActual = sesion.rol;
  const items = NAV_GROUPS.flatMap((group) => group.items);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seguridad"
        title="Roles y permisos"
        description="Matriz de acceso por rol. El inicio de sesión se valida contra TBL_USUARIOS y el proxy restringe las rutas según la sesión."
        actions={
          <Badge variant="outline" className="h-8 gap-1.5 px-3 text-xs">
            <Eye className="size-3.5" />
            Sesión actual: {roleLabel(rolActual)}
          </Badge>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-emerald-200 bg-emerald-50/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <LockKeyhole className="size-4 text-emerald-600" />
              Autenticación
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-emerald-900">
            <code className="font-mono text-xs">PKG_SEGURIDAD.PRO_INICIAR_SESION</code> valida la contraseña
            con SHA-256 y bloquea la cuenta tras 3 intentos fallidos.
          </CardContent>
        </Card>
        <Card className="border-sky-200 bg-sky-50/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Eye className="size-4 text-sky-600" />
              Sesión activa
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-sky-900">
            Usuario <strong>{sesion.usuario}</strong> · rol <strong>{roleLabel(rolActual)}</strong>. La
            cookie <code className="font-mono text-xs">medicitas_session</code> está firmada con HMAC.
          </CardContent>
        </Card>
        <Card className="border-teal-200 bg-teal-50/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-teal-600" />
              Autorización
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-teal-900">
            <code className="font-mono text-xs">proxy.ts</code> redirige las rutas no permitidas y cada
            acción vuelve a validar el rol en el servidor.
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LockKeyhole className="size-4 text-primary" />
            Matriz de navegación por rol
          </CardTitle>
          <CardDescription>
            Qué secciones puede ver cada rol en el menú lateral de la aplicación.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Sección</TableHead>
                  <TableHead className="text-center">Grupo</TableHead>
                  {TODOS.map((rol) => (
                    <TableHead
                      key={rol}
                      className={rol === rolActual ? "bg-primary/5 text-center" : "text-center"}
                    >
                      {ROLE_OPTIONS.find((option) => option.value === rol)?.short}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={`${item.href}-${item.label}`}>
                    <TableCell className="pl-6">
                      <Link href={item.href} className="text-sm font-medium hover:text-primary hover:underline">
                        {item.label}
                      </Link>
                      <p className="font-mono text-xs text-muted-foreground">{item.href}</p>
                    </TableCell>
                    <TableCell className="text-center text-xs text-muted-foreground">
                      {NAV_GROUPS.find((group) => group.items.includes(item))?.label}
                    </TableCell>
                    {TODOS.map((rol) => {
                      const permitido = item.roles.includes(rol);
                      return (
                        <TableCell
                          key={rol}
                          className={`text-center ${rol === rolActual ? "bg-primary/5" : ""}`}
                        >
                          {permitido ? (
                            <Check className="mx-auto size-4 text-emerald-600" />
                          ) : (
                            <X className="mx-auto size-4 text-muted-foreground/40" />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Roles disponibles</CardTitle>
          <CardDescription>
            Cada rol ve en el menú únicamente las secciones a las que tiene acceso.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_OPTIONS.map((opcion) => {
            const visibles = visibleGroups(opcion.value).reduce(
              (sum, group) => sum + group.items.length,
              0
            );
            const activo = opcion.value === rolActual;
            return (
              <div
                key={opcion.value}
                className={`rounded-2xl border p-4 ${
                  activo ? "border-primary bg-primary/5" : "border-border/70 bg-card"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{opcion.label}</p>
                  {activo ? (
                    <Badge className="text-[0.65rem]">Actual</Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {visibles} seccion{visibles === 1 ? "" : "es"} en el menú
                </p>
                <p className="mt-2 font-mono text-[0.65rem] text-muted-foreground">{opcion.value}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <ButtonLink href="/" variant="outline">
          Volver al dashboard
        </ButtonLink>
      </div>
    </div>
  );
}

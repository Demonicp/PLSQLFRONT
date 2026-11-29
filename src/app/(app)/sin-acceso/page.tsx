import type { Metadata } from "next";
import { ShieldX } from "lucide-react";
import { getSesion } from "@/lib/auth/session";
import { HOME_BY_ROLE } from "@/lib/auth/access";
import { roleLabel } from "@/lib/domain/roles";
import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Acceso restringido",
};

export const dynamic = "force-dynamic";

export default async function SinAccesoPage() {
  const sesion = await getSesion();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-16">
      <Card className="w-full border-amber-200 bg-amber-50/60">
        <CardHeader className="items-center text-center">
          <span className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldX className="size-6" />
          </span>
          <CardTitle className="text-xl">No tienes permiso para esta sección</CardTitle>
          <CardDescription>
            Tu sesión{sesion ? ` (${roleLabel(sesion.rol)})` : ""} no tiene acceso a esta ruta. Si crees
            que es un error, contacta al administrador del sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-3">
          <ButtonLink href={sesion ? HOME_BY_ROLE[sesion.rol] : "/login"}>Volver al inicio</ButtonLink>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">
              Cambiar de usuario
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

import { Compass, LayoutDashboard } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
        <Compass className="size-8" />
      </span>
      <div className="space-y-2">
        <p className="text-5xl font-semibold tracking-tight text-primary">404</p>
        <h1 className="text-xl font-semibold">Página no encontrada</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          La ruta que intentas visitar no existe o fue movida. Revisa la navegación lateral para
          continuar.
        </p>
      </div>
      <ButtonLink href="/">
        <LayoutDashboard className="size-4" />
        Volver al dashboard
      </ButtonLink>
    </div>
  );
}

import Link from "next/link";
import { Compass, HeartPulse } from "lucide-react";

export default function RootNotFound() {
  return (
    <div className="app-canvas flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-500 to-sky-600 text-white">
        <HeartPulse className="size-7" />
      </span>
      <div className="space-y-2">
        <p className="text-6xl font-semibold tracking-tight text-primary">404</p>
        <h1 className="text-xl font-semibold">No encontramos esa página</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          La ruta no existe o fue movida. Regresa al dashboard de MediCitas para continuar.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
      >
        <Compass className="size-4" />
        Volver al dashboard
      </Link>
    </div>
  );
}

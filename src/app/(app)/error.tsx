"use client";

import { useEffect } from "react";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-lg border-rose-200">
        <CardHeader>
          <span className="mb-2 flex size-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="size-5" />
          </span>
          <CardTitle>No se pudo cargar esta sección</CardTitle>
          <CardDescription>
            Ocurrió un error inesperado al obtener los datos. Puede ser una falla de la conexión con
            Oracle o un dato inválido.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error.message ? (
            <p className="rounded-xl border border-rose-100 bg-rose-50 p-3 font-mono text-xs text-rose-700">
              {error.message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button onClick={reset}>
              <RefreshCw className="size-4" />
              Intentar de nuevo
            </Button>
            <ButtonLink href="/" variant="outline">
              <ArrowLeft className="size-4" />
              Ir al dashboard
            </ButtonLink>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

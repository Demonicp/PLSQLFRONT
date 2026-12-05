"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import { anularRecetaAction } from "@/app/actions/recetas";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";

export function AnularRecetaButton({ recetaId }: { recetaId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleAnular() {
    startTransition(async () => {
      const result = await anularRecetaAction({ recetaId });
      if (result.ok) {
        toast.success(result.message);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        <Ban className="size-4" />
        Anular receta
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Anular receta"
        description="Los medicamentos pendientes ya no se dispensarán. Lo que ya fue entregado se conserva y no se devuelve al stock."
        confirmLabel="Anular receta"
        loading={pending}
        destructive
        onConfirm={handleAnular}
      />
    </>
  );
}

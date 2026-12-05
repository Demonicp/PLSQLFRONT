"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { dispensarRecetaAction } from "@/app/actions/recetas";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";

export function DispensarButton({ recetaId }: { recetaId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDispensar() {
    startTransition(async () => {
      const result = await dispensarRecetaAction(recetaId);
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
      <Button onClick={() => setOpen(true)}>
        <PackageCheck className="size-4" />
        Dispensar receta
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Dispensar receta"
        description="Se descontará el stock disponible. Si no alcanza para todos los medicamentos, la receta quedará Parcial y podrás completarla cuando llegue stock."
        confirmLabel="Confirmar dispensación"
        loading={pending}
        onConfirm={handleDispensar}
      />
    </>
  );
}

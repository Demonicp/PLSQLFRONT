"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { requireRol } from "@/lib/auth/dal";
import type { ActionResult, NuevaRecetaInput } from "@/lib/domain/types";

const recetaSchema = z.object({
  historiaId: z.number().int().positive(),
  items: z
    .array(
      z.object({
        medicamentoId: z.number().int().positive(),
        cantidad: z.number().int().positive(),
        indicaciones: z.string().max(500).optional(),
      })
    )
    .min(1, "Agrega al menos un medicamento."),
});

function refreshRecetas(id?: number): void {
  revalidatePath("/");
  revalidatePath("/recetas");
  revalidatePath("/farmacia");
  revalidatePath("/historias");
  if (id) revalidatePath(`/recetas/${id}`);
}

export async function crearRecetaAction(input: NuevaRecetaInput): Promise<ActionResult> {
  const sesion = await requireRol(["ADMIN", "MEDICO"]);
  const parsed = recetaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revisa los medicamentos de la receta.",
    };
  }

  try {
    if (sesion.rol === "MEDICO") {
      const historia = await getRepository().getHistoria(parsed.data.historiaId);
      if (!historia || historia.medicoId !== sesion.idEntidad) {
        return { ok: false, message: "Solo puedes emitir recetas de tus consultas." };
      }
    }

    const receta = await getRepository().crearReceta(parsed.data);
    refreshRecetas(receta.id);
    return { ok: true, message: "Receta emitida correctamente.", id: receta.id };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo emitir la receta.",
    };
  }
}

export async function dispensarRecetaAction(recetaId: number): Promise<ActionResult> {
  await requireRol(["ADMIN", "FARMACEUTICO"]);
  if (!Number.isInteger(recetaId) || recetaId <= 0) {
    return { ok: false, message: "Receta no válida." };
  }

  try {
    await getRepository().dispensarReceta(recetaId);
    refreshRecetas(recetaId);
    return { ok: true, message: "Receta dispensada. El inventario fue actualizado.", id: recetaId };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo dispensar la receta.",
    };
  }
}

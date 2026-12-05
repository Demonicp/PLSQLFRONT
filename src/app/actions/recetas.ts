"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { requireRol } from "@/lib/auth/dal";
import type { ActionResult, AnularRecetaInput, NuevaRecetaInput } from "@/lib/domain/types";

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

const anularRecetaSchema = z.object({
  recetaId: z.number().int().positive(),
  motivo: z.string().max(300).optional(),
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

    const receta = await getRepository().crearReceta({
      ...parsed.data,
      medicoId: sesion.rol === "MEDICO" ? sesion.idEntidad : undefined,
    });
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
  const sesion = await requireRol(["ADMIN", "FARMACEUTICO"]);
  if (!Number.isInteger(recetaId) || recetaId <= 0) {
    return { ok: false, message: "Receta no válida." };
  }

  try {
    await getRepository().dispensarReceta(recetaId, sesion.idEntidad);
    const receta = await getRepository().getReceta(recetaId);
    const pendientes =
      receta?.items.reduce((total, item) => total + item.cantidadPendiente, 0) ?? 0;

    let message = "Receta procesada.";
    if (receta?.estado === "DISPENSADA") {
      message = "Receta dispensada completamente.";
    } else if (receta?.estado === "PARCIAL") {
      const unidades =
        pendientes === 1 ? "1 unidad pendiente" : `${pendientes} unidades pendientes`;
      message = `Receta dispensada parcialmente. Quedan ${unidades}.`;
    } else if (receta?.estado === "ANULADA") {
      message = "La receta está anulada.";
    }

    refreshRecetas(recetaId);
    return { ok: true, message, id: recetaId };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo dispensar la receta.",
    };
  }
}

export async function anularRecetaAction(input: AnularRecetaInput): Promise<ActionResult> {
  const sesion = await requireRol(["ADMIN", "MEDICO"]);
  const parsed = anularRecetaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "No se pudo identificar la receta." };
  }

  try {
    const receta = await getRepository().getReceta(parsed.data.recetaId);
    if (!receta) {
      return { ok: false, message: "No se encontró la receta." };
    }
    if (receta.estado !== "PENDIENTE" && receta.estado !== "PARCIAL") {
      return { ok: false, message: "La receta ya fue dispensada o anulada." };
    }
    if (sesion.rol === "MEDICO" && receta.medicoId !== sesion.idEntidad) {
      return { ok: false, message: "Solo puedes anular tus propias recetas." };
    }

    await getRepository().anularReceta(parsed.data.recetaId, {
      motivo: parsed.data.motivo,
      medicoId: sesion.rol === "MEDICO" ? sesion.idEntidad : undefined,
    });
    refreshRecetas(parsed.data.recetaId);
    return {
      ok: true,
      message: "Receta anulada correctamente.",
      id: parsed.data.recetaId,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo anular la receta.",
    };
  }
}

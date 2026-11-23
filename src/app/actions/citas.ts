"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import type {
  ActionResult,
  CancelarCitaInput,
  CancelarCitasInput,
  NuevaCitaInput,
} from "@/lib/domain/types";

const nuevaCitaSchema = z.object({
  pacienteId: z.number().int().positive(),
  medicoId: z.number().int().positive(),
  agendaId: z.number().int().positive(),
  motivo: z.string().max(300).optional(),
});

const cancelarCitaSchema = z.object({
  citaId: z.number().int().positive(),
  motivo: z.string().max(300).optional(),
});

const cancelarCitasSchema = z.object({
  medicoId: z.number().int().positive(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  motivo: z.string().max(300).optional(),
});

function refreshCitas(): void {
  revalidatePath("/");
  revalidatePath("/citas");
  revalidatePath("/citas/nueva");
  revalidatePath("/agendas");
  revalidatePath("/reportes");
}

export async function crearCitaAction(input: NuevaCitaInput): Promise<ActionResult> {
  const parsed = nuevaCitaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa los datos de la cita." };
  }

  try {
    const cita = await getRepository().crearCita(parsed.data);
    refreshCitas();
    return { ok: true, message: "Cita agendada correctamente.", id: cita.id };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo agendar la cita.",
    };
  }
}

export async function cancelarCitaAction(input: CancelarCitaInput): Promise<ActionResult> {
  const parsed = cancelarCitaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "No se pudo identificar la cita." };
  }

  try {
    await getRepository().cancelarCita(parsed.data);
    refreshCitas();
    return { ok: true, message: "Cita cancelada. El horario quedó disponible." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo cancelar la cita.",
    };
  }
}

export async function cancelarCitasAction(input: CancelarCitasInput): Promise<ActionResult> {
  const parsed = cancelarCitasSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa el médico y la fecha seleccionados." };
  }

  try {
    const total = await getRepository().cancelarCitas(parsed.data);
    refreshCitas();
    return {
      ok: true,
      message:
        total > 0
          ? `${total} cita${total === 1 ? "" : "s"} cancelada${total === 1 ? "" : "s"}.`
          : "No había citas programadas para ese médico y fecha.",
      id: total,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo completar la cancelación masiva.",
    };
  }
}

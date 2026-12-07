"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { requireRol } from "@/lib/auth/dal";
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
  inicio: z.string().min(1, "Selecciona un horario."),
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
  const sesion = await requireRol(["ADMIN", "MEDICO", "RECEPCION", "PACIENTE"]);
  const parsed = nuevaCitaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa los datos de la cita." };
  }

  const data: NuevaCitaInput = { ...parsed.data };

  try {
    if (sesion.rol === "PACIENTE") {
      if (!sesion.idEntidad) {
        return { ok: false, message: "Tu usuario no tiene un paciente asociado." };
      }
      data.pacienteId = sesion.idEntidad;
    } else if (sesion.rol === "MEDICO") {
      if (!sesion.idEntidad) {
        return { ok: false, message: "Tu usuario no tiene un médico asociado." };
      }
      const agendas = await getRepository().getAgendas({ medicoId: sesion.idEntidad });
      if (!agendas.some((agenda) => agenda.id === data.agendaId)) {
        return { ok: false, message: "Solo puedes agendar en tu propia agenda." };
      }
      data.medicoId = sesion.idEntidad;
    }

    const cita = await getRepository().crearCita(data);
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
  const sesion = await requireRol(["ADMIN", "MEDICO", "RECEPCION", "PACIENTE"]);
  const parsed = cancelarCitaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "No se pudo identificar la cita." };
  }

  try {
    const cita = await getRepository().getCita(parsed.data.citaId);
    if (!cita) {
      return { ok: false, message: "No se encontró la cita." };
    }
    if (sesion.rol === "PACIENTE" && cita.pacienteId !== sesion.idEntidad) {
      return { ok: false, message: "Solo puedes cancelar tus propias citas." };
    }
    if (sesion.rol === "MEDICO" && cita.medicoId !== sesion.idEntidad) {
      return { ok: false, message: "Solo puedes cancelar las citas de tu agenda." };
    }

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
  const sesion = await requireRol(["ADMIN"]);
  const parsed = cancelarCitasSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa el médico y la fecha seleccionados." };
  }

  try {
    const total = await getRepository().cancelarCitas({ ...parsed.data, actor: sesion.usuario });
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

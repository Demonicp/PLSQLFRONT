"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { requireRol } from "@/lib/auth/dal";
import type { ActionResult, ConsultaInput } from "@/lib/domain/types";

const consultaSchema = z.object({
  citaId: z.number().int().positive(),
  diagnostico: z.string().min(3, "El diagnóstico es obligatorio.").max(1000),
  notas: z.string().max(4000).optional(),
  motivoConsulta: z.string().max(300).optional(),
});

export async function registrarConsultaAction(input: ConsultaInput): Promise<ActionResult> {
  const sesion = await requireRol(["ADMIN", "MEDICO"]);
  const parsed = consultaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revisa los datos de la consulta.",
    };
  }

  try {
    if (sesion.rol === "MEDICO") {
      const cita = await getRepository().getCita(parsed.data.citaId);
      if (!cita || cita.medicoId !== sesion.idEntidad) {
        return { ok: false, message: "Solo puedes registrar consultas de tus citas." };
      }
    }

    const historia = await getRepository().registrarConsulta(parsed.data);
    revalidatePath("/");
    revalidatePath("/citas");
    revalidatePath("/consultas/nueva");
    revalidatePath("/historias");
    revalidatePath(`/historias/${historia.id}`);
    return {
      ok: true,
      message: "Consulta registrada. La cita quedó completada.",
      id: historia.id,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo registrar la consulta.",
    };
  }
}

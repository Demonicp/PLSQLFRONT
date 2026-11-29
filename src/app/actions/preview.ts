"use server";

import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { requireRol } from "@/lib/auth/dal";
import type { ActionResult } from "@/lib/domain/types";

export async function resetDemoAction(): Promise<ActionResult> {
  await requireRol(["ADMIN"]);
  try {
    await getRepository().resetDemo();
    revalidatePath("/", "layout");
    return { ok: true, message: "Datos de demostración restablecidos." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo restablecer la demo.",
    };
  }
}

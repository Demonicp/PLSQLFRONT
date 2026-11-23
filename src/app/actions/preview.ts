"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import type { ActionResult } from "@/lib/domain/types";
import { PREVIEW_ROLE_COOKIE, isRolPreview } from "@/lib/domain/roles";

export async function setPreviewRoleAction(role: string): Promise<ActionResult> {
  if (!isRolPreview(role)) {
    return { ok: false, message: "Rol de vista no válido." };
  }

  const store = await cookies();
  store.set(PREVIEW_ROLE_COOKIE, role, {
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Vista actualizada." };
}

export async function resetDemoAction(): Promise<ActionResult> {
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

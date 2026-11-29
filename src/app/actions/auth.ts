"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { HOME_BY_ROLE } from "@/lib/auth/access";
import { clearSesion, getSesion, setSesion } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/domain/types";

const loginSchema = z.object({
  usuario: z.string().trim().min(1, "Ingresa tu usuario.").max(50),
  contrasena: z.string().min(1, "Ingresa tu contraseña.").max(200),
  recordar: z.boolean().optional(),
  next: z.string().optional(),
});

function safeNext(value: string | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value === "/login") return null;
  return value;
}

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    usuario: formData.get("usuario"),
    contrasena: formData.get("contrasena"),
    recordar: formData.get("recordar") === "on",
    next: (formData.get("next") as string | null) ?? undefined,
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  }

  let destino: string;
  try {
    const sesion = await getRepository().login({
      usuario: parsed.data.usuario,
      contrasena: parsed.data.contrasena,
      recordar: parsed.data.recordar,
    });
    await setSesion(sesion, parsed.data.recordar);
    destino = safeNext(parsed.data.next) ?? HOME_BY_ROLE[sesion.rol];
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No se pudo iniciar sesión.",
    };
  }

  redirect(destino);
}

export async function logoutAction(): Promise<void> {
  const sesion = await getSesion();
  if (sesion) {
    try {
      await getRepository().cerrarSesion(sesion.idUsuario);
    } catch {
      // El cierre de sesión local no debe fallar por la auditoría.
    }
  }
  await clearSesion();
  redirect("/login");
}

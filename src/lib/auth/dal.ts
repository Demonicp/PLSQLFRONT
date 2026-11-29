import "server-only";

import { redirect } from "next/navigation";
import { canAccess } from "@/lib/auth/access";
import { getSesion } from "@/lib/auth/session";
import type { RolSesion, Sesion } from "@/lib/domain/types";

export async function requireSesion(nextPath = "/"): Promise<Sesion> {
  const sesion = await getSesion();
  if (!sesion) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return sesion;
}

export async function requireRol(roles: RolSesion[]): Promise<Sesion> {
  const sesion = await requireSesion();
  if (!roles.includes(sesion.rol)) {
    redirect("/sin-acceso");
  }
  return sesion;
}

export async function requireAcceso(pathname: string): Promise<Sesion> {
  const sesion = await requireSesion(pathname);
  if (!canAccess(sesion.rol, pathname)) {
    redirect("/sin-acceso");
  }
  return sesion;
}

/**
 * Igual que requireSesion, pero exige que el rol con datos propios
 * (paciente, médico o farmacéutico) tenga una entidad asociada.
 */
export async function requireSesionConEntidad(): Promise<Sesion> {
  const sesion = await requireSesion();
  const necesitaEntidad =
    sesion.rol === "PACIENTE" || sesion.rol === "MEDICO" || sesion.rol === "FARMACEUTICO";

  if (necesitaEntidad && !sesion.idEntidad) {
    redirect("/sin-acceso");
  }
  return sesion;
}

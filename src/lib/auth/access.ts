import type { RolSesion } from "@/lib/domain/types";

export const ALL_ROLES: RolSesion[] = [
  "ADMIN",
  "MEDICO",
  "PACIENTE",
  "FARMACEUTICO",
  "RECEPCION",
  "AUDITOR",
];

/**
 * Matriz de acceso por ruta. Mantener sincronizada con NAV_GROUPS (nav.ts).
 */
export const ROUTE_ROLES: Record<string, RolSesion[]> = {
  "/": ["ADMIN", "RECEPCION", "MEDICO", "PACIENTE"],
  "/agendas": ["ADMIN", "MEDICO", "RECEPCION"],
  "/citas": ["ADMIN", "MEDICO", "RECEPCION", "PACIENTE"],
  "/citas/nueva": ["ADMIN", "MEDICO", "RECEPCION", "PACIENTE"],
  "/citas/cancelacion-masiva": ["ADMIN", "RECEPCION"],
  "/consultas": ["ADMIN", "MEDICO"],
  "/consultas/nueva": ["ADMIN", "MEDICO"],
  "/historias": ["ADMIN", "MEDICO", "PACIENTE"],
  "/recetas": ["ADMIN", "MEDICO", "FARMACEUTICO", "PACIENTE"],
  "/recetas/nueva": ["ADMIN", "MEDICO"],
  "/farmacia": ["ADMIN", "FARMACEUTICO"],
  "/pacientes": ["ADMIN", "RECEPCION", "MEDICO"],
  "/medicos": ["ADMIN", "RECEPCION"],
  "/reportes": ["ADMIN", "MEDICO", "AUDITOR"],
  "/auditoria": ["ADMIN", "AUDITOR"],
  "/seguridad": ["ADMIN", "AUDITOR"],
  "/sin-acceso": ALL_ROLES,
};

export function rolesForPath(pathname: string): RolSesion[] {
  if (ROUTE_ROLES[pathname]) return ROUTE_ROLES[pathname];

  let best = "/";
  for (const key of Object.keys(ROUTE_ROLES)) {
    if (key === "/") continue;
    if (pathname === key || pathname.startsWith(`${key}/`)) {
      if (key.length > best.length) best = key;
    }
  }
  return ROUTE_ROLES[best] ?? ALL_ROLES;
}

export function canAccess(rol: RolSesion, pathname: string): boolean {
  return rolesForPath(pathname).includes(rol);
}

export const HOME_BY_ROLE: Record<RolSesion, string> = {
  ADMIN: "/",
  RECEPCION: "/citas",
  MEDICO: "/citas",
  PACIENTE: "/citas",
  FARMACEUTICO: "/farmacia",
  AUDITOR: "/auditoria",
};

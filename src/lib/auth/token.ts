import { createHmac, timingSafeEqual } from "node:crypto";
import type { RolSesion, Sesion } from "@/lib/domain/types";

export const SESSION_COOKIE = "medicitas_session";

const ROLES: RolSesion[] = [
  "ADMIN",
  "MEDICO",
  "PACIENTE",
  "FARMACEUTICO",
  "RECEPCION",
  "AUDITOR",
];

function secret(): string {
  return process.env.AUTH_SECRET ?? "medicitas-dev-secret-change-me";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function signSession(sesion: Sesion): string {
  const payload = Buffer.from(JSON.stringify(sesion), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined | null): Sesion | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<Sesion>;
    if (!data || typeof data.idUsuario !== "number" || !data.rol) return null;
    if (!ROLES.includes(data.rol)) return null;
    return {
      idUsuario: data.idUsuario,
      usuario: String(data.usuario ?? ""),
      rol: data.rol,
      idEntidad: typeof data.idEntidad === "number" ? data.idEntidad : undefined,
      nombre: String(data.nombre ?? data.usuario ?? ""),
    };
  } catch {
    return null;
  }
}

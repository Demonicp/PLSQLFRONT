import "server-only";

import { cookies } from "next/headers";
import type { Sesion } from "@/lib/domain/types";
import { SESSION_COOKIE, readSessionToken, signSession } from "@/lib/auth/token";

const MAX_AGE = 60 * 60 * 24 * 7;

export { SESSION_COOKIE };

export async function getSesion(): Promise<Sesion | null> {
  const store = await cookies();
  return readSessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function setSesion(sesion: Sesion, recordar?: boolean): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, signSession(sesion), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(recordar ? { maxAge: MAX_AGE } : {}),
  });
}

export async function clearSesion(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

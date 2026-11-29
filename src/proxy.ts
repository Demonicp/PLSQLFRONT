import { NextResponse, type NextRequest } from "next/server";
import { HOME_BY_ROLE, canAccess } from "@/lib/auth/access";
import { SESSION_COOKIE, readSessionToken } from "@/lib/auth/token";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sesion = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/login") {
    if (sesion) {
      return NextResponse.redirect(new URL(HOME_BY_ROLE[sesion.rol], request.url));
    }
    return NextResponse.next();
  }

  if (!sesion) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (!canAccess(sesion.rol, pathname)) {
    return NextResponse.redirect(new URL("/sin-acceso", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?|txt|xml)$).*)",
  ],
};

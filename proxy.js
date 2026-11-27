import { NextResponse } from "next/server";
import { hasAdminSession } from "./utils/adminSession";

export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!hasAdminSession(request)) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.next({ headers: { "Cache-Control": "private, no-store" } });
}

export const config = { matcher: ["/admin/:path*", "/review/:path*"] };

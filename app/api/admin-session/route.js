import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE, SESSION_SECONDS, adminConfig, matchesSecret, newAdminSession, sameOrigin,
} from "@/utils/adminSession";

function respond(body, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function cookieOptions(request, maxAge) {
  return { path: "/", maxAge, sameSite: "strict", httpOnly: true, secure: request.nextUrl.protocol === "https:" };
}

export async function POST(request) {
  if (!sameOrigin(request)) return respond({ error: "Request not allowed." }, 403);
  const config = adminConfig();
  if (!config) return respond({ error: "Admin sign-in has not been configured." }, 503);
  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password.trim() : "";
  if (password.length > 256 || !matchesSecret(password, config.password)) {
    return respond({ error: "Incorrect password." }, 401);
  }
  const response = respond({ ok: true });
  response.cookies.set(ADMIN_COOKIE, newAdminSession(config), cookieOptions(request, SESSION_SECONDS));
  return response;
}

export function DELETE(request) {
  if (!sameOrigin(request)) return respond({ error: "Request not allowed." }, 403);
  const response = respond({ ok: true });
  response.cookies.set(ADMIN_COOKIE, "", cookieOptions(request, 0));
  return response;
}

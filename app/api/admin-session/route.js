import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE, SESSION_SECONDS, adminConfig, isShortPin, matchesSecret, newAdminSession, sameOrigin,
} from "@/utils/adminSession";

function respond(body, status = 200, headers = {}) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function cookieOptions(request, maxAge) {
  return { path: "/", maxAge, sameSite: "strict", httpOnly: true, secure: request.nextUrl.protocol === "https:" };
}

async function checkPinBudget(apiKey) {
  const backend = (process.env.EDITORIAL_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL)?.replace(/\/$/, "");
  if (!backend) throw new Error("Missing backend");
  return fetch(`${backend}/api/admin-pin-attempt`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
}

export async function POST(request) {
  if (!sameOrigin(request)) return respond({ error: "Request not allowed." }, 403);
  const config = adminConfig();
  if (!config) return respond({ error: "Admin sign-in has not been configured." }, 503);
  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password.trim() : "";
  if (isShortPin(config.password)) {
    if (!isShortPin(password)) return respond({ error: "Incorrect password." }, 401);
    try {
      const budget = await checkPinBudget(config.apiKey);
      if (budget.status === 429) {
        return respond({ error: "Too many PIN attempts. Please wait before trying again." }, 429, {
          "Retry-After": budget.headers.get("Retry-After") || "3600",
        });
      }
      if (budget.status !== 204) throw new Error("PIN limiter unavailable");
    } catch {
      return respond({ error: "PIN sign-in is temporarily unavailable. Please try again later." }, 503);
    }
  }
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

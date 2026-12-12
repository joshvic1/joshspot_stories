import { NextResponse } from "next/server";
import { adminConfig, hasAdminSession, sameOrigin } from "@/utils/adminSession";

const routes = [
  [/^questions$/, ["GET", "POST"]],
  [/^blogs$/, ["GET", "POST"]],
  [/^blogs\/[\da-f]{24}$/i, ["PUT", "DELETE"]],
  [/^all-stories$/, ["GET", "POST"]],
  [/^admin-stories$/, ["GET"]],
  [/^story\/[\da-f]{24}$/i, ["PUT", "DELETE"]],
  [/^story\/[\da-f]{24}\/correct-errors$/i, ["POST"]],
  [/^generate-title$/, ["POST"]],
  [/^news-draft$/, ["POST"]],
];

export const maxDuration = 60;

function error(message, status) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function forward(request, { params }) {
  if (!hasAdminSession(request)) return error("Sign in to continue.", 401);
  const { method } = request;
  if (method !== "GET" && !sameOrigin(request)) return error("Request not allowed.", 403);
  const path = (await params).path.join("/");
  if (!routes.some(([pattern, methods]) => pattern.test(path) && methods.includes(method))) {
    return error("Route not found.", 404);
  }

  const backend = (process.env.EDITORIAL_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL)?.replace(/\/$/, "");
  if (!backend) return error("The editorial backend has not been configured.", 503);
  try {
    const upstream = await fetch(`${backend}/api/${path}${request.nextUrl.search}`, {
      method,
      headers: {
        Authorization: `Bearer ${adminConfig().apiKey}`,
        ...(method !== "GET" && { "Content-Type": "application/json" }),
      },
      ...(method !== "GET" && { body: await request.text() }),
      cache: "no-store",
      redirect: "error",
    });
    if (upstream.status === 401) return error("The editorial backend rejected its credentials.", 502);
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return error("The editorial backend could not be reached.", 502);
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };

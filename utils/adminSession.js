import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "joshspot_admin";
export const SESSION_SECONDS = 8 * 60 * 60;

export const isShortPin = (value) => /^[!-~]{4}$/.test(value || "");

export function adminConfig() {
  const password = process.env.ADMIN_PIN?.trim();
  const apiKey = process.env.ADMIN_API_KEY?.trim();
  const validPassword = isShortPin(password) || (password?.length >= 12 && password.length <= 256);
  return validPassword && apiKey?.length >= 32 ? { password, apiKey } : null;
}

export function matchesSecret(value, expected) {
  const digest = (text) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(value), digest(expected));
}

function signature(payload, config) {
  return createHmac("sha256", config.apiKey)
    .update(JSON.stringify(["joshspot-admin-session-v1", config.password, payload])).digest("base64url");
}

export function newAdminSession(config) {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `${expiry}.${randomBytes(16).toString("base64url")}`;
  return `${payload}.${signature(payload, config)}`;
}

export function hasAdminSession(request) {
  const token = request.cookies.get(ADMIN_COOKIE)?.value || "";
  const config = adminConfig();
  if (!config || !/^\d{10}\.[\w-]{22}\.[\w-]{43}$/.test(token)) return false;
  const [expiry, nonce, provided] = token.split(".");
  return Number(expiry) > Date.now() / 1000 &&
    matchesSecret(provided, signature(`${expiry}.${nonce}`, config));
}

export function sameOrigin(request) {
  try {
    const origin = new URL(request.headers.get("origin"));
    return /^https?:$/.test(origin.protocol) &&
      origin.host === (request.headers.get("host") || request.nextUrl.host) &&
      request.headers.get("sec-fetch-site") !== "cross-site";
  } catch {
    return false;
  }
}

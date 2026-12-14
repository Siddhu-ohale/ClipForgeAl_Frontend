import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const AUTH_COOKIE_NAME = "clipforge_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function getBackendServerBaseUrl(): string {
  const raw =
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000";
  return raw.replace(/\/+$/, "");
}

function getSecretKey(): Uint8Array | null {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 16) return null;
  return new TextEncoder().encode(secret);
}

export async function verifySessionToken(
  token: string | undefined
): Promise<boolean> {
  if (!token) return false;
  const key = getSecretKey();
  if (!key) return false;
  try {
    const { payload } = await jwtVerify(token, key);
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function getServerSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(AUTH_COOKIE_NAME)?.value;
}

export async function isServerAuthenticated(): Promise<boolean> {
  const token = await getServerSessionToken();
  return verifySessionToken(token);
}

export async function isRequestAuthenticated(
  request: NextRequest
): Promise<boolean> {
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (await verifySessionToken(cookieToken)) return true;

  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    return verifySessionToken(bearer);
  }
  return false;
}

export function isSecureCookieContext(request?: NextRequest): boolean {
  if (request) {
    const forwardedProto = request.headers.get("x-forwarded-proto");
    if (forwardedProto) {
      return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
    }
    if (request.nextUrl.protocol === "https:") return true;
    const host =
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      "";
    if (
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(host)
    ) {
      return false;
    }
    return false;
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  return process.env.NODE_ENV === "production" && appUrl.startsWith("https://");
}

export function buildRequestUrl(request: NextRequest, pathname: string): URL {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host");
  const protoHeader = request.headers.get("x-forwarded-proto");
  const protocol = protoHeader
    ? protoHeader.split(",")[0].trim()
    : request.nextUrl.protocol.replace(":", "");

  if (host) {
    return new URL(pathname, `${protocol}://${host}`);
  }
  return new URL(pathname, request.url);
}

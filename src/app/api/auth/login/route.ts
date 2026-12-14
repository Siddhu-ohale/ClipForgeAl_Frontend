import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  AUTH_COOKIE_NAME,
  buildRequestUrl,
  getBackendServerBaseUrl,
  isRequestAuthenticated,
  isSecureCookieContext,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const authenticated = await isRequestAuthenticated(request);
  return NextResponse.json({ authenticated });
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  const isFormSubmit =
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data");

  let password = "";
  let formNextPath = "/dashboard";

  if (isFormSubmit) {
    const form = await request.formData().catch(() => null);
    const rawNext = String(form?.get("next") ?? "/dashboard");
    if (rawNext.startsWith("/") && !rawNext.startsWith("//")) {
      formNextPath = rawNext;
    }
    password = String(form?.get("password") ?? "");
  } else {
    try {
      const body = (await request.json()) as { password?: unknown };
      password = typeof body?.password === "string" ? body.password : "";
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
  }

  if (!password) {
    if (isFormSubmit) {
      return NextResponse.redirect(
        buildRequestUrl(request, "/login?error=Password%20is%20required"),
        303
      );
    }
    return NextResponse.json({ error: "Password is required" }, { status: 400 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  let backendRes: Response;
  try {
    backendRes = await fetch(`${getBackendServerBaseUrl()}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {}),
      },
      body: JSON.stringify({ password }),
      cache: "no-store",
    });
  } catch {
    const msg = "Could not reach ClipForge backend server.";
    if (isFormSubmit) {
      return NextResponse.redirect(
        buildRequestUrl(request, `/login?error=${encodeURIComponent(msg)}`),
        303
      );
    }
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const data = (await backendRes.json().catch(() => ({}))) as {
    ok?: boolean;
    token?: string;
    error?: string;
  };

  if (!backendRes.ok || !data.token) {
    const msg = data.error || "Invalid password";
    if (isFormSubmit) {
      return NextResponse.redirect(
        buildRequestUrl(request, `/login?error=${encodeURIComponent(msg)}`),
        303
      );
    }
    return NextResponse.json({ error: msg }, { status: backendRes.status || 401 });
  }

  const response = isFormSubmit
    ? NextResponse.redirect(buildRequestUrl(request, formNextPath), 303)
    : NextResponse.json({ ok: true });

  response.cookies.set(AUTH_COOKIE_NAME, data.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieContext(request),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}

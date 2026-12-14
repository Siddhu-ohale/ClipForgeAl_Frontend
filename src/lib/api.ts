"use client";

let cachedToken: string | null = null;
let inflightTokenPromise: Promise<string | null> | null = null;

export function getBrowserApiBaseUrl(): string {
  const configured = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
  ).replace(/\/+$/, "");

  if (typeof window === "undefined") {
    return configured;
  }

  try {
    const parsed = new URL(configured);
    const browserHost = window.location.hostname;
    if (
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") &&
      browserHost &&
      browserHost !== "localhost" &&
      browserHost !== "127.0.0.1"
    ) {
      parsed.hostname = browserHost;
      return parsed.toString().replace(/\/+$/, "");
    }
  } catch {
    // Fall back cleanly if URL constructor fails
  }

  return configured;
}

export function clearCachedAuthToken(): void {
  cachedToken = null;
}

export async function getClientAuthToken(
  forceRefresh = false
): Promise<string | null> {
  if (!forceRefresh && cachedToken) {
    return cachedToken;
  }
  if (!forceRefresh && inflightTokenPromise) {
    return inflightTokenPromise;
  }

  inflightTokenPromise = (async () => {
    try {
      const res = await fetch("/api/auth/token", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) {
        cachedToken = null;
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as { token?: string };
      cachedToken = data.token || null;
      return cachedToken;
    } catch {
      return null;
    } finally {
      inflightTokenPromise = null;
    }
  })();

  return inflightTokenPromise;
}

export function buildBackendUrl(path: string, token?: string | null): string {
  const base = getBrowserApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const full = `${base}${normalizedPath}`;
  if (!token) return full;
  const separator = full.includes("?") ? "&" : "?";
  return `${full}${separator}token=${encodeURIComponent(token)}`;
}

export function resolveMediaUrl(urlOrPath?: string, token?: string | null): string {
  if (!urlOrPath) return "";
  if (urlOrPath.startsWith("http://") || urlOrPath.startsWith("https://")) {
    return urlOrPath;
  }
  if (urlOrPath.startsWith("/api/")) {
    return buildBackendUrl(urlOrPath, token);
  }
  return urlOrPath;
}

export async function openAuthenticatedBackendUrl(path: string): Promise<void> {
  const token = await getClientAuthToken();
  const url = buildBackendUrl(path, token);
  window.location.assign(url);
}

export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const baseUrl = getBrowserApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const makeRequest = async (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return fetch(url, {
      ...init,
      headers,
      credentials: "include",
    });
  };

  let token = await getClientAuthToken();
  let res = await makeRequest(token);

  if (res.status === 401) {
    token = await getClientAuthToken(true);
    if (token) {
      res = await makeRequest(token);
    }
  }

  return res;
}

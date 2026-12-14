import { getBackendServerBaseUrl, getServerSessionToken } from "@/lib/session";

export class BackendApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function backendServerFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = await getServerSessionToken();
  const baseUrl = getBackendServerBaseUrl();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new BackendApiError(
      res.status,
      data.error || `Backend request failed (${res.status})`
    );
  }

  return (await res.json()) as T;
}

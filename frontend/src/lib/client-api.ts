"use client";

export class ClientApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>, public code?: string) { super(message); }
}

/** Browser -> Next proxy -> Laravel. Token never appears in client code. */
export async function call<T = unknown>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const res = await fetch(path.startsWith("/api/auth") ? path : `/api/proxy/${path.replace(/^\//, "")}`, {
    method: init.method ?? "GET",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...init.headers },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) throw new ClientApiError(res.status, data?.message ?? "Something went wrong", data?.errors, data?.code);
  return data as T;
}

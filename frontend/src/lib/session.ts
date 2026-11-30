import "server-only";
import { cookies } from "next/headers";
import type { User } from "./types";

import { TOKEN_COOKIE } from "./cookie-name";
export { TOKEN_COOKIE };
const API = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) { super(message); }
}

/** Server-side call to Laravel. The bearer token lives in an httpOnly cookie, so page JS can never read it. */
export async function api<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.auth !== false) {
    const token = (await cookies()).get(TOKEN_COOKIE)?.value;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${API}${path}`, { ...init, headers, cache: "no-store" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.message ?? res.statusText, body);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  try {
    return (await api<{ user: User }>("/auth/me")).user;
  } catch {
    return null;
  }
}

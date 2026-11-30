import "server-only";
import { TOKEN_COOKIE } from "@/lib/cookie-name";
import { NextResponse } from "next/server";


const API = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

export async function handleAuth(req: Request, path: "login" | "register") {
  const res = await fetch(`${API}/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: await req.text(),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const out = NextResponse.json({ user: data.user });
  out.cookies.set(TOKEN_COOKIE, data.token, {
    httpOnly: true, // not readable by JS: XSS cannot steal the session
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // blocks cross-site POSTs (CSRF)
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return out;
}

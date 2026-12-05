import "server-only";
import { TOKEN_COOKIE } from "@/lib/cookie-name";
import { NextResponse } from "next/server";

const API = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

type Session = { token: string; user: unknown };

function withSession(data: Session) {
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

async function post(req: Request, path: string) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: await req.text(),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function handleAuth(req: Request, path: "login" | "register") {
  const { ok, status, data } = await post(req, `/auth/${path}`);
  if (!ok) return NextResponse.json(data, { status });

  // An admin with a second factor gets a challenge, not a session. The code comes next.
  if (data?.two_factor_required) {
    return NextResponse.json({
      two_factor_required: true,
      challenge: data.challenge,
      expires_in: data.expires_in ?? 300,
    });
  }

  return withSession(data as Session);
}

/** Second step of an admin sign-in: the authenticator code, or a recovery code. */
export async function handleTwoFactor(req: Request) {
  const { ok, status, data } = await post(req, "/auth/two-factor");
  if (!ok) return NextResponse.json(data, { status });
  return withSession(data as Session);
}

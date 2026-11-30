import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "@/lib/cookie-name";

const API = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

export async function POST() {
  const jar = await cookies();
  const token = jar.get(TOKEN_COOKIE)?.value;
  if (token) {
    // Revoke the token server-side too, not just forget it.
    await fetch(`${API}/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }).catch(() => {});
  }
  jar.delete(TOKEN_COOKIE);
  return NextResponse.json({ ok: true });
}

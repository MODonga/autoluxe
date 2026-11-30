import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "@/lib/cookie-name";

const API = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

// Only these API areas may be reached from the browser through the proxy.
const ALLOWED = [/^cars(\/|$)/, /^favorites(\/|$)/, /^orders(\/|$)/, /^test-drives(\/|$)/, /^inquiries$/, /^admin(\/|$)/];

async function forward(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const target = path.join("/");
  if (path.some((p) => p === ".." || p === ".") || !ALLOWED.some((r) => r.test(target))) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  // CSRF defence in depth: state-changing calls must come from our own origin.
  if (!["GET", "HEAD"].includes(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (!origin || new URL(origin).host !== host) {
      return NextResponse.json({ message: "Cross-origin request blocked" }, { status: 403 });
    }
  }

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const headers: Record<string, string> = { Accept: "application/json" };
  const ct = req.headers.get("content-type");
  if (ct) headers["Content-Type"] = ct;
  const idem = req.headers.get("idempotency-key");
  if (idem) headers["Idempotency-Key"] = idem;
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = new URL(req.url);
  const res = await fetch(`${API}/${target}${url.search}`, {
    method: req.method,
    headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : await req.text(),
    cache: "no-store",
  });
  return new NextResponse(res.status === 204 ? null : await res.text(), {
    status: res.status,
    headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" },
  });
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };

import { NextRequest, NextResponse } from "next/server";

/**
 * Per-request Content-Security-Policy with a nonce (HDR-02 in docs/SECURITY-STANDARD.md).
 *
 * Next.js reads the CSP from the *request* headers, takes the nonce out of it and puts that nonce
 * on the scripts it injects itself, so `script-src` no longer needs 'unsafe-inline'.
 * 'unsafe-eval' is only added in development, where React Refresh needs it.
 */
export function middleware(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isProd = process.env.NODE_ENV === "production";

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isProd ? "" : " 'unsafe-eval'"}`,
    // Next injects critical CSS as inline <style>; there is no user-controlled CSS in the app.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  // Pages and route handlers. Static assets carry no HTML, so they skip the nonce work.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|cars/).*)"],
};

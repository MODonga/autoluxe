import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
// The Content-Security-Policy is set per request in src/middleware.ts, because a nonce has to be
// generated for every response (HDR-02). Everything below is static and safe to set here.

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The dev server refuses cross-origin dev requests by default. Opened at 127.0.0.1 instead of
  // localhost, the page renders but never hydrates: nothing is interactive and a form submits
  // natively, which would put a typed password in the URL. Production is unaffected.
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;

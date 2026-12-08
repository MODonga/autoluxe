import type { Metadata } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { SiteFooter } from "@/components/shell/SiteFooter";
import "./globals.css";

// Self-hosted, and only the face the identity names: Manrope, one variable
// file covering 400-800. The display sizes and weights are tokens in
// globals.css, so a page never sets a font family of its own.
const manrope = localFont({
  src: [{ path: "../fonts/Manrope-Variable.woff2", weight: "400 800", style: "normal" }],
  variable: "--font-manrope",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  title: { default: "AutoLuxe | Premium cars, transparent prices", template: "%s | AutoLuxe" },
  description: "Browse new and pre-owned cars, book a test drive and reserve online. All prices in USD.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="min-h-screen">
        <a href="#main" className="skip-link">Skip to content</a>
        <SiteHeader />
        <main id="main" className="page-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

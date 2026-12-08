import type { Metadata } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { SiteFooter } from "@/components/shell/SiteFooter";
import "./globals.css";

// Self-hosted, and only the faces the design uses: Instrument Serif 400 in both
// styles for display, Instrument Sans 400-700 for everything else.
const serif = localFont({
  src: [
    { path: "../fonts/InstrumentSerif-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const sans = localFont({
  src: [{ path: "../fonts/InstrumentSans-Variable.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-instrument-sans",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  title: { default: "AutoLuxe | Premium cars, transparent prices", template: "%s | AutoLuxe" },
  description: "Browse new and pre-owned cars, book a test drive and reserve online. All prices in USD.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="skip-link">Skip to content</a>
        <SiteHeader />
        <main id="main" className="page-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

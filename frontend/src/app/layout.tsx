import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import "./globals.css";

const bodyFont = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const displayFont = Noto_Kufi_Arabic({ subsets: ["arabic", "latin"], weight: ["500", "700", "800"], variable: "--font-display-face", display: "swap" });

export const metadata: Metadata = {
  title: { default: "AutoLuxe | Premium cars, transparent prices", template: "%s | AutoLuxe" },
  description: "Browse new and pre-owned cars, book a test drive and reserve online. All prices in USD.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

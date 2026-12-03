import type { Metadata } from "next";
import { Manrope, Archivo } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import "./globals.css";

const inter = Manrope({ subsets: ["latin"], variable: "--font-inter" });
const sora = Archivo({ subsets: ["latin"], variable: "--font-sora" });

export const metadata: Metadata = {
  title: { default: "AutoLuxe | Premium cars, transparent prices", template: "%s | AutoLuxe" },
  description: "Browse new and pre-owned cars, book a test drive and reserve online. All prices in USD.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

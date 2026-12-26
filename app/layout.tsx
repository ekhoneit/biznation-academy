import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "বিজনেশন একাডেমি", icons: { icon: "/favicon.svg" }, other: { google: "notranslate" } };
export const viewport: Viewport = { themeColor: "#0a0a0b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="bn" translate="no" className="notranslate" data-scroll-behavior="smooth"><body>{children}</body></html>;
}

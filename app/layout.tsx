import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "বিজনেশন একাডেমি", icons: { icon: "/favicon.svg" } };
export const viewport: Viewport = { themeColor: "#0a0a0b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="bn" data-scroll-behavior="smooth"><body>{children}</body></html>;
}

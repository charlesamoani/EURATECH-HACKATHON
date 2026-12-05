import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { brand } from "@/config/brand";
import { HtmlSettings } from "@/components/HtmlSettings";
import "./globals.css";

// Downloaded at build time and self-hosted by next/font: no runtime font requests.
const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-bricolage", display: "swap", weight: ["500", "700", "800"] });
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson", display: "swap", weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: { default: `${brand.name} · ${brand.tagline.en}`, template: `%s · ${brand.name}` },
  description: brand.description,
};

export const viewport: Viewport = { themeColor: brand.colours.nuit, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh">
        <HtmlSettings />
        {children}
      </body>
    </html>
  );
}

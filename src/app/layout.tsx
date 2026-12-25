import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "@/app/globals.css";
import { PwaRegistrar } from "@/components/layout/PwaRegistrar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PranaTPL | Pre-Hospital Trauma Dispatch & Survival Routing",
  description:
    "Offline-resilient 108/112 pre-hospital trauma dispatch and capability-weighted hospital routing platform for the NH-16 Khordha-Bhubaneswar-Cuttack corridor.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#2563EB]/15 selection:text-[#09090B]">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}

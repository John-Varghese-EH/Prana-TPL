import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "@/app/globals.css";
import { AuthProvider } from "@/components/controls/AuthProvider";
import { ThemeProvider } from "@/components/controls/ThemeProvider";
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
    "Offline-resilient 108/112 pre-hospital trauma dispatch and capability-weighted hospital routing platform.",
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

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var pref = localStorage.getItem('prana_tpl_theme') || 'system';
    var resolved = pref === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : pref;
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#2563EB]/20">
        <ThemeProvider>
          <AuthProvider>
            <PwaRegistrar />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "@/app/globals.css";
import { AuthProvider } from "@/components/controls/AuthProvider";
import { ThemeProvider } from "@/components/controls/ThemeProvider";
import { PwaRegistrar } from "@/components/layout/PwaRegistrar";
import { EnvProvider } from "@/lib/routing/envContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PranaTPL | Road Crash Triage & Emergency Routing",
  description:
    "Offline-resilient 108/112 roadside triage in 8 languages, 31-byte SMS failover, and live hospital-readiness routing.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
      className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#2563EB]/20">
        <ThemeProvider>
          <EnvProvider>
            <AuthProvider>
              <PwaRegistrar />
              {children}
            </AuthProvider>
          </EnvProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

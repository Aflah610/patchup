import type { Metadata, Viewport } from "next";
import { Figtree, Nanum_Pen_Script, Sansita } from "next/font/google";
import { brand } from "@/config/brand";
import { Providers } from "@/components/layout/Providers";
import "./globals.css";

const sansita = Sansita({ subsets: ["latin"], weight: "800", variable: "--font-sansita", display: "swap" });
const pen = Nanum_Pen_Script({ subsets: ["latin"], weight: "400", variable: "--font-pen", display: "swap" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${brand.name}: ${brand.tagline}`, template: `%s · ${brand.shortName}` },
  description: brand.description,
  applicationName: brand.shortName,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: brand.shortName, statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#ffb9d3" },
    { media: "(prefers-color-scheme: light)", color: "#ffb9d3" },
  ],
};

// Applies the saved theme before first paint to avoid a flash. Must match the logic in Providers.
const themeScript = `try{var s=JSON.parse(localStorage.getItem("patchup.state.v1")||"{}").prefs||{};var t=s.theme||"light";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;if(s.reducedMotion==="on")document.documentElement.dataset.reducedMotion="on";}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${sansita.variable} ${pen.variable} ${figtree.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

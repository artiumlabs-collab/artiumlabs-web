import type { Metadata } from "next";
import {
  Manrope,
  Orbitron,
  Playfair_Display,
  Space_Mono,
} from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-manrope",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-playfair",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  display: "swap",
  variable: "--font-orbitron",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-space-mono",
});

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("artium-theme");if(t==="obsidian"||t==="porcelain"){document.documentElement.dataset.theme=t;}}catch(_e){}})();`;

export const metadata: Metadata = {
  title: "ArtiumLabs",
  description:
    "Ecosistema creativo-tecnológico · Cobán, Alta Verapaz, Guatemala",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      data-theme="obsidian"
      suppressHydrationWarning
      className={`${manrope.variable} ${playfair.variable} ${orbitron.variable} ${spaceMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="relative min-h-screen bg-background font-sans text-foreground antialiased selection:bg-flame selection:text-background">
        <div className="noise-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}

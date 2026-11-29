import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const manrope = localFont({
  src: "./fonts/manrope-latin-wght.woff2",
  weight: "300 700",
  style: "normal",
  display: "swap",
  variable: "--font-manrope",
});

const playfair = localFont({
  src: [
    {
      path: "./fonts/playfair-display-latin-wght-normal.woff2",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "./fonts/playfair-display-latin-wght-italic.woff2",
      weight: "400 700",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-playfair",
});

const orbitron = localFont({
  src: "./fonts/orbitron-latin-wght.woff2",
  weight: "500 800",
  style: "normal",
  display: "swap",
  variable: "--font-orbitron",
});

const spaceMono = localFont({
  src: [
    {
      path: "./fonts/space-mono-latin-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/space-mono-latin-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-space-mono",
});

/*
 * Ranura lista para el wordmark de marca `Artiumlabs` (Nasalization):
 * Cuando subas `src/app/fonts/nasalization.woff2` (o `.otf` / `.ttf`),
 * descomenta este bloque y agrega `${nasalization.variable}` al `className`
 * de `<html>`. Mientras tanto `--font-brand` en `globals.css` cae de forma
 * segura en `--font-orbitron` (`font-neo-display`) sin romper `next build`.
 *
 * const nasalization = localFont({
 *   src: "./fonts/nasalization.woff2",
 *   weight: "400",
 *   style: "normal",
 *   display: "swap",
 *   variable: "--font-nasalization",
 * });
 */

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

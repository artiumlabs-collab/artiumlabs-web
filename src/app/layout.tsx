// src/app/layout.tsx
import type { Metadata } from 'next';
import {
  Playfair_Display,
  Orbitron,
  Space_Mono,
  Manrope,
} from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
});

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-orbitron',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-manrope',
});

export const metadata: Metadata = {
  title: 'ArtiumLabs Studio | Más allá de lo Industrial',
  description:
    'Alta Plástica, Alquimia de Taller, Muralismo Monumental y Notaría Criptográfica NFC IDAR desde Cobán, Alta Verapaz, Guatemala.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${playfair.variable} ${orbitron.variable} ${spaceMono.variable} ${manrope.variable}`}
    >
      <body className="font-sans antialiased bg-[#05060A] text-[#FAFAFC] min-h-screen selection:bg-[#FF5500] selection:text-white">
        {children}
      </body>
    </html>
  );
}
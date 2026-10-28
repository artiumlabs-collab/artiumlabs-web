// src/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ArtiumLabs Studio | Más allá de lo Industrial',
  description:
    'Ecosistema Phygital de Arte, Química Aplicada, Muralismo B2B y Certificación NFC IDAR desde Cobán, Alta Verapaz, Guatemala.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased bg-zinc-950 text-zinc-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
// src/app/page.tsx
import { ShieldCheck, Sparkles, Database } from 'lucide-react';
import { calculatePublicArtworkPrice } from '@/types/database';

export default function HomeVerificationPage() {
  const samplePublicPrice = calculatePublicArtworkPrice(1000);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-zinc-950 text-zinc-100">
      <div className="max-w-xl w-full rounded-2xl border border-amber-500/30 bg-zinc-900/80 p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3 text-amber-400">
          <Sparkles className="w-7 h-7" />
          <span className="text-xs font-mono uppercase tracking-widest">
            ArtiumLabs Studio • Cobán, A.V.
          </span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-white">
          Cimientos Next.js 15 + Supabase Activos
        </h1>

        <p className="text-sm text-zinc-400 leading-relaxed">
          El motor de servidor, el Middleware de protección por roles y las reglas fiscales SAT 5% están compilando correctamente.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-start gap-3">
            <Database className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-zinc-400">Base de Datos</p>
              <p className="text-sm font-semibold text-white">26 Tablas + IDAR Trigger</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-zinc-400">Prueba SAT (Obra Q1,000)</p>
              <p className="text-sm font-semibold text-white">Público: Q {samplePublicPrice}.00</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
// src/app/[empresa_slug]/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  Building2,
  Coffee,
  Utensils,
  Globe,
  Calendar,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Users,
  Clock,
} from 'lucide-react';

export default function DynamicEnterpriseMicrositePage() {
  const params = useParams<{ empresa_slug: string }>();
  const slug = (params?.empresa_slug ?? 'go-working').toLowerCase();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estado interactivo para GO-Working Cobán
  const [selectedSpace, setSelectedSpace] = useState<string>('Sala Ejecutiva Bosque Nuboso');
  const [bookingHours, setBookingHours] = useState<number>(3);
  const [memberName, setMemberName] = useState<string>('');

  // Estado interactivo para Aureus 360°
  const [selectedDish, setSelectedDish] = useState<string>(
    'Corte Prime al Carbón con Reducción de Cacao'
  );
  const [tableNumber, setTableNumber] = useState<string>('Mesa 04 • Terraza');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4200);
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link
            href="/enterprise"
            className="inline-flex items-center gap-2 text-xs font-mono-tech text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Artium Enterprise B2B</span>
          </Link>

          <div className="flex gap-2">
            {[
              { id: 'go-working', label: 'GO-Working Cobán' },
              { id: 'aureus', label: 'Aureus 360°' },
              { id: 'adri', label: 'ADRI Alta Verapaz' },
            ].map((item) => (
              <Link
                key={item.id}
                href={`/${item.id}`}
                className={`px-4 py-1.5 rounded-full text-xs font-mono-tech ${
                  slug === item.id
                    ? 'bg-[#FFD000] text-black font-bold'
                    : 'bg-white/5 text-zinc-300'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* ===================================================================
            MICROSITIO 1: GO-WORKING COBÁN (/go-working)
        ==================================================================== */}
        {slug === 'go-working' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#00FF66]/15 border border-[#00FF66]/40">
                <Coffee className="w-3.5 h-3.5 text-[#00FF66]" />
                <span className="font-mono-tech text-[10px] text-[#00FF66]">
                  ECOSISTEMA GO-WORKING COBÁN • UNIFICADO EN SUPABASE
                </span>
              </div>
              <h1 className="font-serif-museum italic text-4xl sm:text-6xl text-white">
                GO-Working Cobán
              </h1>
              <p className="text-sm text-zinc-300 font-light leading-relaxed">
                El centro de innovación, coworking, oficinas privadas y cafetería de especialidad en
                el corazón de Cobán, Alta Verapaz. Reserva tu estación o sala de juntas en tiempo
                real.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    name: 'Hot Desk Individual',
                    rateGtq: 35,
                    perk: 'Fibra Óptica + Café de Especialidad',
                  },
                  {
                    name: 'Sala Ejecutiva Bosque Nuboso',
                    rateGtq: 120,
                    perk: 'Hasta 8 personas + Pantalla 4K',
                  },
                  {
                    name: 'Cabina Privada Zoom/Podcast',
                    rateGtq: 60,
                    perk: 'Aislamiento acústico profesional',
                  },
                ].map((sp) => (
                  <button
                    key={sp.name}
                    type="button"
                    onClick={() => setSelectedSpace(sp.name)}
                    className={`text-left p-5 rounded-2xl border transition-all space-y-2 ${
                      selectedSpace === sp.name
                        ? 'gallery-glass border-[#FFD000]'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{sp.name}</p>
                    <p className="font-neo-display text-lg font-bold text-[#FFD000]">
                      Q {sp.rateGtq} / hora
                    </p>
                    <p className="text-[11px] text-zinc-400">{sp.perk}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border border-[#FFD000]/40 space-y-5">
              <h2 className="font-serif-museum italic text-3xl text-white">
                Reservar Estación en Vivo
              </h2>
              <div className="space-y-3">
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Tu nombre o empresa *"
                  className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
                />
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-300">Horas de Reserva ({selectedSpace})</span>
                    <span className="font-mono-tech text-[#FFD000]">{bookingHours} horas</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={bookingHours}
                    onChange={(e) => setBookingHours(Number(e.target.value))}
                    className="w-full artium-slider"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  showToast(
                    `Reserva confirmada en GO-Working: ${selectedSpace} por ${bookingHours}h.`
                  )
                }
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Confirmar Pase QR de Coworking
              </button>
            </div>
          </div>
        )}

        {/* ===================================================================
            MICROSITIO 2: AUREUS 360° (/aureus)
        ==================================================================== */}
        {slug === 'aureus' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFD000]/15 border border-[#FFD000]/40">
                <Utensils className="w-3.5 h-3.5 text-[#FFD000]" />
                <span className="font-mono-tech text-[10px] text-[#FFD000]">
                  MENÚ INTERACTIVO 360° & COMANDA DIGITAL
                </span>
              </div>
              <h1 className="font-serif-museum italic text-4xl sm:text-6xl text-white">
                Aureus 360°
              </h1>
              <p className="text-sm text-zinc-300 font-light leading-relaxed">
                Alta gastronomía e inspección visual de platillos con orden directa a cocina desde el
                teléfono del comensal.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    dish: 'Corte Prime al Carbón con Reducción de Cacao',
                    price: 'Q 185.00',
                  },
                  {
                    dish: 'Robalo en Costra de Pepitoria y Hierbas de Alta Verapaz',
                    price: 'Q 145.00',
                  },
                ].map((d) => (
                  <button
                    key={d.dish}
                    type="button"
                    onClick={() => setSelectedDish(d.dish)}
                    className={`text-left p-5 rounded-2xl border ${
                      selectedDish === d.dish
                        ? 'gallery-glass border-[#FFD000]'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <p className="font-serif-museum italic text-xl text-white">{d.dish}</p>
                    <p className="font-mono-tech text-xs text-[#00FF66] mt-2">{d.price}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-5">
              <h2 className="font-serif-museum italic text-3xl text-white">
                Comanda Digital a Mesa
              </h2>
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
              />
              <button
                type="button"
                onClick={() =>
                  showToast(`Comanda enviada a cocina: ${selectedDish} (${tableNumber}).`)
                }
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Enviar Orden a Cocina
              </button>
            </div>
          </div>
        )}

        {/* ===================================================================
            MICROSITIO 3: ADRI ALTA VERAPAZ (/adri) o Cualquier Nuevo Slug B2B
        ==================================================================== */}
        {slug !== 'go-working' && slug !== 'aureus' && (
          <div className="gallery-glass rounded-[32px] p-8 sm:p-12 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/20 border border-[#0055FF]">
              <Globe className="w-4 h-4 text-[#00FF66]" />
              <span className="font-mono-tech text-[10px] text-white uppercase">
                PORTAL INSTITUCIONAL ALOJADO EN SUPABASE • /{slug}
              </span>
            </div>
            <h1 className="font-serif-museum italic text-4xl sm:text-6xl text-white capitalize">
              {slug === 'adri' ? 'ADRI Alta Verapaz' : slug.replace(/-/g, ' ')}
            </h1>
            <p className="text-sm text-zinc-300 max-w-2xl font-light leading-relaxed">
              Plataforma de articulación empresarial, directorio de proyectos estratégicos y agenda
              de desarrollo económico para la región norte de Guatemala.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                <Users className="w-5 h-5 text-[#FFD000]" />
                <p className="text-sm font-bold text-white">Directorio de Miembros</p>
                <p className="text-xs text-zinc-400">Empresas e instituciones articuladas</p>
              </div>
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                <Calendar className="w-5 h-5 text-[#00FF66]" />
                <p className="text-sm font-bold text-white">Agenda Regional</p>
                <p className="text-xs text-zinc-400">Mesas técnicas, foros y ruedas de negocio</p>
              </div>
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                <Clock className="w-5 h-5 text-[#0055FF]" />
                <p className="text-sm font-bold text-white">Indicadores de Impacto</p>
                <p className="text-xs text-zinc-400">Seguimiento transparente en tiempo real</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
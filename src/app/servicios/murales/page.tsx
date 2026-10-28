// src/app/servicios/murales/page.tsx
'use client';

import React, { useState } from 'react';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  calculateMuralQuoteGtq,
  GUATEMALA_NIT_REGEX,
  type MuralTier,
} from '@/types/database';
import {
  Sparkles,
  CheckCircle2,
  Printer,
  ShieldCheck,
  MapPin,
  Ruler,
  Layers,
  Send,
  Building2,
  Award,
} from 'lucide-react';

interface MuralTierCard {
  id: MuralTier;
  name: string;
  rateGtq: number;
  subtitle: string;
  idealFor: string;
  specs: string[];
}

const MURAL_TIERS_INFO: MuralTierCard[] = [
  {
    id: 'basico',
    name: 'Plan 01 • Síntesis Gráfica',
    rateGtq: 400,
    subtitle: 'Geometría monumental, lettering corporativo y bloques de alto impacto',
    idealFor: 'Cafeterías, gimnasios, oficinas modernas y señalética monumental',
    specs: [' Sellado acrílico UV', 'Paleta de 4 a 6 tonos planos', 'Entrega ágil'],
  },
  {
    id: 'intermedio',
    name: 'Plan 02 • Ilustrativo Arquitectónico',
    rateGtq: 750,
    subtitle: 'Composición orgánica, volumen atmosférico y narrativa de identidad',
    idealFor: 'Restaurantes turísticos, hoteles boutique y centros culturales (Caso El Peñascal)',
    specs: [
      'Preparación química con Artiumflow',
      'Degradados y veladuras',
      'Barniz protector intemperie',
    ],
  },
  {
    id: 'realista',
    name: 'Plan 03 • Figurativo de Galería',
    rateGtq: 1200,
    subtitle: 'Anatomía, retrato histórico, flora/fauna detallada y profundidad óptica',
    idealFor: 'Lobbies corporativos, municipalidades, museos y residencias de lujo',
    specs: ['Pigmentos de alta permanencia', 'Boceto AR previo', 'Certificación IDAR del mural'],
  },
  {
    id: 'hiperrealista',
    name: 'Plan 04 • Hiperrealismo Monumental',
    rateGtq: 2200,
    subtitle: 'Grado museo de máxima complejidad técnica, trampantojo y textura microscópica',
    idealFor: 'Obras insignia institucionales, coleccionismo arquitectónico y monumentos',
    specs: [
      'Dirección directa por Maestro Fundador',
      'Placa física con chip NFC IDAR',
      'Garantía extendida',
    ],
  },
];

const VERIFIED_B2B_CASES = [
  {
    title: 'Restaurante El Peñascal',
    area: '40.04 m² Auditados',
    location: 'Alta Verapaz, Guatemala',
    tier: 'Intervención Pictórica Monumental',
    summary:
      'Obra mural ejecutada bajo matriz de ingeniería de costos, recubrimiento para clima húmedo y narrativa paisajística de la región.',
    imageUrl:
      'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1000&q=85',
  },
  {
    title: 'Proyecto Cultural JUVEPAZ',
    area: 'Intervención Institucional',
    location: 'Cobán, Alta Verapaz',
    tier: 'Identidad & Memoria Colectiva',
    summary:
      'Articulación visual comunitaria y muralismo formativo con participación del equipo núcleo de ArtiumLabs.',
    imageUrl:
      'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1000&q=85',
  },
  {
    title: 'Intervención Tzalamtún',
    area: 'Patrimonio & Territorio',
    location: 'Alta Verapaz',
    tier: 'Narrativa Biocultural',
    summary:
      'Integración plástica respetuosa del entorno natural e identidad ancestral Maya Q’eqchi’.',
    imageUrl:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1000&q=85',
  },
];

export default function MuralesAndSafB2BPage() {
  const [serviceMode, setServiceMode] = useState<'mural' | 'saf'>('mural');

  // Parámetros del Cotizador de Muralismo
  const [selectedTier, setSelectedTier] = useState<MuralTier>('intermedio');
  const [wallWidthM, setWallWidthM] = useState<number>(7.7);
  const [wallHeightM, setWallHeightM] = useState<number>(5.2);
  const [isOutsideCoban, setIsOutsideCoban] = useState<boolean>(false);
  const [daysOut, setDaysOut] = useState<number>(4);
  const [artistsCount, setArtistsCount] = useState<number>(3);

  // Parámetros de Maquetas Arquitectónicas / Agroforestales SAF
  const [safLengthCm, setSafLengthCm] = useState<number>(120);
  const [safWidthCm, setSafWidthCm] = useState<number>(90);
  const [safComplexity, setSafComplexity] = useState<'topografica' | 'arquitectonica' | 'interactiva'>('arquitectonica');

  // Captura de Lead B2B para Descargar Propuesta Formal PDF
  const [companyName, setCompanyName] = useState<string>('');
  const [contactName, setContactName] = useState<string>('');
  const [contactWhatsapp, setContactWhatsapp] = useState<string>('');
  const [companyNit, setCompanyNit] = useState<string>('CF');
  const [isSavingQuote, setIsSavingQuote] = useState<boolean>(false);
  const [proposalUnlocked, setProposalUnlocked] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cálculo oficial de Muralismo con Factura FEL (división entre 0.95)
  const areaM2 = Number((wallWidthM * wallHeightM).toFixed(2));
  const muralQuote = calculateMuralQuoteGtq({
    areaM2,
    tier: selectedTier,
    daysOut: isOutsideCoban ? daysOut : 0,
    artistsCount,
  });

  // Cálculo de Maqueta SAF (con Factura FEL 5% incluida)
  const safAreaCm2 = safLengthCm * safWidthCm;
  const safFactor =
    safComplexity === 'topografica' ? 0.55 : safComplexity === 'arquitectonica' ? 0.85 : 1.25;
  const safSubtotalGtq = Math.max(2800, Math.round(safAreaCm2 * safFactor));
  const safTotalInvoiceGtq = Math.ceil(safSubtotalGtq / 0.95);

  const finalTotalGtq =
    serviceMode === 'mural' ? muralQuote.totalInvoiceGtq : safTotalInvoiceGtq;
  const requiredDeposit50Gtq = Math.ceil(finalTotalGtq * 0.5);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  const handleUnlockAndPrintProposal = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!contactName.trim() || !contactWhatsapp.trim()) {
      showToast('Ingresa tu nombre y WhatsApp corporativo para emitir la cotización.');
      return;
    }

    if (!GUATEMALA_NIT_REGEX.test(companyNit.trim())) {
      showToast('Ingresa un NIT válido para Guatemala (ej. 1234567-8 o CF).');
      return;
    }

    setIsSavingQuote(true);
    try {
      const response = await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: `${contactName.trim()} (${companyName.trim() || 'B2B'})`,
          whatsapp: contactWhatsapp.trim(),
          email: '',
          client_profile: 'empresa_b2b',
          source_module:
            serviceMode === 'mural' ? 'cotizador_murales_b2b' : 'cotizador_maquetas_saf',
          estimated_value_gtq: finalTotalGtq,
          payload_summary: {
            service_mode: serviceMode,
            area_m2: serviceMode === 'mural' ? areaM2 : safAreaCm2,
            tier: serviceMode === 'mural' ? selectedTier : safComplexity,
            nit_fel: companyNit.trim(),
            total_fel_gtq: finalTotalGtq,
            anticipo_50_gtq: requiredDeposit50Gtq,
          },
        }),
      });

      const resData = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !resData.ok) {
        showToast(resData.error ?? 'Error registrando la propuesta.');
      } else {
        setProposalUnlocked(true);
        showToast('Propuesta B2B registrada. Abriendo documento oficial para PDF...');
        window.setTimeout(() => {
          window.print();
        }, 500);
      }
    } catch {
      showToast('Error de red.');
    } finally {
      setIsSavingQuote(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 right-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 left-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-sm gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <div className="print:hidden">
        <AdaptiveNavbar />
      </div>

      <main className="relative z-10 pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-16 print:pt-6">
        {/* Encabezado */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                INGENIERÍA PICTÓRICA B2B • FACTURACIÓN ELECTRÓNICA FEL
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Muralismo &{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Maquetas SAF.
              </span>
            </h1>
          </div>

          {/* Selector Muralismo vs Maquetas SAF */}
          <div className="inline-flex p-1.5 rounded-full bg-white/[0.04] border border-white/15 print:hidden">
            <button
              type="button"
              onClick={() => setServiceMode('mural')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                serviceMode === 'mural'
                  ? 'bg-[#FF5500] text-black shadow-lg shadow-[#FF5500]/30'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Muralismo Monumental (m²)
            </button>
            <button
              type="button"
              onClick={() => setServiceMode('saf')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                serviceMode === 'saf'
                  ? 'bg-[#0055FF] text-white shadow-lg shadow-[#0055FF]/30'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Maquetas Arquitectónicas & SAF
            </button>
          </div>
        </div>

        {/* ===================================================================
            COTIZADOR EJECUTIVO EN PROPORCIÓN ÁUREA (7 COLS CONTROLES / 5 COLS PROPUESTA)
        ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* 61.8% (7 Columnas): Configurador Técnico */}
          <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-8">
            {serviceMode === 'mural' ? (
              <>
                <div className="space-y-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#FFD000]">
                    PASO 01 • SELECCIONA LA ESCALA PLÁSTICA
                  </span>
                  <h2 className="font-serif-museum italic text-3xl text-white">
                    Los 4 Planes de Intervención Mural
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {MURAL_TIERS_INFO.map((tier) => {
                    const active = selectedTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedTier(tier.id)}
                        className={`text-left p-5 rounded-2xl border transition-all space-y-2 ${
                          active
                            ? 'bg-gradient-to-br from-[#0055FF]/25 to-[#FF5500]/20 border-[#FFD000] shadow-xl'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-neo-display text-xs font-bold text-white">
                            {tier.name}
                          </span>
                          <span className="font-mono-tech text-xs text-[#FFD000]">
                            Q {tier.rateGtq}/m²
                          </span>
                        </div>
                        <p className="text-xs text-zinc-300 font-light">{tier.subtitle}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Sliders de Dimensiones en Metros */}
                <div className="space-y-5 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs uppercase text-[#00FF66] flex items-center gap-2">
                      <Ruler className="w-4 h-4" />
                      PASO 02 • DIMENSIONES DEL MURO
                    </span>
                    <span className="font-neo-display text-lg font-bold text-white">
                      Superficie: {areaM2} m²
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-zinc-300">Ancho del Muro</span>
                        <span className="font-mono-tech text-[#FFD000]">{wallWidthM} m</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={25}
                        step={0.1}
                        value={wallWidthM}
                        onChange={(e) => setWallWidthM(Number(e.target.value))}
                        className="w-full artium-slider"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-zinc-300">Alto del Muro</span>
                        <span className="font-mono-tech text-[#FFD000]">{wallHeightM} m</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={12}
                        step={0.1}
                        value={wallHeightM}
                        onChange={(e) => setWallHeightM(Number(e.target.value))}
                        className="w-full artium-slider"
                      />
                    </div>
                  </div>
                </div>

                {/* Logística y Viáticos fuera de Cobán */}
                <div className="pt-4 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-300 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#FF5500]" />
                      ¿El proyecto se ubica fuera de Cobán / San Pedro Carchá?
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsOutsideCoban((prev) => !prev)}
                      className={`px-4 py-1.5 rounded-full text-xs font-mono-tech ${
                        isOutsideCoban
                          ? 'bg-[#FF5500] text-black font-bold'
                          : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {isOutsideCoban ? 'Sí, incluir logística foránea' : 'No, en sede local'}
                    </button>
                  </div>

                  {isOutsideCoban && (
                    <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-black/50 border border-white/10">
                      <div>
                        <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                          Días estimados en sitio
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={daysOut}
                          onChange={(e) => setDaysOut(Math.max(1, Number(e.target.value)))}
                          className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                          Integrantes de cuadrilla
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={artistsCount}
                          onChange={(e) => setArtistsCount(Math.max(1, Number(e.target.value)))}
                          className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Modo Maquetas Arquitectónicas y Agroforestales SAF */
              <div className="space-y-6">
                <div className="space-y-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#00FF66]">
                    MODELADO TRIDIMENSIONAL DE PRECISIÓN
                  </span>
                  <h2 className="font-serif-museum italic text-3xl text-white">
                    Maquetas Arquitectónicas, Topográficas & SAF
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'topografica', label: 'Topográfica / SAF', rate: 'Curvas de nivel y flora' },
                      { id: 'arquitectonica', label: 'Arquitectónica', rate: 'Estructuras a escala' },
                      { id: 'interactiva', label: 'Museo c/ Iluminación', rate: 'LEDs + NFC IDAR' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSafComplexity(item.id)}
                      className={`p-4 rounded-2xl border text-left ${
                        safComplexity === item.id
                          ? 'bg-[#0055FF]/30 border-[#FFD000]'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <p className="text-xs font-bold text-white">{item.label}</p>
                      <p className="text-[11px] text-zinc-400 mt-1">{item.rate}</p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span>Largo de la Base</span>
                      <span className="font-mono-tech text-[#FFD000]">{safLengthCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={250}
                      value={safLengthCm}
                      onChange={(e) => setSafLengthCm(Number(e.target.value))}
                      className="w-full artium-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span>Ancho de la Base</span>
                      <span className="font-mono-tech text-[#FFD000]">{safWidthCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={200}
                      value={safWidthCm}
                      onChange={(e) => setSafWidthCm(Number(e.target.value))}
                      className="w-full artium-slider"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 38.2% (5 Columnas): Resumen de Propuesta Formal + Descarga PDF */}
          <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border-2 border-[#FFD000]/40 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                  COTIZACIÓN EJECUTIVA ARTIUMLABS
                </span>
                <h3 className="font-serif-museum italic text-2xl text-white">
                  Propuesta Llave en Mano
                </h3>
              </div>
              <Building2 className="w-6 h-6 text-[#FFD000]" />
            </div>

            <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-3">
              <div className="flex justify-between text-xs text-zinc-300">
                <span>Modalidad:</span>
                <span className="font-mono-tech text-white uppercase">
                  {serviceMode === 'mural' ? `Mural • ${selectedTier}` : `Maqueta • ${safComplexity}`}
                </span>
              </div>
              <div className="flex justify-between text-xs text-zinc-300">
                <span>Superficie / Escala:</span>
                <span className="font-mono-tech text-white">
                  {serviceMode === 'mural' ? `${areaM2} m²` : `${safLengthCm} × ${safWidthCm} cm`}
                </span>
              </div>
              <div className="flex justify-between text-xs text-zinc-300">
                <span>Insumos Químicos & Sellado UV:</span>
                <span className="font-mono-tech text-[#00FF66]">Incluidos</span>
              </div>
              <div className="flex justify-between text-xs text-zinc-300">
                <span>Factura Electrónica en Línea (FEL SAT):</span>
                <span className="font-mono-tech text-[#FFD000]">Incluida</span>
              </div>

              <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                <span className="font-mono-tech text-[11px] uppercase text-zinc-400">
                  INVERSIÓN TOTAL FACTURADA
                </span>
                <span className="font-neo-display text-3xl font-extrabold text-[#FFD000]">
                  Q {finalTotalGtq.toLocaleString()}.00
                </span>
              </div>

              <div className="pt-1 flex justify-between text-xs text-[#00FF66] font-mono-tech">
                <span>Anticipo para inicio de obra (50%):</span>
                <span>Q {requiredDeposit50Gtq.toLocaleString()}.00</span>
              </div>
            </div>

            {/* Formulario de Desbloqueo de Propuesta Formal PDF */}
            <form
              onSubmit={(e) => void handleUnlockAndPrintProposal(e)}
              className="space-y-3 print:hidden"
            >
              <p className="text-xs text-zinc-300 font-light">
                Ingresa los datos de tu empresa o institución para emitir y descargar la propuesta
                formal membretada en PDF:
              </p>

              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Empresa / Hotel / Municipalidad"
                className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Tu nombre y cargo *"
                  className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="tel"
                  required
                  value={contactWhatsapp}
                  onChange={(e) => setContactWhatsapp(e.target.value)}
                  placeholder="WhatsApp Corporativo *"
                  className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <input
                type="text"
                value={companyNit}
                onChange={(e) => setCompanyNit(e.target.value)}
                placeholder="NIT para Factura FEL (ej. 1234567-8 o CF)"
                className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
              />

              <button
                type="submit"
                disabled={isSavingQuote}
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>
                  {isSavingQuote
                    ? 'Generando Expediente...'
                    : 'Emitir y Descargar Propuesta en PDF'}
                </span>
              </button>
            </form>

            {proposalUnlocked && (
              <div className="p-3.5 rounded-xl bg-[#00FF66]/15 border border-[#00FF66]/40 text-xs text-[#00FF66] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Propuesta oficial emitida a nombre de {companyName || contactName}.</span>
              </div>
            )}
          </div>
        </div>

        {/* ===================================================================
            EXPEDIENTE DE CASOS REALES VERIFICADOS EN ALTA VERAPAZ
        ==================================================================== */}
        <section className="space-y-8 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.25em] text-[#FFD000]">
                OBRA EJECUTADA Y AUDITADA
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-white mt-1">
                Expediente Comprobable en{' '}
                <span className="font-serif-museum italic font-normal text-[#FF5500]">
                  Alta Verapaz
                </span>
              </h2>
            </div>
            <span className="font-mono-tech text-xs text-[#00FF66] flex items-center gap-1.5">
              <Award className="w-4 h-4" /> Garantía estructural y cromática
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {VERIFIED_B2B_CASES.map((project) => (
              <div
                key={project.title}
                className="gallery-card-glass rounded-[28px] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent" />
                    <span className="absolute top-4 left-4 neo-dock px-3 py-1 rounded-full font-mono-tech text-[10px] text-[#00FF66]">
                      {project.area}
                    </span>
                  </div>
                  <div className="p-6 space-y-2">
                    <span className="font-mono-tech text-[10px] uppercase text-[#FFD000]">
                      {project.tier} • {project.location}
                    </span>
                    <h3 className="font-serif-museum italic text-2xl text-white">
                      {project.title}
                    </h3>
                    <p className="text-xs text-zinc-300 font-light leading-relaxed">
                      {project.summary}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
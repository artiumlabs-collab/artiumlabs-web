// src/app/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  calculatePublicArtworkPrice,
  calculateMuralQuoteGtq,
  type ClientProfileType,
} from '@/types/database';
import {
  Sparkles,
  FlaskConical,
  Building2,
  GraduationCap,
  Gem,
  Palette,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  Send,
  X,
  CheckCircle2,
  Compass,
  Layers,
  QrCode,
} from 'lucide-react';

interface SpatialProfile {
  id: ClientProfileType;
  tabLabel: string;
  eyebrow: string;
  headline: string;
  description: string;
  primaryRoute: string;
  primaryLabel: string;
  secondaryRoute: string;
  secondaryLabel: string;
  kpis: { label: string; value: string }[];
}

const SPATIAL_PROFILES: SpatialProfile[] = [
  {
    id: 'empresa_b2b',
    tabLabel: '01. Empresas & B2B',
    eyebrow: 'MURALISMO MONUMENTAL • MAQUETAS SAF • ENTERPRISE',
    headline: 'Arquitectura visual y plataformas para marcas e instituciones.',
    description:
      'Ejecutamos obra mural auditada con garantía estructural (El Peñascal 40.04 m², JUVEPAZ, Tzalamtún) y micrositios corporativos unificados bajo facturación electrónica FEL.',
    primaryRoute: '/servicios/murales',
    primaryLabel: 'Abrir Cotizador B2B',
    secondaryRoute: '/enterprise',
    secondaryLabel: 'Explorar Artium Enterprise',
    kpis: [
      { label: 'Planes Muralismo', value: 'Desde Q 400 / m²' },
      { label: 'Régimen Fiscal', value: 'Factura FEL 5% SAT' },
      { label: 'SaaS Corporativo', value: 'Q 150 – Q 350 / mes' },
    ],
  },
  {
    id: 'familia_academia',
    tabLabel: '02. Academia RENAS',
    eyebrow: 'FORMACIÓN ARTÍSTICA SEGURA • SÁBADOS EN COBÁN & ONLINE',
    headline: 'Educación plástica con docentes certificados RENAS vigente.',
    description:
      'Talleres sabatinos presenciales en Cobán y cursos digitales bajo las 30 normas de gobernanza y protección infantil de ArtiumLabs Studio, con diplomas verificables por QR.',
    primaryRoute: '/academia',
    primaryLabel: 'Reservar Cupo Sabatino',
    secondaryRoute: '/repositorio',
    secondaryLabel: 'Archivo Cultural Q’eqchi’',
    kpis: [
      { label: 'Sábado c/ Materiales', value: 'Q 150.00 / sesión' },
      { label: 'Sábado s/ Materiales', value: 'Q 50.00 / sesión' },
      { label: 'Seguridad Docente', value: '100% RENAS Vigente' },
    ],
  },
  {
    id: 'coleccionista',
    tabLabel: '03. Coleccionistas',
    eyebrow: 'GALERÍA SOBERANA • ARTESANÍA DE ORIGEN • NOTARÍA NFC IDAR',
    headline: 'Obra original con cadena de custodia criptográfica.',
    description:
      'Cada pieza incorpora un chip NFC en el reverso vinculado al registro inmutable IDAR, certificado de autenticidad COA en PDF y acceso al mercado secundario con regalías de autor.',
    primaryRoute: '/galeria',
    primaryLabel: 'Entrar a la Galería',
    secondaryRoute: '/idar/JCCA-OL-2026-001',
    secondaryLabel: 'Verificar Obra NFC',
    kpis: [
      { label: 'Trazabilidad', value: 'Chip NFC + QR COA' },
      { label: 'Mercado Secundario', value: 'Reventa Verificada' },
      { label: 'Envío Asegurado', value: 'Forza / Boxful GT' },
    ],
  },
  {
    id: 'artista',
    tabLabel: '04. Artistas & SaaS',
    eyebrow: 'SUITE DE 8 APPS GRATUITAS • QUÍMICA DE AUTOR • CREATOR STUDIO',
    headline: 'Ingeniería química y herramientas ópticas para tu taller.',
    description:
      'Accede gratis a Cámara Lúcida WebRTC, MuralMapper AR y Contratos Legales GT. Formula con Luminóleo y Artiumflow y certifica tu catálogo con chips NFC desde Q 20.',
    primaryRoute: '/herramientas',
    primaryLabel: 'Abrir Suite de 8 Apps',
    secondaryRoute: '/studio',
    secondaryLabel: 'Ir a Creator Studio',
    kpis: [
      { label: 'Chip NFC Suelto', value: 'Q 20.00 c/u' },
      { label: 'Pack IDAR Completo', value: 'Q 100.00 (NFC + COA)' },
      { label: 'Química Artium', value: 'Luminóleo & Artiumflow' },
    ],
  },
];

export default function ArtiumLabsLuxuryOSPage() {
  // Iluminación Espacial Reactiva al Cursor (Spotlight Effect)
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 600, y: 300 });

  // Perfil activo en la Consola Espacial (Divulgación Progresiva sin saturación)
  const [activeProfile, setActiveProfile] = useState<SpatialProfile>(SPATIAL_PROFILES[0]);
  const [discoveryModalOpen, setDiscoveryModalOpen] = useState<boolean>(false);

  // Estado del Instrumento Químico Mixelab
  const [mediumType, setMediumType] = useState<'luminoleo' | 'artiumflow'>('luminoleo');
  const [canvasWidthCm, setCanvasWidthCm] = useState<number>(60);
  const [canvasHeightCm, setCanvasHeightCm] = useState<number>(80);
  const [layerCoverage, setLayerCoverage] = useState<'veladura' | 'media' | 'empaste'>('media');

  // Estado del Asistente Espacial (Leads -> Supabase + n8n)
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [leadName, setLeadName] = useState<string>('');
  const [leadWhatsapp, setLeadWhatsapp] = useState<string>('');
  const [leadProfile, setLeadProfile] = useState<ClientProfileType>('empresa_b2b');
  const [leadNotes, setLeadNotes] = useState<string>('');
  const [isSubmittingLead, setIsSubmittingLead] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cálculos de precisión Mixelab
  const areaCm2 = canvasWidthCm * canvasHeightCm;
  const layerFactor =
    layerCoverage === 'veladura' ? 0.0022 : layerCoverage === 'media' ? 0.004 : 0.0068;
  const recommendedMl = Number(Math.max(1.5, areaCm2 * layerFactor).toFixed(1));
  const recommendedDrops = Math.ceil(recommendedMl * 20);
  const flaskFillPercent = Math.min(90, Math.max(20, Math.round((recommendedMl / 60) * 100)));

  // Cálculos financieros auditados
  const sampleMuralPeñascal = calculateMuralQuoteGtq({
    areaM2: 40.04,
    tier: 'intermedio',
    daysOut: 0,
    artistsCount: 3,
  });
  const samplePublicArtwork = calculatePublicArtworkPrice(1500);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  const handleLeadSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!leadName.trim() || !leadWhatsapp.trim()) {
      showToast('Ingresa tu nombre y WhatsApp para continuar.');
      return;
    }

    setIsSubmittingLead(true);
    try {
      const response = await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: leadName.trim(),
          whatsapp: leadWhatsapp.trim(),
          email: '',
          client_profile: leadProfile,
          source_module: 'luxury_os_home',
          estimated_value_gtq: leadProfile === 'empresa_b2b' ? 12000 : 250,
          payload_summary: {
            notes: leadNotes.trim() || 'Consulta desde LuxuryOS Home',
            mixelab_medium: mediumType,
            canvas_cm2: areaCm2,
          },
        }),
      });

      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        showToast(result.error ?? 'Error al registrar. Intenta nuevamente.');
      } else {
        showToast('Solicitud encriptada y registrada en ArtiumLabs OS.');
        setLeadName('');
        setLeadWhatsapp('');
        setLeadNotes('');
        setChatOpen(false);
      }
    } catch {
      showToast('Error de conexión con el servidor.');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen bg-[#050507] text-zinc-100 relative overflow-hidden selection:bg-amber-400 selection:text-black"
    >
      {/* Luz Ambiental Dinámica que sigue el Cursor (Spotlight LuxuryOS) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(650px circle at ${mousePos.x}px ${mousePos.y}px, rgba(245, 158, 11, 0.075), transparent 45%)`,
        }}
      />

      {/* Orbes Atmosféricos de Fondo */}
      <div className="pointer-events-none fixed -top-48 left-1/4 w-[520px] h-[520px] rounded-full bg-amber-500/[0.06] blur-[130px] animate-orb" />
      <div className="pointer-events-none fixed top-1/2 -right-40 w-[460px] h-[460px] rounded-full bg-emerald-500/[0.05] blur-[140px] animate-orb" />

      {/* Toast Flotante de Cristal */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 max-w-sm luxury-glass rounded-2xl px-4 py-3 flex items-center gap-3 border border-amber-400/40">
          <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
          <p className="text-xs font-medium text-zinc-100">{toastMessage}</p>
        </div>
      )}

      {/* Cápsula Espacial Flotante (Adaptive Dock) */}
      <AdaptiveNavbar onOpenDiscoveryModal={() => setDiscoveryModalOpen(true)} />

      {/* =====================================================================
          SECCIÓN 1: HERO ESPACIAL MINIMALISTA (MÁXIMO AIRE Y JERARQUÍA VISUAL)
      ====================================================================== */}
      <section className="relative z-10 pt-36 pb-16 sm:pt-44 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.03] border border-white/10 backdrop-blur-xl">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-300">
              PHYGITAL LUXURY OS • COBÁN, GUATEMALA
            </span>
          </div>

          <h1 className="text-5xl sm:text-7xl lg:text-8xl font-extrabold tracking-[-0.04em] text-white leading-[0.98]">
            Más allá de lo{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-emerald-300">
              Industrial.
            </span>
          </h1>

          <p className="text-base sm:text-xl text-zinc-400 max-w-2xl mx-auto font-light leading-relaxed">
            Donde la alta plástica, la química de autor y el muralismo monumental convergen con la
            certificación biométrica y criptográfica <span className="text-zinc-200">IDAR NFC</span>.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => setDiscoveryModalOpen(true)}
              className="uiverse-cta px-7 py-4 rounded-full text-sm font-bold flex items-center gap-2.5"
            >
              <Compass className="w-4 h-4" />
              <span>Iniciar Descubrimiento</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href="#mixelab-instrument"
              className="px-7 py-4 rounded-full text-sm font-medium text-zinc-200 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 backdrop-blur-xl transition-all flex items-center gap-2"
            >
              <FlaskConical className="w-4 h-4 text-emerald-400" />
              <span>Instrumento Mixelab</span>
            </a>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 2: VENTANA ESPACIAL INTERACTIVA (LOS 4 PERFILES SIN SATURACIÓN)
      ====================================================================== */}
      <section className="relative z-10 py-8 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Selector tipo Píldoras VisionOS */}
          <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-full spatial-dock max-w-fit mx-auto">
            {SPATIAL_PROFILES.map((profile) => {
              const isSelected = activeProfile.id === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setActiveProfile(profile)}
                  className={`px-4 sm:px-5 py-2 rounded-full text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black font-semibold shadow-lg shadow-amber-500/25'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {profile.tabLabel}
                </button>
              );
            })}
          </div>

          {/* Escenario Único de Cristal Esmerilado (Muestra solo el perfil activo) */}
          <div className="luxury-glass rounded-[32px] p-8 sm:p-12 transition-all duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300 block">
                  {activeProfile.eyebrow}
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                  {activeProfile.headline}
                </h2>
                <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-light">
                  {activeProfile.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <Link
                    href={activeProfile.primaryRoute}
                    className="uiverse-cta px-6 py-3 rounded-full text-xs font-bold flex items-center gap-2"
                  >
                    <span>{activeProfile.primaryLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={activeProfile.secondaryRoute}
                    className="px-5 py-3 rounded-full text-xs font-medium text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all"
                  >
                    {activeProfile.secondaryLabel}
                  </Link>
                </div>
              </div>

              {/* Panel de Métricas Limpias del Perfil */}
              <div className="lg:col-span-5 grid grid-cols-1 gap-3">
                {activeProfile.kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.07] flex items-center justify-between"
                  >
                    <span className="text-xs text-zinc-400">{kpi.label}</span>
                    <span className="text-sm font-mono font-semibold text-white">{kpi.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 3: INSTRUMENTO CIENTÍFICO MIXELAB (DISEÑO DE PRECISIÓN)
      ====================================================================== */}
      <section id="mixelab-instrument" className="relative z-10 py-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="luxury-glass rounded-[32px] p-8 sm:p-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-white/[0.08]">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                  LABORATORIO QUÍMICO INTERACTIVO
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Dosificador Óptico Mixelab
                </h2>
              </div>

              {/* Selector de Fórmula */}
              <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/10">
                <button
                  type="button"
                  onClick={() => setMediumType('luminoleo')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                    mediumType === 'luminoleo'
                      ? 'bg-amber-400 text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Luminóleo (Óleo)
                </button>
                <button
                  type="button"
                  onClick={() => setMediumType('artiumflow')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                    mediumType === 'artiumflow'
                      ? 'bg-emerald-400 text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Artiumflow (Acrílico)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 items-center">
              {/* Visualización del Matraz de Cristal */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-3xl bg-black/40 border border-white/[0.06]">
                <div className="relative w-32 h-36 flex items-center justify-center">
                  <svg viewBox="0 0 100 120" className="w-full h-full">
                    <defs>
                      <clipPath id="luxuryFlaskClip">
                        <path d="M38 10 H62 V38 L88 98 C91 105 86 112 78 112 H22 C14 112 9 105 12 98 L38 38 Z" />
                      </clipPath>
                    </defs>
                    <g clipPath="url(#luxuryFlaskClip)">
                      <rect
                        x="0"
                        y={115 - flaskFillPercent}
                        width="100"
                        height={flaskFillPercent + 10}
                        fill={mediumType === 'luminoleo' ? '#fbbf24' : '#34d399'}
                        fillOpacity="0.38"
                      />
                      <circle
                        cx="45"
                        cy={102 - flaskFillPercent * 0.35}
                        r="2.5"
                        fill="#ffffff"
                        fillOpacity="0.7"
                      />
                      <circle
                        cx="58"
                        cy={94 - flaskFillPercent * 0.5}
                        r="1.8"
                        fill="#ffffff"
                        fillOpacity="0.5"
                      />
                    </g>
                    <path
                      d="M38 10 H62 V38 L88 98 C91 105 86 112 78 112 H22 C14 112 9 105 12 98 L38 38 Z"
                      fill="none"
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth="2.2"
                    />
                  </svg>
                </div>

                <div className="text-center mt-3">
                  <p className="text-3xl font-extrabold text-white tracking-tight">
                    {recommendedMl} <span className="text-base font-normal text-amber-300">ml</span>
                  </p>
                  <p className="text-xs font-mono text-zinc-400 mt-0.5">
                    {recommendedDrops} gotas • Superficie {areaCm2.toLocaleString()} cm²
                  </p>
                </div>
              </div>

              {/* Controles de Precisión */}
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-zinc-400">Ancho del Soporte</span>
                      <span className="font-mono text-white">{canvasWidthCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={200}
                      value={canvasWidthCm}
                      onChange={(e) => setCanvasWidthCm(Number(e.target.value))}
                      className="w-full spatial-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-zinc-400">Alto del Soporte</span>
                      <span className="font-mono text-white">{canvasHeightCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={200}
                      value={canvasHeightCm}
                      onChange={(e) => setCanvasHeightCm(Number(e.target.value))}
                      className="w-full spatial-slider"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {(['veladura', 'media', 'empaste'] as const).map((layer) => (
                    <button
                      key={layer}
                      type="button"
                      onClick={() => setLayerCoverage(layer)}
                      className={`py-2.5 rounded-2xl text-xs font-mono uppercase transition-all ${
                        layerCoverage === layer
                          ? 'bg-white/15 text-white border border-white/25'
                          : 'bg-white/[0.03] text-zinc-500 border border-white/[0.06] hover:text-zinc-300'
                      }`}
                    >
                      {layer}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <Link
                    href="/taller"
                    className="uiverse-cta px-6 py-3 rounded-full text-xs font-bold"
                  >
                    Adquirir Kit Químico + 3 Chips NFC
                  </Link>
                  <Link
                    href="/herramientas/mixelab"
                    className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1"
                  >
                    <span>Abrir Laboratorio Completo</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 4: BENTO GRID ESPACIAL DE LOS 6 ECOSISTEMAS
      ====================================================================== */}
      <section className="relative z-10 py-16 px-4 sm:px-6 max-w-6xl mx-auto space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
            ARQUITECTURA MODULAR
          </span>
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Ecosistema Unificado ArtiumLabs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <Link
            href="/galeria"
            className="luxury-glass-interactive rounded-3xl p-7 flex flex-col justify-between group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                  <QrCode className="w-5 h-5 text-amber-300" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-amber-300 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-white">Galería & Notaría IDAR</h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">
                Obra original, artesanía de origen y verificación NFC. Transparencia fiscal SAT (Ej:
                Obra Q 1,500 ➔ Público Q {samplePublicArtwork}).
              </p>
            </div>
            <span className="text-[11px] font-mono text-amber-300/90 pt-6 block">
              /galeria • /idar/[code]
            </span>
          </Link>

          <Link
            href="/servicios/murales"
            className="luxury-glass-interactive rounded-3xl p-7 flex flex-col justify-between group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-emerald-300" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-emerald-300 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-white">Muralismo B2B & Taller</h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">
                4 planes de muralismo y maquetas SAF. Referencia auditada El Peñascal (40.04 m²): Q{' '}
                {sampleMuralPeñascal.totalInvoiceGtq.toLocaleString()} FEL incluido.
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-300/90 pt-6 block">
              /servicios/murales • /taller
            </span>
          </Link>

          <Link
            href="/herramientas"
            className="luxury-glass-interactive rounded-3xl p-7 flex flex-col justify-between group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <Palette className="w-5 h-5 text-purple-300" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-purple-300 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-white">Suite SaaS (8 Herramientas)</h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">
                Cámara Lúcida v21.1 WebRTC, MuralMapper AR, Simulador Áureo, Cotizador Paramétrico y
                Contratos Legales GT (Decreto 33-98).
              </p>
            </div>
            <span className="text-[11px] font-mono text-purple-300/90 pt-6 block">
              /herramientas/*
            </span>
          </Link>

          <Link
            href="/academia"
            className="luxury-glass-interactive rounded-3xl p-7 flex flex-col justify-between group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-amber-300" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-amber-300 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-white">Academia RENAS & Archivo</h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">
                Sábados presenciales en Cobán (Q 150 / Q 50) con docentes RENAS vigente y Artium
                Explorer conectado a Internet Archive.
              </p>
            </div>
            <span className="text-[11px] font-mono text-amber-300/90 pt-6 block">
              /academia • /repositorio
            </span>
          </Link>

          <Link
            href="/enterprise"
            className="luxury-glass-interactive rounded-3xl p-7 flex flex-col justify-between group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                  <Layers className="w-5 h-5 text-cyan-300" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-cyan-300 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-white">Artium Enterprise B2B</h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">
                Micrositios corporativos dinámicos (/go-working, /aureus, /adri) y transparencia de
                las 30 normas institucionales.
              </p>
            </div>
            <span className="text-[11px] font-mono text-cyan-300/90 pt-6 block">
              /enterprise • /planes-y-privacidad
            </span>
          </Link>

          <Link
            href="/studio"
            className="luxury-glass-interactive rounded-3xl p-7 flex flex-col justify-between group"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-center">
                  <Gem className="w-5 h-5 text-zinc-200" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-white">Bóveda, Studio & Admin ERP</h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-light">
                Paneles privados protegidos por rol: subida de obra, Bóveda KYC con OCR de DPI, 5
                medallas y control de cuadrillas (Q 80/h).
              </p>
            </div>
            <span className="text-[11px] font-mono text-zinc-300 pt-6 block">
              /boveda • /studio • /admin
            </span>
          </Link>
        </div>
      </section>

      {/* =====================================================================
          MODAL ESPACIAL DE DESCUBRIMIENTO (4 PERFILES)
      ====================================================================== */}
      {discoveryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-2xl">
          <div className="max-w-3xl w-full luxury-glass rounded-[32px] p-6 sm:p-10 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300">
                  NAVEGACIÓN GUIADA LUXURY OS
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  Selecciona tu ruta de ingreso
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDiscoveryModalOpen(false)}
                className="p-2 rounded-full bg-white/[0.05] text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPATIAL_PROFILES.map((prof) => (
                <Link
                  key={prof.id}
                  href={prof.primaryRoute}
                  onClick={() => setDiscoveryModalOpen(false)}
                  className="p-5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-amber-400/40 transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{prof.tabLabel}</span>
                    <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-300 group-hover:translate-x-1 transition-all" />
                  </div>
                  <p className="text-xs text-zinc-400 font-light leading-relaxed">
                    {prof.headline}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ORBE FLOTANTE DEL ASISTENTE ESPACIAL (SUPABASE LEADS + N8N)
      ====================================================================== */}
      <div className="fixed bottom-6 right-6 z-40">
        {chatOpen ? (
          <div className="w-80 sm:w-96 luxury-glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-semibold text-white">Concierge ArtiumLabs OS</span>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleLeadSubmit(e)} className="space-y-3">
              <select
                value={leadProfile}
                onChange={(e) => setLeadProfile(e.target.value as ClientProfileType)}
                className="w-full rounded-2xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-xs text-white"
              >
                <option value="empresa_b2b">Empresa / Municipalidad (Murales / B2B)</option>
                <option value="familia_academia">Padre de Familia / Alumno (Academia)</option>
                <option value="coleccionista">Coleccionista / Comprador</option>
                <option value="artista">Artista / Artesano (Química / NFC)</option>
              </select>

              <input
                type="text"
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Tu nombre completo *"
                className="w-full rounded-2xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
              />

              <input
                type="tel"
                required
                value={leadWhatsapp}
                onChange={(e) => setLeadWhatsapp(e.target.value)}
                placeholder="WhatsApp (Guatemala) *"
                className="w-full rounded-2xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
              />

              <input
                type="text"
                value={leadNotes}
                onChange={(e) => setLeadNotes(e.target.value)}
                placeholder="¿En qué proyecto te acompañamos?"
                className="w-full rounded-2xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
              />

              <button
                type="submit"
                disabled={isSubmittingLead}
                className="uiverse-cta w-full py-3 rounded-full text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmittingLead ? 'Sincronizando...' : 'Recibir Dossier en WhatsApp'}</span>
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="spatial-dock px-5 py-3 rounded-full text-xs font-medium text-white hover:border-amber-400/50 transition-all flex items-center gap-2.5"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
            <span>Concierge IA</span>
          </button>
        )}
      </div>
    </div>
  );
}
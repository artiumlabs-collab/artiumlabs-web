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
  MessageSquare,
  Send,
  X,
  CheckCircle2,
  Compass,
  Layers,
  Award,
  QrCode,
} from 'lucide-react';

interface ProfileCardOption {
  id: ClientProfileType;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  primaryRoute: string;
  primaryLabel: string;
  secondaryRoute: string;
  secondaryLabel: string;
  highlightMetric: string;
}

const DISCOVERY_PROFILES: ProfileCardOption[] = [
  {
    id: 'empresa_b2b',
    title: '1. Empresas, Hoteles y Municipalidades',
    subtitle: 'Muralismo Monumental B2B, Maquetas SAF y Micrositios Enterprise',
    badge: 'Facturación FEL 5% SAT',
    description:
      'Transformamos espacios comerciales e institucionales con muralismo auditado (El Peñascal 40.04 m², JUVEPAZ, Tzalamtún) y plataformas digitales B2B llave en mano.',
    primaryRoute: '/servicios/murales',
    primaryLabel: 'Cotizar Mural o Maqueta',
    secondaryRoute: '/enterprise',
    secondaryLabel: 'Ver Artium Enterprise',
    highlightMetric: 'Planes desde Q 400 / m² con garantía y factura FEL',
  },
  {
    id: 'familia_academia',
    title: '2. Padres de Familia y Alumnos',
    subtitle: 'Academia Bimodal de Arte (Sábados en Cobán + Cursos Online)',
    badge: '100% Docentes con RENAS Vigente',
    description:
      'Formación artística segura y estructurada para niños, jóvenes y adultos. Talleres sabatinos presenciales en Cobán y cursos grabados con diploma verificable QR.',
    primaryRoute: '/academia',
    primaryLabel: 'Reservar Cupo Sabatino / Online',
    secondaryRoute: '/repositorio',
    secondaryLabel: 'Explorar Archivo Cultural Q’eqchi’',
    highlightMetric: 'Sábados: Q 150 c/materiales o Q 50 s/materiales',
  },
  {
    id: 'coleccionista',
    title: '3. Coleccionistas y Compradores',
    subtitle: 'Galería Soberana, Artesanía de Origen y Notaría Digital IDAR',
    badge: 'Certificación Phygital NFC',
    description:
      'Adquiere obra original y artesanía de Alta Verapaz con cadena de custodia inmutable, chip NFC en el reverso, certificado COA en PDF y mercado secundario.',
    primaryRoute: '/galeria',
    primaryLabel: 'Entrar a la Galería Obsidian',
    secondaryRoute: '/idar/JCCA-OL-2026-001',
    secondaryLabel: 'Probar Verificador NFC IDAR',
    highlightMetric: 'Regalías transparentes y trazabilidad criptográfica',
  },
  {
    id: 'artista',
    title: '4. Artistas Visuales y Artesanos',
    subtitle: 'Suite SaaS de 8 Herramientas Gratuitas, Química y Creator Studio',
    badge: 'Cámara Lúcida + Mixelab + NFC',
    description:
      'Potencia tu taller con Luminóleo y Artiumflow, certifica tus obras con chips NFC desde Q 20.00 y usa gratis nuestra Cámara Lúcida WebRTC, ArtiumMapper AR y Contratos GT.',
    primaryRoute: '/herramientas',
    primaryLabel: 'Abrir Suite de 8 Herramientas',
    secondaryRoute: '/studio',
    secondaryLabel: 'Ir a Creator Studio',
    highlightMetric: 'Chip NFC suelto Q 20.00 • Pack IDAR Completo Q 100.00',
  },
];

export default function ArtiumLabsHomePage() {
  // Estado para el Matraz Interactivo de Mixelab
  const [mediumType, setMediumType] = useState<'luminoleo' | 'artiumflow'>('luminoleo');
  const [canvasWidthCm, setCanvasWidthCm] = useState<number>(60);
  const [canvasHeightCm, setCanvasHeightCm] = useState<number>(80);
  const [layerCoverage, setLayerCoverage] = useState<'veladura' | 'media' | 'empaste'>('media');

  // Estado del Modal Enrutador de 4 Perfiles
  const [discoveryModalOpen, setDiscoveryModalOpen] = useState<boolean>(false);
  const [selectedProfile, setSelectedProfile] = useState<ProfileCardOption>(DISCOVERY_PROFILES[0]);

  // Estado del Widget Chatbot IA / Captura de Leads
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [leadName, setLeadName] = useState<string>('');
  const [leadWhatsapp, setLeadWhatsapp] = useState<string>('');
  const [leadEmail, setLeadEmail] = useState<string>('');
  const [leadProfile, setLeadProfile] = useState<ClientProfileType>('empresa_b2b');
  const [leadNotes, setLeadNotes] = useState<string>('');
  const [isSubmittingLead, setIsSubmittingLead] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cálculos químicos en tiempo real del Matraz Mixelab
  const areaCm2 = canvasWidthCm * canvasHeightCm;
  const layerFactor =
    layerCoverage === 'veladura' ? 0.0022 : layerCoverage === 'media' ? 0.004 : 0.0068;
  const recommendedMl = Number(Math.max(1.5, areaCm2 * layerFactor).toFixed(1));
  const recommendedDrops = Math.ceil(recommendedMl * 20);
  const flaskFillPercent = Math.min(92, Math.max(18, Math.round((recommendedMl / 60) * 100)));

  // Cálculos demostrativos auditados en vivo
  const sampleMuralPeñascal = calculateMuralQuoteGtq({
    areaM2: 40.04,
    tier: 'intermedio',
    daysOut: 0,
    artistsCount: 3,
  });
  const samplePublicArtwork = calculatePublicArtworkPrice(1500);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const handleLeadSubmit = async (e: React.FormEvent<HTMLFormElement>, sourceModule: string) => {
    e.preventDefault();
    if (!leadName.trim() || !leadWhatsapp.trim()) {
      showToast('Por favor ingresa tu nombre y número de WhatsApp.');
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
          email: leadEmail.trim(),
          client_profile: leadProfile,
          source_module: sourceModule,
          estimated_value_gtq:
            leadProfile === 'empresa_b2b'
              ? 12000
              : leadProfile === 'coleccionista'
              ? 2500
              : 150,
          payload_summary: {
            notes: leadNotes.trim() || 'Solicitud desde Portada Neo',
            mixelab_medium: mediumType,
            canvas_cm2: areaCm2,
          },
        }),
      });

      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        showToast(result.error ?? 'No se pudo registrar tu solicitud. Intenta de nuevo.');
      } else {
        showToast('¡Recibido! Tu asesor de ArtiumLabs te contactará por WhatsApp.');
        setLeadName('');
        setLeadWhatsapp('');
        setLeadEmail('');
        setLeadNotes('');
        setChatOpen(false);
      }
    } catch {
      showToast('Error de red al enviar. Verifica tu conexión.');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-amber-500 selection:text-zinc-950">
      {/* Notificación Toast Propia (Cero alert() nativos) */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl border border-amber-500/50 bg-zinc-900/95 backdrop-blur-md px-4 py-3 shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-xs font-medium text-zinc-100">{toastMessage}</p>
        </div>
      )}

      {/* Menú Adaptativo por Frecuencia de Uso */}
      <AdaptiveNavbar onOpenDiscoveryModal={() => setDiscoveryModalOpen(true)} />

      {/* HERO PRINCIPAL: PORTADA NEO ("MÁS ALLÁ DE LO INDUSTRIAL") + MATRAZ MIXELAB */}
      <section className="relative overflow-hidden py-12 lg:py-20 border-b border-zinc-900">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_50%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.08),transparent_50%)] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Columna Izquierda: Manifiesto Neo + CTA Enrutador de 4 Perfiles */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ECOSISTEMA PHYGITAL • COBÁN, ALTA VERAPAZ, GUATEMALA</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
                Más allá de lo{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-emerald-400">
                  Industrial.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-300 max-w-2xl leading-relaxed">
                Fusionamos alta plástica, química aplicada de taller (<strong>Luminóleo</strong> y{' '}
                <strong>Artiumflow</strong>), muralismo monumental B2B auditado y certificación
                criptográfica NFC <strong>IDAR</strong> con seguridad docente <strong>RENAS</strong>.
              </p>

              {/* Botones Principales */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setDiscoveryModalOpen(true)}
                  className="px-6 py-4 rounded-2xl font-bold text-sm bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 hover:from-amber-400 hover:to-amber-300 transition-all shadow-xl shadow-amber-500/20 flex items-center gap-2.5"
                >
                  <Compass className="w-5 h-5" />
                  <span>INICIAR DESCUBRIMIENTO (4 PERFILES)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <Link
                  href="/galeria"
                  className="px-5 py-4 rounded-2xl font-semibold text-sm border border-zinc-800 bg-zinc-900/80 hover:border-amber-500/40 text-zinc-200 transition-all flex items-center gap-2"
                >
                  <Gem className="w-4 h-4 text-amber-400" />
                  <span>Explorar Galería & IDAR</span>
                </Link>
              </div>

              {/* Indicadores Reales de Gobernanza, SAT y Certificación */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800/90">
                  <p className="text-[11px] font-mono text-zinc-400">CERTIFICACIÓN NFC</p>
                  <p className="text-base font-bold text-white mt-0.5">Q 20 / Q 100</p>
                  <p className="text-[11px] text-emerald-400">Chip suelto o Pack COA</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800/90">
                  <p className="text-[11px] font-mono text-zinc-400">ACADEMIA COBÁN</p>
                  <p className="text-base font-bold text-white mt-0.5">RENAS Vigente</p>
                  <p className="text-[11px] text-amber-400">Sábados Q150 / Q50</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800/90">
                  <p className="text-[11px] font-mono text-zinc-400">MURALISMO B2B</p>
                  <p className="text-base font-bold text-white mt-0.5">4 Planes FEL</p>
                  <p className="text-[11px] text-cyan-400">Desde Q 400 / m²</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800/90">
                  <p className="text-[11px] font-mono text-zinc-400">SUITE ARTÍSTICA</p>
                  <p className="text-base font-bold text-white mt-0.5">8 Apps SaaS</p>
                  <p className="text-[11px] text-purple-400">Cámara Lúcida + AR</p>
                </div>
              </div>
            </div>

            {/* Columna Derecha: MATRAZ INTERACTIVO MIXELAB EN VIVO */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/75 backdrop-blur-xl p-6 sm:p-7 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
                      <FlaskConical className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-white">
                        Matraz Interactivo Mixelab
                      </h2>
                      <p className="text-[11px] text-zinc-400">
                        Dosificador químico por área de lienzo (cm²)
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Fórmula Artium
                  </span>
                </div>

                {/* Selector de Químico */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-zinc-950 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setMediumType('luminoleo')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
                      mediumType === 'luminoleo'
                        ? 'bg-amber-500 text-zinc-950 shadow'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Luminóleo (Óleo)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediumType('artiumflow')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
                      mediumType === 'artiumflow'
                        ? 'bg-emerald-500 text-zinc-950 shadow'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Artiumflow (Acrílico)
                  </button>
                </div>

                {/* Visualización del Matraz Erlenmeyer + Resultados */}
                <div className="grid grid-cols-12 gap-4 items-center bg-zinc-950/90 rounded-2xl p-4 border border-zinc-800/80">
                  {/* Matraz SVG Dinámico */}
                  <div className="col-span-5 flex flex-col items-center justify-center">
                    <div className="relative w-24 h-28 flex items-center justify-center">
                      <svg viewBox="0 0 100 120" className="w-full h-full">
                        <defs>
                          <clipPath id="flaskClip">
                            <path d="M38 10 H62 V38 L88 98 C91 105 86 112 78 112 H22 C14 112 9 105 12 98 L38 38 Z" />
                          </clipPath>
                        </defs>
                        {/* Líquido reactivo según sliders */}
                        <g clipPath="url(#flaskClip)">
                          <rect
                            x="0"
                            y={115 - flaskFillPercent}
                            width="100"
                            height={flaskFillPercent + 10}
                            fill={mediumType === 'luminoleo' ? '#f59e0b' : '#10b981'}
                            fillOpacity="0.45"
                          />
                          <circle
                            cx="42"
                            cy={105 - flaskFillPercent * 0.3}
                            r="3"
                            fill={mediumType === 'luminoleo' ? '#fcd34d' : '#6ee7b7'}
                          />
                          <circle
                            cx="58"
                            cy={98 - flaskFillPercent * 0.5}
                            r="2.2"
                            fill={mediumType === 'luminoleo' ? '#fcd34d' : '#6ee7b7'}
                          />
                        </g>
                        {/* Contorno del Matraz */}
                        <path
                          d="M38 10 H62 V38 L88 98 C91 105 86 112 78 112 H22 C14 112 9 105 12 98 L38 38 Z"
                          fill="none"
                          stroke={mediumType === 'luminoleo' ? '#fbbf24' : '#34d399'}
                          strokeWidth="3"
                        />
                        <line x1="33" y1="10" x2="67" y2="10" stroke="#a1a1aa" strokeWidth="4" />
                      </svg>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400 mt-1">
                      Área: {areaCm2.toLocaleString()} cm²
                    </span>
                  </div>

                  {/* Lectura de Dosificación */}
                  <div className="col-span-7 space-y-2">
                    <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
                      <p className="text-[10px] font-mono text-zinc-400 uppercase">
                        Dosis Exacta Sugerida
                      </p>
                      <p className="text-xl font-extrabold text-white">
                        {recommendedMl} ml{' '}
                        <span className="text-xs font-normal text-amber-400">
                          ({recommendedDrops} gotas)
                        </span>
                      </p>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-snug">
                      {mediumType === 'luminoleo'
                        ? 'Acelera el secado del óleo en 40% y realza el brillo óptico sin amarillear.'
                        : 'Elimina marcas de pincel en acrílico y extiende el tiempo abierto en climas húmedos.'}
                    </p>
                  </div>
                </div>

                {/* Controles Sliders de Ancho, Alto y Capa */}
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-zinc-400">Ancho del Lienzo</span>
                      <span className="font-mono text-white">{canvasWidthCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={200}
                      value={canvasWidthCm}
                      onChange={(e) => setCanvasWidthCm(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-zinc-400">Alto del Lienzo</span>
                      <span className="font-mono text-white">{canvasHeightCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={200}
                      value={canvasHeightCm}
                      onChange={(e) => setCanvasHeightCm(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {(['veladura', 'media', 'empaste'] as const).map((layer) => (
                      <button
                        key={layer}
                        type="button"
                        onClick={() => setLayerCoverage(layer)}
                        className={`py-1.5 rounded-xl text-[11px] font-mono uppercase border transition-all ${
                          layerCoverage === layer
                            ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                        }`}
                      >
                        {layer}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <Link
                    href="/taller"
                    className="flex-1 text-center py-3 rounded-xl text-xs font-bold bg-zinc-100 text-zinc-950 hover:bg-amber-400 transition-colors"
                  >
                    Pedir Kit Químico + 3 NFC
                  </Link>
                  <Link
                    href="/herramientas/mixelab"
                    className="px-4 py-3 rounded-xl text-xs font-mono border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  >
                    Abrir Mixelab Pro
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAPA DE LOS 6 BLOQUES DEL ECOSISTEMA ARTIUMLABS */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-400">
              Arquitectura Unificada Phygital
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Los 6 Bloques Comerciales de ArtiumLabs
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDiscoveryModalOpen(true)}
            className="text-xs font-mono text-amber-400 hover:text-amber-300 flex items-center gap-1.5"
          >
            <span>¿No sabes por dónde empezar? Abre el Enrutador de 4 Perfiles</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Bloque 1 */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 flex flex-col justify-between hover:border-amber-500/40 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-amber-500/15 text-amber-300">
                  BLOQUE 1 • GALERÍA & IDAR
                </span>
                <QrCode className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Galería Obsidian, Artesanía y Notaría NFC
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Obra original, artesanía de origen y mercado secundario con certificado COA en PDF.
                Ejemplo facturación dual SAT (Obra Q 1,500 ➔ Público Q {samplePublicArtwork}).
              </p>
            </div>
            <div className="pt-5 flex items-center gap-3">
              <Link
                href="/galeria"
                className="text-xs font-semibold text-amber-400 hover:underline flex items-center gap-1"
              >
                Ir a /galeria <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/artistas"
                className="text-xs font-mono text-zinc-400 hover:text-white"
              >
                Directorio Artistas
              </Link>
            </div>
          </div>

          {/* Bloque 2 */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 flex flex-col justify-between hover:border-emerald-500/40 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-emerald-500/15 text-emerald-300">
                  BLOQUE 2 • TALLER & MURALISMO
                </span>
                <Building2 className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Química de Arte y Cotizador de Murales B2B
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Luminóleo, Artiumflow, Caballetes y Kits NFC. Caso auditado El Peñascal (40.04 m²
                Plan Intermedio): Q {sampleMuralPeñascal.totalInvoiceGtq.toLocaleString()} FEL
                incluido.
              </p>
            </div>
            <div className="pt-5 flex items-center gap-3">
              <Link
                href="/servicios/murales"
                className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1"
              >
                Cotizar Mural <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/taller" className="text-xs font-mono text-zinc-400 hover:text-white">
                Tienda /taller
              </Link>
            </div>
          </div>

          {/* Bloque 3 */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 flex flex-col justify-between hover:border-purple-500/40 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-purple-500/15 text-purple-300">
                  BLOQUE 3 • SUITE SAAS (8 APPS)
                </span>
                <Palette className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Herramientas Gratuitas para Creadores
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Cámara Lúcida v21.1 WebRTC, MuralMapper AR, Simulador de Composición Áurea,
                Cotizador Paramétrico, Contratos Legales GT (Decreto 33-98) y Narrator IA.
              </p>
            </div>
            <div className="pt-5 flex items-center gap-3">
              <Link
                href="/herramientas"
                className="text-xs font-semibold text-purple-400 hover:underline flex items-center gap-1"
              >
                Abrir Suite SaaS <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/herramientas/contratos"
                className="text-xs font-mono text-zinc-400 hover:text-white"
              >
                Contratos GT
              </Link>
            </div>
          </div>

          {/* Bloque 4 */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 flex flex-col justify-between hover:border-amber-500/40 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-amber-500/15 text-amber-300">
                  BLOQUE 4 • ACADEMIA & ARCHIVO
                </span>
                <GraduationCap className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Academia RENAS y Repositorio Q’eqchi’
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Talleres presenciales de sábado en Cobán (Q 150 c/materiales o Q 50 s/materiales) y
                Artium Explorer conectado a Internet Archive S3 API sin costo de servidor.
              </p>
            </div>
            <div className="pt-5 flex items-center gap-3">
              <Link
                href="/academia"
                className="text-xs font-semibold text-amber-400 hover:underline flex items-center gap-1"
              >
                Reservar Sábado <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/repositorio"
                className="text-xs font-mono text-zinc-400 hover:text-white"
              >
                Artium Explorer
              </Link>
            </div>
          </div>

          {/* Bloque 5 */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 flex flex-col justify-between hover:border-cyan-500/40 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-cyan-500/15 text-cyan-300">
                  BLOQUE 5 • ARTIUM ENTERPRISE
                </span>
                <Layers className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Micrositios B2B y Las 30 Normas de Gobernanza
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Alojamiento unificado en Supabase para clientes empresariales de Cobán (/go-working,
                /aureus, /adri) desde Q 150/mes y transparencia criptográfica de datos.
              </p>
            </div>
            <div className="pt-5 flex items-center gap-3">
              <Link
                href="/enterprise"
                className="text-xs font-semibold text-cyan-400 hover:underline flex items-center gap-1"
              >
                Ver Planes B2B <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/planes-y-privacidad"
                className="text-xs font-mono text-zinc-400 hover:text-white"
              >
                30 Normas y Privacidad
              </Link>
            </div>
          </div>

          {/* Bloque 6 */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 flex flex-col justify-between hover:border-emerald-500/40 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono bg-zinc-800 text-zinc-300">
                  BLOQUE 6 • PANELES ERP POR ROL
                </span>
                <Award className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Mi Bóveda, Creator Studio y Admin V2 ERP
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Paneles blindados por Middleware: subida de obra con garbage collection, Bóveda KYC
                con OCR de DPI (13 dígitos), 5 Medallas de honor y planilla de muralismo (Q 80/h).
              </p>
            </div>
            <div className="pt-5 flex items-center gap-3">
              <Link
                href="/studio"
                className="text-xs font-semibold text-white hover:text-amber-400 flex items-center gap-1"
              >
                Creator Studio <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/boveda" className="text-xs font-mono text-zinc-400 hover:text-white">
                Bóveda Buyer
              </Link>
              <Link href="/admin" className="text-xs font-mono text-amber-400 hover:underline">
                Admin
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MODAL ENRUTADOR DE LOS 4 PERFILES ("INICIAR DESCUBRIMIENTO") */}
      {discoveryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="max-w-4xl w-full rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-amber-400">
                  Enrutador Inteligente de Prospectos
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">
                  ¿Con cuál de los 4 perfiles te identificas hoy?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDiscoveryModalOpen(false)}
                className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selector de los 4 Perfiles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DISCOVERY_PROFILES.map((prof) => {
                const active = selectedProfile.id === prof.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => {
                      setSelectedProfile(prof);
                      setLeadProfile(prof.id);
                    }}
                    className={`text-left p-4 rounded-2xl border transition-all ${
                      active
                        ? 'border-amber-400 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                        : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-white">{prof.title}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-amber-300">
                        {prof.badge}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">{prof.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* Detalle del Perfil Seleccionado + Rutas Directas */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-amber-400">{selectedProfile.title}</h3>
                <span className="text-xs font-mono text-emerald-400">
                  {selectedProfile.highlightMetric}
                </span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {selectedProfile.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={selectedProfile.primaryRoute}
                  onClick={() => setDiscoveryModalOpen(false)}
                  className="px-5 py-3 rounded-xl text-xs font-bold bg-amber-400 text-zinc-950 hover:bg-amber-300 transition-colors flex items-center gap-2"
                >
                  <span>{selectedProfile.primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={selectedProfile.secondaryRoute}
                  onClick={() => setDiscoveryModalOpen(false)}
                  className="px-4 py-3 rounded-xl text-xs font-mono border border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-amber-500/50"
                >
                  {selectedProfile.secondaryLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WIDGET FLOTANTE CHATBOT IA / CAPTURA DE LEADS (CONECTADO A public.leads Y n8n) */}
      <div className="fixed bottom-5 right-5 z-40">
        {chatOpen ? (
          <div className="w-80 sm:w-96 rounded-3xl border border-amber-500/40 bg-zinc-950/95 backdrop-blur-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-xs font-bold text-white">Asistente Comercial ArtiumLabs</h3>
                  <p className="text-[10px] text-emerald-400 font-mono">
                    Conectado a Supabase leads + WhatsApp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleLeadSubmit(e, 'chatbot_portada_neo')}
              className="space-y-3"
            >
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Tu Perfil Principal
                </label>
                <select
                  value={leadProfile}
                  onChange={(e) => setLeadProfile(e.target.value as ClientProfileType)}
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-white"
                >
                  <option value="empresa_b2b">Empresa / Municipalidad (Murales / B2B)</option>
                  <option value="familia_academia">Padre de Familia / Alumno (Academia)</option>
                  <option value="coleccionista">Coleccionista / Comprador de Obra</option>
                  <option value="artista">Artista / Artesano (Química / NFC)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Ej. Lic. Carlos Morales"
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  WhatsApp (Guatemala) *
                </label>
                <input
                  type="tel"
                  required
                  value={leadWhatsapp}
                  onChange={(e) => setLeadWhatsapp(e.target.value)}
                  placeholder="Ej. 5544-3322"
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  ¿Qué deseas cotizar o consultar?
                </label>
                <input
                  type="text"
                  value={leadNotes}
                  onChange={(e) => setLeadNotes(e.target.value)}
                  placeholder="Ej. Mural 25m² en hotel / Taller sabatino"
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingLead}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-amber-400 text-zinc-950 hover:bg-amber-300 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {isSubmittingLead ? 'Registrando en Supabase...' : 'Recibir Dossier por WhatsApp'}
                </span>
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="px-4 py-3.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 font-bold text-xs shadow-2xl shadow-amber-500/30 flex items-center gap-2 hover:scale-105 transition-transform"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Cotizar / Asistente IA</span>
          </button>
        )}
      </div>
    </div>
  );
}
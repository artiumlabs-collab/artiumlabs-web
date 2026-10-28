// src/app/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import type { ClientProfileType } from '@/types/database';
import {
  Sparkles,
  FlaskConical,
  Compass,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  MessageSquare,
  Send,
  X,
  CheckCircle2,
  Fingerprint,
  Award,
  Eye,
  Layers,
} from 'lucide-react';

interface CuratorialWorld {
  id: ClientProfileType;
  tabNumber: string;
  tabTitle: string;
  subtitle: string;
  editorialTitle: string;
  manifesto: string;
  artworkImage: string;
  artworkCaption: string;
  idarTag: string;
  primaryRoute: string;
  primaryCta: string;
  secondaryRoute: string;
  secondaryCta: string;
  pillars: { label: string; detail: string }[];
}

const CURATORIAL_WORLDS: CuratorialWorld[] = [
  {
    id: 'coleccionista',
    tabNumber: '01',
    tabTitle: 'Coleccionismo & IDAR',
    subtitle: 'ALTA PLÁSTICA • ARTESANÍA DE ORIGEN • NOTARÍA NFC',
    editorialTitle: 'Obra viva con custodia criptográfica perpetua.',
    manifesto:
      'Cada lienzo y pieza escultórica de ArtiumLabs integra en su reverso un chip biométrico NFC vinculado al protocolo IDAR. Escanea la obra con tu teléfono para verificar su linaje, bitácora de creación y certificado de autenticidad.',
    artworkImage:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1200&q=85',
    artworkCaption: 'Óleo y pigmento mineral sobre lino • Custodia verificada en Alta Verapaz',
    idarTag: 'IDAR • JCCA-OL-2026-001',
    primaryRoute: '/galeria',
    primaryCta: 'Explorar Colección Certificada',
    secondaryRoute: '/idar/JCCA-OL-2026-001',
    secondaryCta: 'Verificar Sello NFC en Vivo',
    pillars: [
      { label: 'Autenticidad Física-Digital', detail: 'Chip NFC encriptado + Certificado COA' },
      { label: 'Mercado de Origen y Reventa', detail: 'Trazabilidad patrimonial y Droit de Suite' },
      { label: 'Curaduría Soberana', detail: 'Maestros plásticos y artesanos de Alta Verapaz' },
    ],
  },
  {
    id: 'empresa_b2b',
    tabNumber: '02',
    tabTitle: 'Muralismo Monumental',
    subtitle: 'ARQUITECTURA VISUAL • INTERVENCIÓN PÚBLICA & PRIVADA',
    editorialTitle: 'Transformamos muros inertes en patrimonio arquitectónico.',
    manifesto:
      'Desde hoteles boutique y corporativos hasta espacios culturales como El Peñascal, JUVEPAZ y Tzalamtún. Diseñamos y ejecutamos obra mural de alto formato y maquetas SAF con ingeniería cromática resistente a la intemperie.',
    artworkImage:
      'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1200&q=85',
    artworkCaption: 'Intervención pictórica monumental • Pigments & recubrimiento UV',
    idarTag: 'EXPEDIENTE B2B VERIFICADO',
    primaryRoute: '/servicios/murales',
    primaryCta: 'Diseñar y Cotizar Intervención Mural',
    secondaryRoute: '/enterprise',
    secondaryCta: 'Conocer Ecosistema Enterprise',
    pillars: [
      { label: 'Cuatro Escalas de Realismo', detail: 'Desde síntesis gráfica hasta hiperrealismo' },
      { label: 'Ejecución Respaldada', detail: 'Cuadrillas especializadas y respaldo fiscal FEL' },
      { label: 'Previsualización AR', detail: 'Proyección previa sobre tu fachada o salón' },
    ],
  },
  {
    id: 'artista',
    tabNumber: '03',
    tabTitle: 'Alquimia & Atelier Óptico',
    subtitle: 'QUÍMICA DE AUTOR • LUMINÓLEO • ARTIUMFLOW • 8 APPS',
    editorialTitle: 'Ciencia química y visión aumentada para el creador.',
    manifesto:
      'Rompemos la dependencia de insumos industriales importados formulando nuestros propios medios en Cobán: Luminóleo para veladuras ópticas en óleo y Artiumflow para fluidez acrílica, acompañados de nuestra suite de cámara lúcida y realidad aumentada.',
    artworkImage:
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1200&q=85',
    artworkCaption: 'Laboratorio de formulación química y pigmentos de alto índice',
    idarTag: 'FÓRMULA PROPIA ARTIUMLABS',
    primaryRoute: '/herramientas',
    primaryCta: 'Entrar al Atelier de Herramientas',
    secondaryRoute: '/taller',
    secondaryCta: 'Adquirir Luminóleo, Artiumflow & NFC',
    pillars: [
      { label: 'Química de Autor', detail: 'Luminóleo (Óleo) y Artiumflow (Acrílico)' },
      { label: 'Instrumentos Ópticos', detail: 'Cámara Lúcida WebRTC + MuralMapper AR' },
      { label: 'Notaría para tu Taller', detail: 'Certifica tus propias obras con chips NFC' },
    ],
  },
  {
    id: 'familia_academia',
    tabNumber: '04',
    tabTitle: 'Academia & Saberes',
    subtitle: 'FORMACIÓN PRESENCIAL EN COBÁN • ARCHIVO Q’EQCHI’',
    editorialTitle: 'Escuela de rigor técnico, sensibilidad e identidad.',
    manifesto:
      'Formamos a la nueva generación de creadores en sesiones sabatinas presenciales en nuestro taller de Cobán y programas digitales, bajo un entorno 100% certificado con docentes acreditados en RENAS vigente.',
    artworkImage:
      'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1200&q=85',
    artworkCaption: 'Taller formativo de dibujo anatómico, teoría del color y óleo',
    idarTag: 'DOCENCIA CON SELLO RENAS',
    primaryRoute: '/academia',
    primaryCta: 'Explorar Talleres Sabatinos y Cursos',
    secondaryRoute: '/repositorio',
    secondaryCta: 'Abrir Archivo Cultural Maya Q’eqchi’',
    pillars: [
      { label: 'Entorno Protegido', detail: '100% del cuerpo docente con RENAS vigente' },
      { label: 'Modalidad Bimodal', detail: 'Sábados de taller en Cobán y aulas virtuales' },
      { label: 'Memoria Viva', detail: 'Repositorio trilingüe Q’eqchi’, Español e Inglés' },
    ],
  },
];

export default function ArtiumLabsMasterpieceHome() {
  // Luz reactiva al cursor con mezcla Azul Eléctrico + Naranja
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 700, y: 350 });

  // Mundo curatorial activo
  const [activeWorld, setActiveWorld] = useState<CuratorialWorld>(CURATORIAL_WORLDS[0]);
  const [discoveryModalOpen, setDiscoveryModalOpen] = useState<boolean>(false);

  // Estado del Matraz Vivo Mixelab
  const [mediumType, setMediumType] = useState<'luminoleo' | 'artiumflow'>('luminoleo');
  const [canvasWidthCm, setCanvasWidthCm] = useState<number>(80);
  const [canvasHeightCm, setCanvasHeightCm] = useState<number>(100);
  const [layerCoverage, setLayerCoverage] = useState<'veladura' | 'media' | 'empaste'>('media');

  // Estado del Concierge de Prospectos
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [leadName, setLeadName] = useState<string>('');
  const [leadWhatsapp, setLeadWhatsapp] = useState<string>('');
  const [leadProfile, setLeadProfile] = useState<ClientProfileType>('coleccionista');
  const [leadNotes, setLeadNotes] = useState<string>('');
  const [isSubmittingLead, setIsSubmittingLead] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cálculos del Matraz Alquímico
  const areaCm2 = canvasWidthCm * canvasHeightCm;
  const layerFactor =
    layerCoverage === 'veladura' ? 0.0022 : layerCoverage === 'media' ? 0.004 : 0.0068;
  const recommendedMl = Number(Math.max(1.5, areaCm2 * layerFactor).toFixed(1));
  const recommendedDrops = Math.ceil(recommendedMl * 20);
  const flaskFillPercent = Math.min(88, Math.max(24, Math.round((recommendedMl / 65) * 100)));
  const liquidTopY = 112 - flaskFillPercent * 0.78;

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
      showToast('Compártenos tu nombre y WhatsApp para atenderte personalmente.');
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
          source_module: 'curatorial_flagship_home',
          estimated_value_gtq: leadProfile === 'empresa_b2b' ? 12000 : 1500,
          payload_summary: {
            notes: leadNotes.trim() || 'Contacto desde Portada Curatorial',
            mixelab_medium: mediumType,
            canvas_cm2: areaCm2,
          },
        }),
      });

      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        showToast(result.error ?? 'No pudimos registrar tu mensaje. Intenta de nuevo.');
      } else {
        showToast('Mensaje recibido en el Estudio. Te escribiremos por WhatsApp.');
        setLeadName('');
        setLeadWhatsapp('');
        setLeadNotes('');
        setChatOpen(false);
      }
    } catch {
      showToast('Error de conexión.');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay"
    >
      {/* =====================================================================
          ATMOSFERA 60-30-10: 30% AZUL ELÉCTRICO + 10% NARANJA/AMARILLO SOLAR
      ====================================================================== */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(750px circle at ${mousePos.x}px ${mousePos.y}px, rgba(0, 85, 255, 0.14), rgba(255, 85, 0, 0.05) 45%, transparent 70%)`,
        }}
      />
      <div className="pointer-events-none fixed -top-40 -left-24 w-[620px] h-[620px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed top-1/3 -right-36 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px] orb-float" />
      <div className="pointer-events-none fixed -bottom-48 left-1/3 w-[520px] h-[520px] rounded-full bg-[#0055FF]/15 blur-[160px]" />

      {/* Notificación Curatorial */}
      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-sm gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/40">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      {/* Cápsula Flotante de Navegación */}
      <AdaptiveNavbar onOpenDiscoveryModal={() => setDiscoveryModalOpen(true)} />

      {/* =====================================================================
          HERO EN PROPORCIÓN ÁUREA (1.618 -> 7 COLUMNAS TEXTO / 5 COLUMNAS ARTE VIVO)
      ====================================================================== */}
      <section className="relative z-10 pt-32 pb-20 lg:pt-40 lg:pb-28 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* 61.8% Proporción Áurea (7 Columnas): Manifiesto Rebelde Museo + Laboratorio */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-[#00FF66] animate-pulse" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.24em] text-zinc-200">
                ALTA PLÁSTICA • ALQUIMIA QUÍMICA • NOTARÍA NFC
              </span>
            </div>

            <div className="space-y-3">
              <p className="font-neo-display text-xs sm:text-sm uppercase tracking-[0.35em] text-[#FFD000]">
                ARTIUMLABS STUDIO • COBÁN, GUATEMALA
              </p>
              <h1 className="text-5xl sm:text-7xl xl:text-[5.25rem] font-bold tracking-tight text-white leading-[1.02]">
                Más allá de lo{' '}
                <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF] pr-2">
                  Industrial.
                </span>
              </h1>
            </div>

            <p className="text-base sm:text-lg text-zinc-300 max-w-2xl font-light leading-relaxed">
              Somos el punto de colisión entre la sensibilidad del óleo tradicional y la ingeniería
              del futuro. Formulamos nuestra propia química artística, intervenimos arquitectura
              monumental y sellamos cada obra con identidad criptográfica{' '}
              <span className="text-white font-medium border-b border-[#FF5500]">IDAR NFC</span>.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => setDiscoveryModalOpen(true)}
                className="artium-cta-flame px-8 py-4 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-3"
              >
                <Compass className="w-4 h-4" />
                <span>Iniciar Descubrimiento</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <Link
                href="/galeria"
                className="px-7 py-4 rounded-full text-xs sm:text-sm font-medium text-white bg-[#0055FF]/15 hover:bg-[#0055FF]/30 border border-[#0055FF]/50 backdrop-blur-xl transition-all flex items-center gap-2.5"
              >
                <Eye className="w-4 h-4 text-[#FFD000]" />
                <span>Entrar a la Galería</span>
              </Link>
            </div>

            {/* Sello Curatorial Discreto (Sin precios crudos ni rutas de código) */}
            <div className="pt-4 grid grid-cols-3 gap-6 border-t border-white/10 max-w-xl">
              <div>
                <p className="font-serif-museum italic text-2xl sm:text-3xl text-white">Phygital</p>
                <p className="font-mono-tech text-[10px] uppercase tracking-widest text-zinc-400 mt-1">
                  Custodia NFC Inmutable
                </p>
              </div>
              <div>
                <p className="font-serif-museum italic text-2xl sm:text-3xl text-[#FFD000]">
                  Alquimia
                </p>
                <p className="font-mono-tech text-[10px] uppercase tracking-widest text-zinc-400 mt-1">
                  Luminóleo & Artiumflow
                </p>
              </div>
              <div>
                <p className="font-serif-museum italic text-2xl sm:text-3xl text-[#0055FF]">
                  Monumental
                </p>
                <p className="font-mono-tech text-[10px] uppercase tracking-widest text-zinc-400 mt-1">
                  Muralismo & Arquitectura
                </p>
              </div>
            </div>
          </div>

          {/* 38.2% Proporción Áurea (5 Columnas): OBRA REAL REFRACTADA DETRÁS DEL CRISTAL */}
          <div className="lg:col-span-5 relative">
            {/* Halo Azul Eléctrico y Naranja detrás del lienzo */}
            <div className="absolute -inset-3 rounded-[36px] bg-gradient-to-tr from-[#0055FF]/40 via-[#FF5500]/30 to-[#FFD000]/30 blur-2xl opacity-80" />

            <div className="relative rounded-[32px] overflow-hidden border border-white/20 shadow-2xl group">
              {/* Fotografía de Obra Pictórica Real */}
              <img
                src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=85"
                alt="Obra Certificada ArtiumLabs Studio"
                className="w-full h-[490px] object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />

              {/* Gradiente dramático de museo */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-[#05060A]/30 to-transparent" />

              {/* Cápsula Superior: Verificación Criptográfica IDAR */}
              <div className="absolute top-5 left-5 right-5 flex items-center justify-between">
                <div className="neo-dock px-3.5 py-1.5 rounded-full flex items-center gap-2">
                  <Fingerprint className="w-3.5 h-3.5 text-[#00FF66]" />
                  <span className="font-mono-tech text-[10px] tracking-widest text-white">
                    IDAR • AUTENTICADO
                  </span>
                </div>
                <span className="px-3 py-1 rounded-full text-[10px] font-mono-tech bg-[#FF5500] text-black font-bold">
                  COLECCIÓN SOBERANA
                </span>
              </div>

              {/* Tarjeta de Cristal Esmerilado Refractando la Pintura Real */}
              <div className="absolute bottom-5 left-5 right-5 gallery-glass rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                      ÓLEO CON LUMINÓLEO SOBRE LINO
                    </p>
                    <h2 className="font-serif-museum italic text-2xl text-white mt-0.5">
                      “Génesis de la Niebla en Alta Verapaz”
                    </h2>
                  </div>
                  <Link
                    href="/galeria"
                    className="w-10 h-10 rounded-full bg-[#FF5500] text-black flex items-center justify-center shrink-0 hover:bg-[#FFD000] transition-colors"
                    aria-label="Ver obra en galería"
                  >
                    <ArrowUpRight className="w-5 h-5" />
                  </Link>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-300">
                  <span>Julio César Cú Alonzo • Cobán</span>
                  <span className="font-mono-tech text-[#00FF66]">NFC Activo</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 2: VITRINA VISUAL DE ARTE REAL DETRÁS DEL CRISTAL (3 COLUMNAS)
      ====================================================================== */}
      <section className="relative z-10 py-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.25em] text-[#0055FF]">
              MATERIA, ESCALA Y CUSTODIA
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold text-white mt-2">
              Tres Dimensiones del{' '}
              <span className="font-serif-museum italic font-normal text-[#FFD000]">
                Ecosistema
              </span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md font-light">
            Cada disciplina combina ejecución artesanal con trazabilidad tecnológica diseñada en
            nuestro estudio.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {/* Tarjeta 1: Galería & Notaría IDAR */}
          <Link
            href="/galeria"
            className="group relative h-[420px] rounded-[28px] overflow-hidden border border-white/15 flex flex-col justify-end p-6"
          >
            <img
              src="https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=80"
              alt="Alta Plástica y Galería"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-[#05060A]/50 to-transparent" />

            <div className="relative z-10 gallery-card-glass rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                  01 • GALERÍA & IDAR
                </span>
                <Award className="w-4 h-4 text-[#FFD000]" />
              </div>
              <h3 className="font-serif-museum italic text-2xl text-white">
                Colección Soberana & Artesanía
              </h3>
              <p className="text-xs text-zinc-300 font-light leading-relaxed">
                Obra plástica original y textiles de origen con chip NFC en el reverso y certificado
                notarial de autenticidad.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#FF5500] group-hover:text-[#FFD000]">
                <span>Explorar Colección Certificada</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>

          {/* Tarjeta 2: Muralismo Monumental */}
          <Link
            href="/servicios/murales"
            className="group relative h-[420px] rounded-[28px] overflow-hidden border border-white/15 flex flex-col justify-end p-6"
          >
            <img
              src="https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=900&q=80"
              alt="Muralismo Monumental ArtiumLabs"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-[#05060A]/50 to-transparent" />

            <div className="relative z-10 gallery-card-glass rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                  02 • ESCALA ARQUITECTÓNICA
                </span>
                <Layers className="w-4 h-4 text-[#00FF66]" />
              </div>
              <h3 className="font-serif-museum italic text-2xl text-white">
                Muralismo Monumental & SAF
              </h3>
              <p className="text-xs text-zinc-300 font-light leading-relaxed">
                Intervenciones pictóricas para hoteles, corporativos y municipalidades con expediente
                comprobable en Alta Verapaz.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#00FF66]">
                <span>Comisionar Intervención Mural</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>

          {/* Tarjeta 3: Alquimia Química & Suite Óptica */}
          <Link
            href="/herramientas"
            className="group relative h-[420px] rounded-[28px] overflow-hidden border border-white/15 flex flex-col justify-end p-6"
          >
            <img
              src="https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=900&q=80"
              alt="Química Artística Luminóleo y Artiumflow"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-[#05060A]/50 to-transparent" />

            <div className="relative z-10 gallery-card-glass rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#0055FF]">
                  03 • LABORATORIO & ÓPTICA
                </span>
                <FlaskConical className="w-4 h-4 text-[#FFD000]" />
              </div>
              <h3 className="font-serif-museum italic text-2xl text-white">
                Química & Suite de 8 Instrumentos
              </h3>
              <p className="text-xs text-zinc-300 font-light leading-relaxed">
                Luminóleo, Artiumflow, Cámara Lúcida WebRTC, MuralMapper AR y generador de contratos
                de propiedad intelectual.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#FFD000]">
                <span>Ingresar al Atelier Tecnológico</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 3: MATRAZ ALQUÍMICO VIVO (OLAS EN MOVIMIENTO + BURBUJAS + LIENZO)
      ====================================================================== */}
      <section className="relative z-10 py-20 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="gallery-glass rounded-[36px] p-8 sm:p-12 lg:p-14 border border-white/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Columna Izquierda (5 Columnas Áureas): EL MATRAZ VIVO CON OLAS Y BURBUJAS */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center relative p-8 rounded-[28px] bg-[#05060A]/90 border border-white/10 overflow-hidden">
              {/* Resplandor Alquímico Reactivo detrás del Matraz */}
              <div
                className="pointer-events-none absolute inset-0 transition-all duration-700"
                style={{
                  background:
                    mediumType === 'luminoleo'
                      ? 'radial-gradient(circle at 50% 65%, rgba(255, 85, 0, 0.32), rgba(255, 208, 0, 0.12) 45%, transparent 75%)'
                      : 'radial-gradient(circle at 50% 65%, rgba(0, 85, 255, 0.35), rgba(0, 255, 102, 0.14) 45%, transparent 75%)',
                }}
              />

              {/* Matraz SVG con Olas Animadas y Burbujas Ascendentes */}
              <div className="relative z-10 w-48 h-56 flex items-center justify-center">
                <svg viewBox="0 0 120 140" className="w-full h-full overflow-visible">
                  <defs>
                    <clipPath id="alchemicalFlaskClip">
                      <path d="M46 12 H74 V44 L106 114 C110 123 104 132 94 132 H26 C16 132 10 123 14 114 L46 44 Z" />
                    </clipPath>
                    <linearGradient id="luminoleoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FFD000" stopOpacity="0.9" />
                      <stop offset="50%" stopColor="#FF5500" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#9A1B00" stopOpacity="0.95" />
                    </linearGradient>
                    <linearGradient id="artiumflowGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00FF66" stopOpacity="0.85" />
                      <stop offset="55%" stopColor="#0055FF" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#041545" stopOpacity="0.95" />
                    </linearGradient>
                  </defs>

                  {/* Contenido Líquido con Olas en Movimiento */}
                  <g clipPath="url(#alchemicalFlaskClip)">
                    {/* Onda Trasera */}
                    <g className="wave-motion">
                      <path
                        d={`M -40 ${liquidTopY} Q -10 ${liquidTopY - 6}, 20 ${liquidTopY} T 80 ${liquidTopY} T 140 ${liquidTopY} T 200 ${liquidTopY} V 140 H -40 Z`}
                        fill={
                          mediumType === 'luminoleo'
                            ? 'url(#luminoleoGrad)'
                            : 'url(#artiumflowGrad)'
                        }
                      />
                    </g>

                    {/* Burbujas Alquímicas Ascendentes */}
                    <circle
                      cx="48"
                      cy={122}
                      r="3.2"
                      fill={mediumType === 'luminoleo' ? '#FFF3B0' : '#A8FFCE'}
                      className="bubble-1"
                    />
                    <circle
                      cx="64"
                      cy={126}
                      r="2.4"
                      fill="#FFFFFF"
                      className="bubble-2"
                    />
                    <circle
                      cx="74"
                      cy={120}
                      r="3.8"
                      fill={mediumType === 'luminoleo' ? '#FFD000' : '#00FF66'}
                      className="bubble-3"
                    />
                    <circle
                      cx="55"
                      cy={128}
                      r="2.1"
                      fill="#FFFFFF"
                      className="bubble-4"
                    />
                  </g>

                  {/* Chispas Alquímicas Saliendo de la Boca del Matraz */}
                  <circle
                    cx="56"
                    cy="8"
                    r="2"
                    fill={mediumType === 'luminoleo' ? '#FFD000' : '#00FF66'}
                    className="bubble-1"
                  />
                  <circle
                    cx="65"
                    cy="5"
                    r="1.5"
                    fill={mediumType === 'luminoleo' ? '#FF5500' : '#0055FF'}
                    className="bubble-3"
                  />

                  {/* Líneas de Graduación de Laboratorio */}
                  <line x1="68" y1="65" x2="78" y2="65" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
                  <line x1="74" y1="85" x2="86" y2="85" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
                  <line x1="80" y1="105" x2="94" y2="105" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />

                  {/* Contorno de Cristal del Matraz Erlenmeyer */}
                  <path
                    d="M46 12 H74 V44 L106 114 C110 123 104 132 94 132 H26 C16 132 10 123 14 114 L46 44 Z"
                    fill="none"
                    stroke={mediumType === 'luminoleo' ? '#FFD000' : '#0055FF'}
                    strokeWidth="2.6"
                  />
                  <line
                    x1="41"
                    y1="12"
                    x2="79"
                    y2="12"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* Lectura Alquímica Principal */}
              <div className="relative z-10 text-center mt-2 space-y-1">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.25em] text-zinc-400">
                  DOSIS ALQUÍMICA EXACTA
                </span>
                <p className="font-neo-display text-4xl font-extrabold text-white">
                  {recommendedMl}{' '}
                  <span className="text-lg text-[#FFD000] font-normal">ml</span>
                </p>
                <p className="font-mono-tech text-xs text-[#00FF66]">
                  ≈ {recommendedDrops} gotas • Lienzo de {areaCm2.toLocaleString()} cm²
                </p>
              </div>
            </div>

            {/* Columna Derecha (7 Columnas Áureas): CONTROLES Y SIMULADOR DE TEXTURA EN LIENZO */}
            <div className="lg:col-span-7 space-y-7">
              <div className="space-y-2">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.25em] text-[#FF5500]">
                  LABORATORIO INTERACTIVO MIXELAB
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-white">
                  Formula la Reología de tu{' '}
                  <span className="font-serif-museum italic font-normal text-[#FFD000]">
                    Pincelada
                  </span>
                </h2>
                <p className="text-sm text-zinc-300 font-light leading-relaxed">
                  Selecciona el medio químico desarrollado por ArtiumLabs y desliza las dimensiones
                  de tu bastidor para calcular la proporción exacta y previsualizar el acabado óptico.
                </p>
              </div>

              {/* Selector de Fórmula con Identidad Cromática */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMediumType('luminoleo')}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    mediumType === 'luminoleo'
                      ? 'bg-gradient-to-r from-[#FF5500]/25 to-[#FFD000]/15 border-[#FFD000] shadow-lg shadow-[#FF5500]/20'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-neo-display text-xs font-bold text-white">
                      LUMINÓLEO
                    </span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FFD000]" />
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    Medio alquídico-resinoso para Óleo • Secado +40% y veladura cristalina
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMediumType('artiumflow')}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    mediumType === 'artiumflow'
                      ? 'bg-gradient-to-r from-[#0055FF]/30 to-[#00FF66]/15 border-[#00FF66] shadow-lg shadow-[#0055FF]/25'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-neo-display text-xs font-bold text-white">
                      ARTIUMFLOW
                    </span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#00FF66]" />
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    Modificador reológico para Acrílico • Fluidez extrema y retardo húmedo
                  </p>
                </button>
              </div>

              {/* Sliders de Bastidor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-zinc-300">Ancho del Bastidor</span>
                    <span className="font-mono-tech text-[#FFD000]">{canvasWidthCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={200}
                    value={canvasWidthCm}
                    onChange={(e) => setCanvasWidthCm(Number(e.target.value))}
                    className="w-full artium-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-zinc-300">Alto del Bastidor</span>
                    <span className="font-mono-tech text-[#FFD000]">{canvasHeightCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={200}
                    value={canvasHeightCm}
                    onChange={(e) => setCanvasHeightCm(Number(e.target.value))}
                    className="w-full artium-slider"
                  />
                </div>
              </div>

              {/* Selector de Técnica de Capa + Previsualizador de Textura sobre Lienzo */}
              <div className="grid grid-cols-3 gap-3">
                {(['veladura', 'media', 'empaste'] as const).map((layer) => (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => setLayerCoverage(layer)}
                    className={`py-3 rounded-xl font-mono-tech text-xs uppercase transition-all ${
                      layerCoverage === layer
                        ? 'bg-[#0055FF] text-white border border-white/30 shadow-lg shadow-[#0055FF]/30'
                        : 'bg-white/[0.04] text-zinc-400 border border-white/10 hover:text-white'
                    }`}
                  >
                    {layer}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <Link
                  href="/taller"
                  className="artium-cta-flame px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider"
                >
                  Solicitar Frascos en El Taller
                </Link>
                <Link
                  href="/herramientas/mixelab"
                  className="font-mono-tech text-xs text-zinc-300 hover:text-[#FFD000] flex items-center gap-1.5"
                >
                  <span>Abrir Simulador Químico Completo</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 4: MUNDOS CURATORIALES (DIVULGACIÓN PROGRESIVA CON FOTOGRAFÍA)
      ====================================================================== */}
      <section className="relative z-10 py-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.25em] text-[#FFD000]">
            EXPERIENCIA PERSONALIZADA POR PERFIL
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold text-white">
            Elige tu Puerta de{' '}
            <span className="font-serif-museum italic font-normal text-[#FF5500]">Entrada</span>
          </h2>
        </div>

        {/* Pestañas Curatoriales */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {CURATORIAL_WORLDS.map((world) => {
            const active = activeWorld.id === world.id;
            return (
              <button
                key={world.id}
                type="button"
                onClick={() => setActiveWorld(world)}
                className={`px-5 py-3 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-gradient-to-r from-[#0055FF] to-[#FF5500] text-white font-bold shadow-xl shadow-[#0055FF]/30 border border-white/25'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white border border-white/10'
                }`}
              >
                <span className="font-mono-tech text-[10px] text-[#FFD000]">{world.tabNumber}</span>
                <span>{world.tabTitle}</span>
              </button>
            );
          })}
        </div>

        {/* Escenario Curatorial en Proporción Áurea (7 cols / 5 cols) */}
        <div className="gallery-glass rounded-[36px] p-8 sm:p-12 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#FFD000] block">
                {activeWorld.subtitle}
              </span>
              <h3 className="font-serif-museum italic text-3xl sm:text-5xl text-white leading-tight">
                {activeWorld.editorialTitle}
              </h3>
              <p className="text-sm sm:text-base text-zinc-300 font-light leading-relaxed">
                {activeWorld.manifesto}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {activeWorld.pillars.map((pillar) => (
                  <div
                    key={pillar.label}
                    className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1"
                  >
                    <p className="text-xs font-bold text-[#FFD000]">{pillar.label}</p>
                    <p className="text-[11px] text-zinc-300 font-light">{pillar.detail}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-3">
                <Link
                  href={activeWorld.primaryRoute}
                  className="artium-cta-flame px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                >
                  <span>{activeWorld.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={activeWorld.secondaryRoute}
                  className="px-6 py-3.5 rounded-full text-xs font-medium text-white bg-white/[0.05] hover:bg-[#0055FF]/25 border border-white/15 transition-all"
                >
                  {activeWorld.secondaryCta}
                </Link>
              </div>
            </div>

            {/* Fotografía Curatorial del Mundo Seleccionado */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden border border-white/15 h-[360px]">
                <img
                  src={activeWorld.artworkImage}
                  alt={activeWorld.tabTitle}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent" />
                <div className="absolute top-4 left-4 neo-dock px-3 py-1 rounded-full">
                  <span className="font-mono-tech text-[10px] text-[#00FF66]">
                    {activeWorld.idarTag}
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4 gallery-glass rounded-xl p-3.5">
                  <p className="text-xs text-zinc-200 font-light">{activeWorld.artworkCaption}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MODAL ENRUTADOR DE LOS 4 PERFILES ("INICIAR DESCUBRIMIENTO")
      ====================================================================== */}
      {discoveryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl">
          <div className="max-w-3xl w-full gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6 border border-[#0055FF]/40">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#FFD000]">
                  CURADURÍA INTERACTIVA ARTIUMLABS
                </span>
                <h3 className="font-serif-museum italic text-2xl sm:text-3xl text-white mt-1">
                  ¿Qué dimensión deseas explorar hoy?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDiscoveryModalOpen(false)}
                className="p-2 rounded-full bg-white/10 text-white hover:bg-[#FF5500]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CURATORIAL_WORLDS.map((world) => (
                <Link
                  key={world.id}
                  href={world.primaryRoute}
                  onClick={() => setDiscoveryModalOpen(false)}
                  className="p-5 rounded-2xl bg-white/[0.04] hover:bg-[#0055FF]/20 border border-white/10 hover:border-[#FFD000] transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs text-[#FFD000]">
                      {world.tabNumber} • {world.tabTitle}
                    </span>
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#FFD000] group-hover:translate-x-1 transition-all" />
                  </div>
                  <p className="font-serif-museum italic text-lg text-white">
                    {world.editorialTitle}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CONCIERGE CURATORIAL FLOTANTE (CONECTADO A SUPABASE LEADS)
      ====================================================================== */}
      <div className="fixed bottom-6 right-6 z-40">
        {chatOpen ? (
          <div className="w-80 sm:w-96 gallery-glass rounded-3xl p-6 space-y-4 border border-[#FFD000]/40">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FFD000]" />
                <span className="font-neo-display text-xs font-bold text-white">
                  CONCIERGE ARTIUMLABS
                </span>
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
                className="w-full rounded-2xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
              >
                <option value="coleccionista">Adquisición de Obra / Coleccionismo</option>
                <option value="empresa_b2b">Comisión de Muralismo / Proyecto B2B</option>
                <option value="artista">Insumos Químicos / Certificación NFC</option>
                <option value="familia_academia">Inscripción a Academia</option>
              </select>

              <input
                type="text"
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Tu nombre *"
                className="w-full rounded-2xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
              />

              <input
                type="tel"
                required
                value={leadWhatsapp}
                onChange={(e) => setLeadWhatsapp(e.target.value)}
                placeholder="WhatsApp de contacto *"
                className="w-full rounded-2xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
              />

              <input
                type="text"
                value={leadNotes}
                onChange={(e) => setLeadNotes(e.target.value)}
                placeholder="Cuéntanos sobre la obra o proyecto que buscas"
                className="w-full rounded-2xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500"
              />

              <button
                type="submit"
                disabled={isSubmittingLead}
                className="artium-cta-flame w-full py-3 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmittingLead ? 'Enviando al Estudio...' : 'Solicitar Atención Directa'}</span>
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="neo-dock px-5 py-3.5 rounded-full text-xs font-semibold text-white hover:border-[#FFD000] transition-all flex items-center gap-2.5"
          >
            <span className="w-2 h-2 rounded-full bg-[#00FF66] animate-ping" />
            <MessageSquare className="w-4 h-4 text-[#FFD000]" />
            <span>Concierge del Estudio</span>
          </button>
        )}
      </div>
    </div>
  );
}
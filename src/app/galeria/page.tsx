// src/app/galeria/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import { createClient } from '@/utils/supabase/client';
import {
  Sparkles,
  Search,
  SlidersHorizontal,
  Sun,
  Moon,
  Fingerprint,
  Award,
  Eye,
  Volume2,
  X,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  Frame,
  QrCode,
  RefreshCw,
} from 'lucide-react';

type GalleryTheme = 'obsidian' | 'porcelain';
type CollectionTab = 'global' | 'artesania' | 'secundario';

interface GalleryArtworkItem {
  id: string;
  title: string;
  artistName: string;
  artistLocation: string;
  techniqueCode: string;
  techniqueLabel: string;
  categoryTab: CollectionTab;
  idarCode: string;
  collectorPriceGtq: number;
  dimensions: string;
  year: string;
  imageUrl: string;
  story: string;
  audioDuration: string;
  awards: string[];
  isFeatured: boolean;
  isResale: boolean;
  royaltyPercent?: number;
  status: 'available' | 'reserved' | 'sold';
}

const CURATED_SEED_ARTWORKS: GalleryArtworkItem[] = [
  {
    id: 'art-01',
    title: 'Génesis de la Niebla en Alta Verapaz',
    artistName: 'Julio César Cú Alonzo',
    artistLocation: 'Cobán, Alta Verapaz',
    techniqueCode: 'OL',
    techniqueLabel: 'Óleo con Luminóleo sobre Lino',
    categoryTab: 'global',
    idarCode: 'JCCA-OL-2026-001',
    collectorPriceGtq: 4850,
    dimensions: '100 × 80 cm',
    year: '2026',
    imageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=85',
    story:
      'Obra ejecutada mediante veladuras sucesivas formuladas con Luminóleo en el laboratorio de Cobán, capturando la refracción atmosférica del bosque nuboso.',
    audioDuration: '01:42',
    awards: ['Selección Oficial Salón Nacional', 'Certificación Grado Museo IDAR'],
    isFeatured: true,
    isResale: false,
    status: 'available',
  },
  {
    id: 'art-02',
    title: 'Geometría del Telar Q’eqchi’ Contemporáneo',
    artistName: 'Colectivo Textil Tzalamtún',
    artistLocation: 'San Pedro Carchá, A.V.',
    techniqueCode: 'TE',
    techniqueLabel: 'Textil de Origen en Telar de Cintura',
    categoryTab: 'artesania',
    idarCode: 'CTZT-TE-2026-004',
    collectorPriceGtq: 2600,
    dimensions: '120 × 90 cm',
    year: '2026',
    imageUrl:
      'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1000&q=85',
    story:
      'Tejido ceremonial en algodón natural teñido con pigmentos botánicos de la sierra de Chamá, con sello NFC cosido en cápsula impermeable.',
    audioDuration: '02:15',
    awards: ['Patrimonio Textil Verificado IDAR'],
    isFeatured: false,
    isResale: false,
    status: 'available',
  },
  {
    id: 'art-03',
    title: 'Transmutación Cobalto & Ámbar',
    artistName: 'Julio César Cú Alonzo',
    artistLocation: 'Cobán, Alta Verapaz',
    techniqueCode: 'AC',
    techniqueLabel: 'Acrílico Reológico con Artiumflow',
    categoryTab: 'global',
    idarCode: 'JCCA-AC-2026-002',
    collectorPriceGtq: 3900,
    dimensions: '90 × 90 cm',
    year: '2026',
    imageUrl:
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=85',
    story:
      'Exploración de campos de tensión cromática utilizando modificador Artiumflow para lograr tensión superficial sin huella de pincel.',
    audioDuration: '01:18',
    awards: ['Mención de Honor Bienal Centroamericana'],
    isFeatured: false,
    isResale: false,
    status: 'available',
  },
  {
    id: 'art-04',
    title: 'Códice Nocturno del Río Cahabón (Reventa)',
    artistName: 'Maestro Invitado ArtiumLabs',
    artistLocation: 'Cobán, Alta Verapaz',
    techniqueCode: 'MX',
    techniqueLabel: 'Técnica Mixta y Hoja de Oro',
    categoryTab: 'secundario',
    idarCode: 'ARTM-MX-2025-019',
    collectorPriceGtq: 6400,
    dimensions: '140 × 100 cm',
    year: '2025',
    imageUrl:
      'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=1000&q=85',
    story:
      'Pieza procedente de bóveda privada verificada. Incluye transferencia criptográfica de titularidad IDAR y liquidación automática de regalía de autor (Droit de Suite).',
    audioDuration: '01:55',
    awards: ['Obra con Plusvalía Patrimonial +28%'],
    isFeatured: false,
    isResale: true,
    royaltyPercent: 5,
    status: 'available',
  },
  {
    id: 'art-05',
    title: 'Vasija Ceremonial de Humo y Jade',
    artistName: 'Taller Cerámico Alta Verapaz',
    artistLocation: 'Santa Cruz Verapaz',
    techniqueCode: 'CE',
    techniqueLabel: 'Cerámica de Alta Temperatura',
    categoryTab: 'artesania',
    idarCode: 'TCAV-CE-2026-007',
    collectorPriceGtq: 1950,
    dimensions: '42 × 28 × 28 cm',
    year: '2026',
    imageUrl:
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1000&q=85',
    story:
      'Escultura cerámica bruñida a mano con minerales locales y micro-transpondedor NFC vitrificado en la base.',
    audioDuration: '01:10',
    awards: ['Sello de Origen Artesanal'],
    isFeatured: false,
    isResale: false,
    status: 'available',
  },
  {
    id: 'art-06',
    title: 'Arquitectura del Silencio III',
    artistName: 'Julio César Cú Alonzo',
    artistLocation: 'Cobán, Alta Verapaz',
    techniqueCode: 'LI',
    techniqueLabel: 'Linograbado sobre Papel Algodón 300g',
    categoryTab: 'global',
    idarCode: 'JCCA-LI-2026-003',
    collectorPriceGtq: 1750,
    dimensions: '70 × 50 cm',
    year: '2026',
    imageUrl:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1000&q=85',
    story:
      'Edición limitada 1/10 estampada manualmente en tórculo con tintas de aceite modificadas en nuestro taller.',
    audioDuration: '01:05',
    awards: ['Edición Numerada Certificada'],
    isFeatured: false,
    isResale: false,
    status: 'available',
  },
];

const ISO_TECHNIQUE_FILTERS = [
  { code: 'ALL', label: 'Todas las Técnicas ISO' },
  { code: 'OL', label: 'OL • Óleo' },
  { code: 'AC', label: 'AC • Acrílico' },
  { code: 'MX', label: 'MX • Técnica Mixta' },
  { code: 'LI', label: 'LI • Grabado / Linóleo' },
  { code: 'TE', label: 'TE • Textil de Origen' },
  { code: 'CE', label: 'CE • Cerámica Escultórica' },
];

export default function SovereignGalleryPage() {
  // Tema Dual: Obsidian (Oscuro Galería) vs Porcelain (Marfil Museo)
  const [theme, setTheme] = useState<GalleryTheme>('obsidian');
  const [activeTab, setActiveTab] = useState<CollectionTab>('global');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTechnique, setSelectedTechnique] = useState<string>('ALL');
  const [maxPriceGtq, setMaxPriceGtq] = useState<number>(10000);
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);

  // Estado de Obras y Modal Curatorial / Sala AR
  const [artworks, setArtworks] = useState<GalleryArtworkItem[]>(CURATED_SEED_ARTWORKS);
  const [selectedArtwork, setSelectedArtwork] = useState<GalleryArtworkItem | null>(null);
  const [arWallMode, setArWallMode] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sincronización con Supabase public.artworks si hay registros reales adicionales
  useEffect(() => {
    const loadFromSupabase = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('artworks')
          .select('*')
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(24);

        if (data && data.length > 0) {
          const mapped: GalleryArtworkItem[] = data.map((row: Record<string, unknown>, idx: number) => ({
            id: String(row.id ?? `supa-${idx}`),
            title: String(row.title ?? 'Obra Sin Título'),
            artistName: String(row.artist_name ?? 'Maestro ArtiumLabs'),
            artistLocation: 'Alta Verapaz, Guatemala',
            techniqueCode: String(row.technique_code ?? 'OL'),
            techniqueLabel: `Catálogo ISO • ${String(row.technique_code ?? 'OL')}`,
            categoryTab: Boolean(row.is_resale) ? 'secundario' : 'global',
            idarCode: String(row.idar_code ?? `ARTM-OL-2026-00${idx + 1}`),
            collectorPriceGtq: Number(row.public_price_gtq ?? row.price ?? 3500),
            dimensions: `${Number(row.width_cm ?? 80)} × ${Number(row.height_cm ?? 100)} cm`,
            year: '2026',
            imageUrl: String(
              row.image_url ??
                'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=85'
            ),
            story: String(
              row.description ??
                'Obra original registrada y autenticada mediante el protocolo criptográfico IDAR.'
            ),
            audioDuration: '01:30',
            awards: ['Custodia Verificada IDAR'],
            isFeatured: Boolean(row.is_featured),
            isResale: Boolean(row.is_resale),
            royaltyPercent: Boolean(row.is_resale) ? 5 : undefined,
            status: 'available',
          }));

          setArtworks([...mapped, ...CURATED_SEED_ARTWORKS]);
        }
      } catch {
        // Mantiene catálogo curatorial semilla si aún no hay obras subidas
      }
    };

    void loadFromSupabase();
  }, []);

  const featuredArtwork = useMemo(
    () => artworks.find((a) => a.isFeatured) ?? artworks[0],
    [artworks]
  );

  const filteredArtworks = useMemo(() => {
    return artworks.filter((item) => {
      const matchesTab = item.categoryTab === activeTab;
      const matchesTech =
        selectedTechnique === 'ALL' || item.techniqueCode === selectedTechnique;
      const matchesPrice = item.collectorPriceGtq <= maxPriceGtq;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.artistName.toLowerCase().includes(q) ||
        item.idarCode.toLowerCase().includes(q);

      return matchesTab && matchesTech && matchesPrice && matchesQuery;
    });
  }, [artworks, activeTab, selectedTechnique, maxPriceGtq, searchQuery]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4000);
  };

  const isPorcelain = theme === 'porcelain';

  return (
    <div
      className={`min-h-screen transition-colors duration-700 relative overflow-hidden noise-overlay ${
        isPorcelain ? 'bg-[#F6F3EC] text-[#0A0C14]' : 'bg-[#05060A] text-[#FAFAFC]'
      }`}
    >
      {/* Orbes de Atmósfera (60-30-10) */}
      <div
        className={`pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full blur-[150px] orb-float ${
          isPorcelain ? 'bg-[#0055FF]/10' : 'bg-[#0055FF]/20'
        }`}
      />
      <div
        className={`pointer-events-none fixed top-1/2 -right-36 w-[500px] h-[500px] rounded-full blur-[160px] orb-float ${
          isPorcelain ? 'bg-[#FF5500]/10' : 'bg-[#FF5500]/15'
        }`}
      />

      {/* Toast Flotante */}
      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-sm gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50 text-white">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      {/* =====================================================================
          ENCABEZADO DE LA GALERÍA + CONMUTADOR OBSIDIAN / PORCELAIN
      ====================================================================== */}
      <section className="relative z-10 pt-32 pb-12 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-current/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#0055FF] dark:text-zinc-200">
                OBSIDIAN ELITE V4 • SOVEREIGN V14
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-none">
              Bóveda & Galería{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FF5500] via-[#FFD000] to-[#0055FF]">
                Soberana.
              </span>
            </h1>
          </div>

          {/* Conmutador de Iluminación de Museo: Obsidian (Oscuro) vs Porcelain (Claro) */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/artistas"
              className="px-4 py-2.5 rounded-full text-xs font-mono-tech uppercase tracking-wider border border-current/20 hover:border-[#FF5500] transition-all flex items-center gap-2"
            >
              <Award className="w-3.5 h-3.5 text-[#FF5500]" />
              <span>Directorio de Artistas & Medallas</span>
            </Link>

            <button
              type="button"
              onClick={() => setTheme(isPorcelain ? 'obsidian' : 'porcelain')}
              className={`px-4 py-2.5 rounded-full text-xs font-mono-tech uppercase tracking-wider flex items-center gap-2 border transition-all ${
                isPorcelain
                  ? 'bg-[#05060A] text-white border-[#05060A]'
                  : 'bg-white/10 text-white border-white/20 hover:border-[#FFD000]'
              }`}
            >
              {isPorcelain ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#FFD000]" />
                  <span> Sala Obsidian (Oscura)</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FFD000]" />
                  <span>Sala Porcelain (Marfil)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* =====================================================================
            HERO DINÁMICO EN PROPORCIÓN ÁUREA (7 COLS IMAGEN / 5 COLS CURADURÍA)
        ====================================================================== */}
        {featuredArtwork && (
          <div
            className={`rounded-[32px] overflow-hidden border transition-all ${
              isPorcelain
                ? 'bg-white/80 border-black/10 shadow-xl'
                : 'gallery-glass border-white/15'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[460px] overflow-hidden group">
                <img
                  src={featuredArtwork.imageUrl}
                  alt={featuredArtwork.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent opacity-80" />
                <div className="absolute top-5 left-5 flex items-center gap-2">
                  <span className="px-3.5 py-1.5 rounded-full text-[10px] font-mono-tech uppercase tracking-widest bg-[#FF5500] text-black font-bold">
                    OBRA DESTACADA DEL MES
                  </span>
                  <span className="neo-dock px-3 py-1.5 rounded-full text-[10px] font-mono-tech text-[#00FF66] flex items-center gap-1.5">
                    <Fingerprint className="w-3.5 h-3.5" />
                    {featuredArtwork.idarCode}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#0055FF]">
                    {featuredArtwork.techniqueLabel} • {featuredArtwork.dimensions}
                  </span>
                  <h2 className="font-serif-museum italic text-3xl sm:text-4xl leading-tight">
                    “{featuredArtwork.title}”
                  </h2>
                  <p className="text-xs font-mono-tech uppercase tracking-wider opacity-75">
                    Autor: {featuredArtwork.artistName} ({featuredArtwork.artistLocation})
                  </p>
                  <p className="text-sm font-light leading-relaxed opacity-85">
                    {featuredArtwork.story}
                  </p>
                </div>

                <div className="pt-4 border-t border-current/10 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono-tech text-[10px] uppercase tracking-widest opacity-60">
                      INVERSIÓN PATRIMONIAL (CERTIFICADO INCLUIDO)
                    </span>
                    <span className="font-neo-display text-2xl font-bold text-[#FF5500]">
                      Q {featuredArtwork.collectorPriceGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedArtwork(featuredArtwork);
                        setArWallMode(false);
                      }}
                      className="artium-cta-flame flex-1 py-3.5 px-5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Inspeccionar & Sala AR</span>
                    </button>
                    <Link
                      href={`/idar/${featuredArtwork.idarCode}`}
                      className="px-4 py-3.5 rounded-full text-xs font-mono-tech border border-current/20 hover:border-[#0055FF] flex items-center gap-1.5"
                    >
                      <QrCode className="w-4 h-4 text-[#0055FF]" />
                      <span>Notaría IDAR</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            SUB-PESTAÑAS CURATORIALES + BARRA DE FILTROS ISO DESPLEGABLE
        ====================================================================== */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4">
          {/*Las 3 Sub-Pestañas Oficiales */}
          <div className="inline-flex flex-wrap p-1.5 rounded-full bg-[#0055FF]/10 border border-[#0055FF]/30">
            <button
              type="button"
              onClick={() => setActiveTab('global')}
              className={`px-5 py-2.5 rounded-full text-xs font-medium transition-all ${
                activeTab === 'global'
                  ? 'bg-[#0055FF] text-white font-bold shadow-lg shadow-[#0055FF]/30'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              Colección Global
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('artesania')}
              className={`px-5 py-2.5 rounded-full text-xs font-medium transition-all ${
                activeTab === 'artesania'
                  ? 'bg-[#FF5500] text-black font-bold shadow-lg shadow-[#FF5500]/30'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              Artesanía de Origen
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('secundario')}
              className={`px-5 py-2.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'secundario'
                  ? 'bg-[#FFD000] text-black font-bold shadow-lg shadow-[#FFD000]/30'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              <span>Mercado Secundario (Reventa)</span>
            </button>
          </div>

          {/* Buscador + Botón de Filtros ISO */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar obra, autor o código IDAR..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full text-xs bg-current/5 border border-current/15 focus:outline-none focus:border-[#0055FF]"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="px-4 py-2.5 rounded-full text-xs font-mono-tech border border-current/20 hover:border-[#FFD000] flex items-center gap-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF5500]" />
              <span>Filtros ISO</span>
            </button>
          </div>
        </div>

        {/* Panel Desplegable de Filtros Sovereign v14 */}
        {filtersOpen && (
          <div
            className={`p-6 rounded-3xl border grid grid-cols-1 md:grid-cols-2 gap-6 ${
              isPorcelain ? 'bg-white border-black/10' : 'gallery-glass border-white/15'
            }`}
          >
            <div className="space-y-2">
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider opacity-70">
                Taxonomía Técnica ISO-Artium
              </label>
              <div className="flex flex-wrap gap-2">
                {ISO_TECHNIQUE_FILTERS.map((tech) => (
                  <button
                    key={tech.code}
                    type="button"
                    onClick={() => setSelectedTechnique(tech.code)}
                    className={`px-3 py-1.5 rounded-full text-xs font-mono-tech transition-all ${
                      selectedTechnique === tech.code
                        ? 'bg-[#FF5500] text-black font-bold'
                        : 'bg-current/5 border border-current/15'
                    }`}
                  >
                    {tech.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-mono-tech uppercase opacity-70">
                  Techo Presupuestario de Colección
                </span>
                <span className="font-mono-tech font-bold text-[#FF5500]">
                  Hasta Q {maxPriceGtq.toLocaleString()}.00
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={10000}
                step={250}
                value={maxPriceGtq}
                onChange={(e) => setMaxPriceGtq(Number(e.target.value))}
                className="w-full artium-slider"
              />
            </div>
          </div>
        )}

        {/* =====================================================================
            GRILLA DE OBRAS EN PROPORCIÓN 3:4 CON REFRACCIÓN REAL
        ====================================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-2">
          {filteredArtworks.map((art) => (
            <div
              key={art.id}
              className={`group rounded-[28px] overflow-hidden border transition-all duration-500 flex flex-col justify-between ${
                isPorcelain
                  ? 'bg-white border-black/10 shadow-lg hover:shadow-2xl'
                  : 'gallery-card-glass'
              }`}
            >
              <div>
                {/* Lienzo 3:4 */}
                <div className="relative aspect-[3/4] overflow-hidden">
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent opacity-70" />

                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <span className="neo-dock px-3 py-1 rounded-full font-mono-tech text-[10px] text-[#00FF66]">
                      {art.idarCode}
                    </span>
                    {art.isResale && (
                      <span className="px-2.5 py-1 rounded-full font-mono-tech text-[10px] bg-[#FFD000] text-black font-bold">
                        REVENTA • REGALÍA {art.royaltyPercent}%
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedArtwork(art);
                      setArWallMode(true);
                    }}
                    className="absolute bottom-4 right-4 neo-dock px-3.5 py-2 rounded-full text-[11px] text-white hover:border-[#FFD000] flex items-center gap-1.5"
                  >
                    <Frame className="w-3.5 h-3.5 text-[#FFD000]" />
                    <span>Probar en Sala AR</span>
                  </button>
                </div>

                {/* Ficha Curatorial */}
                <div className="p-6 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono-tech uppercase tracking-wider text-[#0055FF]">
                    <span>{art.techniqueLabel}</span>
                    <span>{art.dimensions}</span>
                  </div>
                  <h3 className="font-serif-museum italic text-2xl leading-snug">
                    “{art.title}”
                  </h3>
                  <p className="text-xs opacity-70">{art.artistName}</p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-3 border-t border-current/10 flex items-center justify-between">
                <div>
                  <span className="block font-mono-tech text-[9px] uppercase opacity-60">
                    VALOR CERTIFICADO
                  </span>
                  <span className="font-neo-display text-lg font-bold text-[#FF5500]">
                    Q {art.collectorPriceGtq.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/idar/${art.idarCode}`}
                    className="p-2.5 rounded-full border border-current/20 hover:border-[#00FF66]"
                    title="Verificar Certificado NFC IDAR"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedArtwork(art);
                      setArWallMode(false);
                    }}
                    className="artium-cta-flame px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1"
                  >
                    <span>Ver Ficha</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          MODAL CURATORIAL + SIMULADOR DE SALA AR + AUDIO STATEMENT
      ====================================================================== */}
      {selectedArtwork && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl">
          <div className="max-w-5xl w-full gallery-glass rounded-[32px] p-6 sm:p-10 text-white max-h-[92vh] overflow-y-auto space-y-6 border border-[#0055FF]/40">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono-tech text-xs text-[#00FF66]">
                  {selectedArtwork.idarCode}
                </span>
                <button
                  type="button"
                  onClick={() => setArWallMode((prev) => !prev)}
                  className={`px-3.5 py-1 rounded-full text-xs font-mono-tech transition-all flex items-center gap-1.5 ${
                    arWallMode
                      ? 'bg-[#FFD000] text-black font-bold'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Frame className="w-3.5 h-3.5" />
                  <span>{arWallMode ? 'Volver a Vista de Detalle' : 'Simular en Pared de Sala'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedArtwork(null);
                  setIsPlayingAudio(false);
                }}
                className="p-2 rounded-full bg-white/10 hover:bg-[#FF5500]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Vista normal o Simulador de Sala Arquitectónica */}
              <div className="lg:col-span-6">
                {arWallMode ? (
                  <div className="relative h-[420px] rounded-2xl overflow-hidden bg-gradient-to-b from-zinc-800 via-zinc-900 to-zinc-950 flex flex-col items-center justify-center p-8 border border-white/15">
                    <p className="absolute top-3 left-4 font-mono-tech text-[10px] text-[#FFD000]">
                      SIMULADOR DE ESCALA ARQUITECTÓNICA • {selectedArtwork.dimensions}
                    </p>
                    <div className="relative shadow-[0_30px_60px_rgba(0,0,0,0.95)] border-8 border-[#1a1612] bg-black p-2">
                      <img
                        src={selectedArtwork.imageUrl}
                        alt={selectedArtwork.title}
                        className="w-56 h-72 object-cover"
                      />
                    </div>
                    <div className="mt-6 w-64 h-3 rounded-full bg-white/10 blur-sm" />
                  </div>
                ) : (
                  <img
                    src={selectedArtwork.imageUrl}
                    alt={selectedArtwork.title}
                    className="w-full h-[420px] object-cover rounded-2xl border border-white/15"
                  />
                )}
              </div>

              {/* Bitácora, Audio Statement, Premios y Adquisición */}
              <div className="lg:col-span-6 space-y-5">
                <span className="font-mono-tech text-xs text-[#FFD000] uppercase tracking-widest">
                  {selectedArtwork.techniqueLabel}
                </span>
                <h2 className="font-serif-museum italic text-3xl sm:text-4xl">
                  “{selectedArtwork.title}”
                </h2>
                <p className="text-sm text-zinc-300 font-light leading-relaxed">
                  {selectedArtwork.story}
                </p>

                {/* Reproductor de Audio Statement del Artista */}
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPlayingAudio((prev) => !prev)}
                      className="w-10 h-10 rounded-full bg-[#0055FF] text-white flex items-center justify-center"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <div>
                      <p className="text-xs font-bold text-white">
                        Audio Statement del Maestro Autor
                      </p>
                      <p className="font-mono-tech text-[10px] text-zinc-400">
                        {isPlayingAudio
                          ? 'Reproduciendo bitácora sonora...'
                          : `Duración ${selectedArtwork.audioDuration} • Grabado en Cobán`}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tech text-[10px] text-[#00FF66]">VOZ ORIGINAL</span>
                </div>

                {/* Reconocimientos de la Obra (artwork_awards) */}
                <div className="flex flex-wrap gap-2">
                  {selectedArtwork.awards.map((award) => (
                    <span
                      key={award}
                      className="px-3 py-1 rounded-full text-[11px] font-mono-tech bg-[#FFD000]/15 text-[#FFD000] border border-[#FFD000]/30 flex items-center gap-1.5"
                    >
                      <Award className="w-3 h-3" />
                      {award}
                    </span>
                  ))}
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="block font-mono-tech text-[10px] text-zinc-400">
                      ADQUISICIÓN CON CERTIFICADO COA + CHIP NFC
                    </span>
                    <span className="font-neo-display text-2xl font-bold text-[#FFD000]">
                      Q {selectedArtwork.collectorPriceGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        triggerToast(
                          `Obra "${selectedArtwork.title}" reservada para proceso de custodia.`
                        )
                      }
                      className="artium-cta-flame px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      Adquirir Obra Física
                    </button>
                    <Link
                      href={`/idar/${selectedArtwork.idarCode}`}
                      className="px-4 py-3 rounded-full text-xs font-mono-tech bg-white/10 hover:bg-[#0055FF] text-white"
                    >
                      Abrir Certificado COA
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
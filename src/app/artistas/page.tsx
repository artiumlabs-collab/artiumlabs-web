// src/app/artistas/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import type { SpecialBadge } from '@/types/database';
import {
  Award,
  Sparkles,
  ShieldCheck,
  ArrowUpRight,
  MapPin,
  ExternalLink,
  Calendar,
} from 'lucide-react';

interface ArtistTimelineEvent {
  year: string;
  institution: string;
  achievement: string;
  newsUrl?: string;
}

interface CuratedArtistProfile {
  id: string;
  fullName: string;
  artistCode: string;
  specialty: string;
  location: string;
  avatarUrl: string;
  coverUrl: string;
  coverPositionY: number;
  bio: string;
  badges: SpecialBadge[];
  isPlatformFeatured: boolean;
  certifiedWorksCount: number;
  timeline: ArtistTimelineEvent[];
}

const BADGE_METADATA: Record<
  SpecialBadge,
  { label: string; description: string; colorClass: string }
> = {
  founder: {
    label: 'Fundador',
    description: 'Arquitecto y Maestro Fundador del Ecosistema ArtiumLabs',
    colorClass: 'bg-[#FFD000]/20 text-[#FFD000] border-[#FFD000]/50',
  },
  honorary: {
    label: 'Honorario',
    description: 'Trayectoria Magisterial Reconocida por el Consejo',
    colorClass: 'bg-[#0055FF]/25 text-white border-[#0055FF]/60',
  },
  artiumista: {
    label: 'Artiumista',
    description: 'Miembro Activo del Núcleo de Creación e Investigación',
    colorClass: 'bg-[#FF5500]/25 text-[#FF5500] border-[#FF5500]/50',
  },
  exclusive: {
    label: 'Firma Exclusiva',
    description: 'Representación Patrimonial Exclusiva en Bóveda IDAR',
    colorClass: 'bg-[#00FF66]/20 text-[#00FF66] border-[#00FF66]/50',
  },
  official: {
    label: 'RENAS & KYC Verificado',
    description: 'Identidad Biométrica y Certificación Docente Vigente',
    colorClass: 'bg-white/15 text-white border-white/30',
  },
};

const CURATED_ARTISTS: CuratedArtistProfile[] = [
  {
    id: 'jcca-01',
    fullName: 'Julio César Cú Alonzo',
    artistCode: 'JCCA',
    specialty: 'Alta Plástica, Muralismo Monumental & Química Aplicada',
    location: 'Cobán, Alta Verapaz',
    avatarUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    coverUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1400&q=85',
    coverPositionY: 45,
    bio: 'Fundador de ArtiumLabs Studio. Investigador de medios pictóricos (Luminóleo y Artiumflow), director de intervenciones murales verificadas en Alta Verapaz y creador del protocolo de certificación física-digital IDAR.',
    badges: ['founder', 'artiumista', 'exclusive', 'official'],
    isPlatformFeatured: true,
    certifiedWorksCount: 18,
    timeline: [
      {
        year: '2026',
        institution: 'ArtiumLabs Studio Cobán',
        achievement: 'Lanzamiento del Protocolo Criptográfico IDAR NFC y formulación Luminóleo',
      },
      {
        year: '2025',
        institution: 'Proyecto Mural El Peñascal (40.04 m²)',
        achievement: 'Dirección y ejecución de obra mural monumental auditada en Alta Verapaz',
      },
      {
        year: '2024',
        institution: 'Intervenciones Culturales JUVEPAZ & Tzalamtún',
        achievement: 'Dirección artística de proyectos comunitarios y patrimoniales',
      },
    ],
  },
  {
    id: 'ctzt-02',
    fullName: 'Colectivo Textil Tzalamtún',
    artistCode: 'CTZT',
    specialty: 'Arte Textil Maya Q’eqchi’ en Telar de Cintura',
    location: 'San Pedro Carchá, Alta Verapaz',
    avatarUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80',
    coverUrl:
      'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1200&q=80',
    coverPositionY: 50,
    bio: 'Maestras tejedoras dedicadas a la preservación de la geometría sagrada Q’eqchi’ mediante pigmentos botánicos e integración de custodia NFC contra el plagio industrial.',
    badges: ['honorary', 'exclusive', 'official'],
    isPlatformFeatured: false,
    certifiedWorksCount: 12,
    timeline: [
      {
        year: '2026',
        institution: 'Bóveda de Origen ArtiumLabs',
        achievement: 'Primera colección textil con cápsula NFC lavable e inmutable',
      },
    ],
  },
];

export default function ArtistsDirectoryPage() {
  const [selectedArtist, setSelectedArtist] = useState<CuratedArtistProfile>(CURATED_ARTISTS[0]);

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/3 w-[550px] h-[550px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[480px] h-[480px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      <AdaptiveNavbar />

      <main className="relative z-10 pt-32 pb-20 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.25em] text-[#FFD000]">
              SISTEMA DE MÉRITO Y TRAYECTORIA VERIFICADA
            </span>
            <h1 className="text-4xl sm:text-6xl font-bold text-white mt-2">
              Maestros &{' '}
              <span className="font-serif-museum italic font-normal text-[#FF5500]">
                Creadores
              </span>
            </h1>
          </div>
          <Link
            href="/galeria"
            className="px-5 py-3 rounded-full text-xs font-mono-tech bg-white/5 border border-white/15 hover:border-[#FFD000] flex items-center gap-2"
          >
            <span>Explorar Obras en Galería</span>
            <ArrowUpRight className="w-4 h-4 text-[#FFD000]" />
          </Link>
        </div>

        {/* Leyenda de las 5 Medallas Oficiales */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {(Object.keys(BADGE_METADATA) as SpecialBadge[]).map((badgeKey) => {
            const meta = BADGE_METADATA[badgeKey];
            return (
              <div
                key={badgeKey}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1"
              >
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech border ${meta.colorClass}`}
                >
                  <Award className="w-3 h-3" />
                  {meta.label}
                </span>
                <p className="text-[11px] text-zinc-400 font-light leading-snug pt-1">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Perfil Destacado con Portada Reposicionable y Línea de Tiempo */}
        <div className="gallery-glass rounded-[36px] overflow-hidden border border-white/15">
          {/* Portada con cover_position_y */}
          <div className="relative h-64 sm:h-80 overflow-hidden">
            <img
              src={selectedArtist.coverUrl}
              alt={selectedArtist.fullName}
              style={{ objectPosition: `center ${selectedArtist.coverPositionY}%` }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-[#05060A]/40 to-transparent" />

            {selectedArtist.isPlatformFeatured && (
              <div className="absolute top-5 left-5 px-4 py-1.5 rounded-full bg-[#FFD000] text-black font-mono-tech text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                ARTISTA DESTACADO DEL MES
              </div>
            )}
          </div>

          <div className="p-8 sm:p-12 -mt-16 relative z-10 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                <img
                  src={selectedArtist.avatarUrl}
                  alt={selectedArtist.fullName}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-[#05060A] shadow-2xl"
                />
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tech text-xs px-2.5 py-0.5 rounded bg-[#0055FF]/30 border border-[#0055FF] text-[#FFD000]">
                      CÓDIGO IDAR: {selectedArtist.artistCode}
                    </span>
                    <span className="text-xs text-zinc-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF5500]" />
                      {selectedArtist.location}
                    </span>
                  </div>
                  <h2 className="font-serif-museum italic text-3xl sm:text-5xl text-white">
                    {selectedArtist.fullName}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#FFD000]">{selectedArtist.specialty}</p>
                </div>
              </div>

              {/* Medallas Activas del Artista */}
              <div className="flex flex-wrap gap-2">
                {selectedArtist.badges.map((badge) => (
                  <span
                    key={badge}
                    className={`px-3 py-1.5 rounded-full text-xs font-mono-tech border flex items-center gap-1.5 ${BADGE_METADATA[badge].colorClass}`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {BADGE_METADATA[badge].label}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4 border-t border-white/10">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="font-mono-tech text-xs uppercase tracking-widest text-zinc-400">
                  Semblanza Curatorial
                </h3>
                <p className="text-sm sm:text-base text-zinc-200 font-light leading-relaxed">
                  {selectedArtist.bio}
                </p>
                <div className="pt-2">
                  <Link
                    href="/galeria"
                    className="artium-cta-flame inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
                  >
                    <span>Ver {selectedArtist.certifiedWorksCount} Obras Certificadas</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Línea de Tiempo de Trayectoria (Sin duplicar instituciones) */}
              <div className="lg:col-span-6 space-y-4">
                <h3 className="font-mono-tech text-xs uppercase tracking-widest text-[#FFD000]">
                  Línea de Tiempo & Expediente Institucional
                </h3>
                <div className="space-y-3 border-l-2 border-[#0055FF]/50 pl-5">
                  {selectedArtist.timeline.map((event) => (
                    <div
                      key={`${event.year}-${event.institution}`}
                      className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-mono-tech text-[#00FF66]">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {event.year}
                        </span>
                        <span>{event.institution}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-white font-medium">
                        {event.achievement}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Selector de Otros Creadores del Directorio */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CURATED_ARTISTS.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => setSelectedArtist(artist)}
              className={`text-left p-6 rounded-3xl border transition-all flex items-center gap-5 ${
                selectedArtist.id === artist.id
                  ? 'gallery-glass border-[#FFD000]'
                  : 'bg-white/[0.03] border-white/10 hover:border-white/30'
              }`}
            >
              <img
                src={artist.avatarUrl}
                alt={artist.fullName}
                className="w-16 h-16 rounded-2xl object-cover shrink-0"
              />
              <div className="space-y-1">
                <span className="font-mono-tech text-[10px] text-[#00FF66]">
                  IDAR • {artist.artistCode}
                </span>
                <h3 className="font-serif-museum italic text-2xl text-white">
                  {artist.fullName}
                </h3>
                <p className="text-xs text-zinc-400">{artist.specialty}</p>
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
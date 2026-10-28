// src/app/repositorio/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import { createClient } from '@/utils/supabase/client';
import {
  Globe,
  BookOpen,
  Volume2,
  Play,
  ExternalLink,
  Search,
  Sparkles,
  Cloud,
} from 'lucide-react';

type ArchiveLanguage = 'all' | 'kek' | 'es' | 'en';

interface CulturalArchiveEntry {
  id: string;
  iaIdentifier: string;
  title: string;
  language: 'kek' | 'es' | 'en';
  languageLabel: string;
  mediaType: 'audio' | 'video' | 'text';
  author: string;
  description: string;
  archiveUrl: string;
}

const SEED_CULTURAL_ARCHIVE: CulturalArchiveEntry[] = [
  {
    id: 'ia-01',
    iaIdentifier: 'artiumlabs-qeqchi-oral-01',
    title: 'Li Tzuul Taq’a: Cosmogonía de los Cerros y Valles en Alta Verapaz',
    language: 'kek',
    languageLabel: 'Maya Q’eqchi’ & Español',
    mediaType: 'audio',
    author: 'Consejo de Ancianos & Archivo ArtiumLabs',
    description:
      'Registro fonográfico de relatos ancestrales sobre el respeto a la tierra antes de la siembra y el tejido ceremonial.',
    archiveUrl: 'https://archive.org/details/audio',
  },
  {
    id: 'ia-02',
    iaIdentifier: 'artiumlabs-pigmentos-verapaz-02',
    title: 'Tratado de Pigmentos Botánicos y Minerales de las Verapaces',
    language: 'es',
    languageLabel: 'Español',
    mediaType: 'text',
    author: 'Julio César Cú Alonzo • Laboratorio ArtiumLabs',
    description:
      'Compendio técnico sobre extracción de añil, grana cochinilla, tierras ocres y resinas naturales para alta plástica.',
    archiveUrl: 'https://archive.org/details/texts',
  },
  {
    id: 'ia-03',
    iaIdentifier: 'artiumlabs-maya-looms-03',
    title: 'Sacred Geometry of Backstrap Looms in Northern Guatemala',
    language: 'en',
    languageLabel: 'English / Q’eqchi’',
    mediaType: 'video',
    author: 'ArtiumLabs Cultural Preservation Bridge',
    description:
      'Documental en alta definición sobre la matemática fractal presente en los güipiles tradicionales de Cobán y Carchá.',
    archiveUrl: 'https://archive.org/details/movies',
  },
];

export default function RepositorioCulturalInternetArchivePage() {
  const [entries, setEntries] = useState<CulturalArchiveEntry[]>(SEED_CULTURAL_ARCHIVE);
  const [langFilter, setLangFilter] = useState<ArchiveLanguage>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const loadFromSupabase = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('cultural_archive_ia')
          .select('*')
          .eq('is_verified', true)
          .limit(20);

        if (data && data.length > 0) {
          const mapped: CulturalArchiveEntry[] = data.map(
            (row: Record<string, unknown>, idx: number) => ({
              id: String(row.id ?? `ia-supa-${idx}`),
              iaIdentifier: String(row.ia_identifier ?? `artium-ia-${idx}`),
              title: String(row.title ?? 'Documento Patrimonial'),
              language: (row.language as 'kek' | 'es' | 'en') ?? 'es',
              languageLabel:
                row.language === 'kek'
                  ? 'Maya Q’eqchi’'
                  : row.language === 'en'
                  ? 'English'
                  : 'Español',
              mediaType: (row.media_type as 'audio' | 'video' | 'text') ?? 'text',
              author: String(row.author_name ?? 'Archivo ArtiumLabs'),
              description: String(row.description ?? 'Patrimonio preservado en Internet Archive.'),
              archiveUrl: String(
                row.file_url ??
                  `https://archive.org/details/${String(row.ia_identifier ?? '')}`
              ),
            })
          );
          setEntries([...mapped, ...SEED_CULTURAL_ARCHIVE]);
        }
      } catch {
        // Conserva semilla curatorial
      }
    };
    void loadFromSupabase();
  }, []);

  const filteredEntries = useMemo(() => {
    return entries.filter((item) => {
      const matchesLang = langFilter === 'all' || item.language === langFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.iaIdentifier.toLowerCase().includes(q);
      return matchesLang && matchesSearch;
    });
  }, [entries, langFilter, searchQuery]);

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Cloud className="w-3.5 h-3.5 text-[#00FF66]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                PUENTE INTERNET ARCHIVE S3 API • PRESERVACIÓN TRILINGÜE PERPETUA
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Archivo{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Biocultural.
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Todos los Idiomas' },
              { id: 'kek', label: 'Maya Q’eqchi’' },
              { id: 'es', label: 'Español' },
              { id: 'en', label: 'English' },
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLangFilter(l.id as ArchiveLanguage)}
                className={`px-4 py-2 rounded-full text-xs font-mono-tech ${
                  langFilter === l.id
                    ? 'bg-[#FFD000] text-black font-bold'
                    : 'bg-white/5 text-zinc-300 border border-white/10'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar códice, audio Q’eqchi’, tratado o identificador IA..."
            className="w-full pl-11 pr-4 py-3 rounded-full text-xs bg-white/5 border border-white/15 text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {filteredEntries.map((item) => (
            <div
              key={item.id}
              className="gallery-card-glass rounded-[28px] p-6 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#0055FF]/25 text-[#00FF66]">
                    {item.languageLabel}
                  </span>
                  {item.mediaType === 'audio' && <Volume2 className="w-5 h-5 text-[#FFD000]" />}
                  {item.mediaType === 'video' && <Play className="w-5 h-5 text-[#FF5500]" />}
                  {item.mediaType === 'text' && <BookOpen className="w-5 h-5 text-[#0055FF]" />}
                </div>

                <span className="font-mono-tech text-[10px] text-zinc-400 block">
                  IA S3 ID: {item.iaIdentifier}
                </span>
                <h2 className="font-serif-museum italic text-2xl text-white leading-snug">
                  “{item.title}”
                </h2>
                <p className="text-xs text-[#FFD000]">{item.author}</p>
                <p className="text-xs text-zinc-300 font-light leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <span className="font-mono-tech text-[10px] text-zinc-400 uppercase">
                  Formato: {item.mediaType}
                </span>
                <a
                  href={item.archiveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-full text-xs font-bold bg-white/10 hover:bg-[#0055FF] text-white flex items-center gap-1.5"
                >
                  <span>Abrir en Internet Archive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
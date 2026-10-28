// src/app/herramientas/page.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  Sparkles,
  Camera,
  Compass,
  FlaskConical,
  Calculator,
  FileText,
  Volume2,
  Code2,
  Layers,
  ArrowUpRight,
} from 'lucide-react';

interface SaasToolCard {
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  accentColor: string;
  iconName:
    | 'camera'
    | 'layers'
    | 'flask'
    | 'compass'
    | 'calculator'
    | 'contract'
    | 'audio'
    | 'code';
}

const ARTIUM_SAAS_TOOLS: SaasToolCard[] = [
  {
    slug: 'camara-lucida',
    code: 'INSTRUMENTO 01',
    title: 'Cámara Lúcida v21.1 WebRTC',
    subtitle: 'Superposición óptica en tiempo real 1080p y malla de triángulos',
    badge: 'ÓPTICA EN VIVO',
    description:
      'Proyecta tu boceto o fotografía de referencia sobre el lienzo físico usando la cámara de tu teléfono o tablet, con control de opacidad y bloqueo de perspectiva.',
    accentColor: 'text-[#FFD000]',
    iconName: 'camera',
  },
  {
    slug: 'artium-mapper',
    code: 'INSTRUMENTO 02',
    title: 'MuralMapper AR WebXR',
    subtitle: 'Filtro de líneas de contorno y corrección Keystone para muralistas',
    badge: 'ESCALA MURAL',
    description:
      'Convierte cualquier boceto a líneas de alto contraste y corrige la deformación trapezoidal de 4 esquinas para trazar murales monumentales de día o de noche.',
    accentColor: 'text-[#00FF66]',
    iconName: 'layers',
  },
  {
    slug: 'mixelab',
    code: 'INSTRUMENTO 03',
    title: 'Mixelab Pro • Dosificador & Color',
    subtitle: 'Reología química Luminóleo/Artiumflow y armonizador cromático',
    badge: 'ALQUIMIA',
    description:
      'Calcula al mililitro la proporción exacta de medio químico según la absorción de tu soporte y genera tríadas armónicas de pigmento mineral.',
    accentColor: 'text-[#FF5500]',
    iconName: 'flask',
  },
  {
    slug: 'composicion',
    code: 'INSTRUMENTO 04',
    title: 'Simulador de Proporción Áurea',
    subtitle: 'Espiral de Fibonacci (1.618), puntos focales y líneas de tensión',
    badge: 'GEOMETRÍA SAGRADA',
    description:
      'Analiza el equilibrio visual de tu obra superponiendo la cuadrícula áurea, diagonales barrocas y vectores de peso compositivo.',
    accentColor: 'text-[#FFD000]',
    iconName: 'compass',
  },
  {
    slug: 'cotizador',
    code: 'INSTRUMENTO 05',
    title: 'Calculadora Paramétrica de Obra',
    subtitle: 'Valuación técnica por área (cm²), complejidad y coeficiente de trayectoria',
    badge: 'VALUACIÓN',
    description:
      'Determina el valor justo de mercado de tus pinturas, grabados o esculturas cruzando costos de insumos, horas de taller e índice curatorial.',
    accentColor: 'text-[#0055FF]',
    iconName: 'calculator',
  },
  {
    slug: 'contratos',
    code: 'INSTRUMENTO 06',
    title: 'Generador Legal GT (Decreto 33-98)',
    subtitle: 'Contratos de comisión, obra por encargo y cesión de derechos en PDF',
    badge: 'BLINDAJE LEGAL GT',
    description:
      'Emite contratos formales amparados por la Ley de Derecho de Autor de Guatemala (Decreto 33-98), con validación de CUI (13 dígitos) y NIT.',
    accentColor: 'text-[#00FF66]',
    iconName: 'contract',
  },
  {
    slug: 'narrator',
    code: 'INSTRUMENTO 07',
    title: 'Artium Narrator Studio v2.0',
    subtitle: 'Generador de Audio Statements curatoriales y cédulas de museo',
    badge: 'VOZ CURATORIAL',
    description:
      'Estructura el discurso conceptual de tu obra y sintetiza la bitácora sonora para tu certificado NFC IDAR.',
    accentColor: 'text-[#FF5500]',
    iconName: 'audio',
  },
  {
    slug: 'code-gallery',
    code: 'INSTRUMENTO 08',
    title: 'Artium Code Gallery',
    subtitle: 'Laboratorio de arte generativo y shaders en tiempo real',
    badge: 'ARTE ALGORÍTMICO',
    description:
      'Experimenta con geometría algorítmica y partículas interactivas renderizadas en lienzos aislados de alto rendimiento.',
    accentColor: 'text-[#0055FF]',
    iconName: 'code',
  },
];

export default function HerramientasSuiteHubPage() {
  const renderToolIcon = (icon: SaasToolCard['iconName']) => {
    switch (icon) {
      case 'camera':
        return <Camera className="w-6 h-6 text-[#FFD000]" />;
      case 'layers':
        return <Layers className="w-6 h-6 text-[#00FF66]" />;
      case 'flask':
        return <FlaskConical className="w-6 h-6 text-[#FF5500]" />;
      case 'compass':
        return <Compass className="w-6 h-6 text-[#FFD000]" />;
      case 'calculator':
        return <Calculator className="w-6 h-6 text-[#0055FF]" />;
      case 'contract':
        return <FileText className="w-6 h-6 text-[#00FF66]" />;
      case 'audio':
        return <Volume2 className="w-6 h-6 text-[#FF5500]" />;
      case 'code':
        return <Code2 className="w-6 h-6 text-[#0055FF]" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-14">
        {/* Encabezado */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                SUITE SAAS DE ACCESO LIBRE • 8 INSTRUMENTOS DE TALLER
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Atelier{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Óptico & Legal.
              </span>
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-zinc-400 max-w-md font-light leading-relaxed">
            Herramientas de ingeniería visual, óptica y jurídica abiertas para la comunidad de
            creadores de Guatemala.
          </p>
        </div>

        {/* Grilla de las 8 Herramientas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {ARTIUM_SAAS_TOOLS.map((tool) => (
            <Link
              key={tool.slug}
              href={`/herramientas/${tool.slug}`}
              className="gallery-card-glass rounded-[28px] p-6 flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center">
                    {renderToolIcon(tool.iconName)}
                  </div>
                  <span className="px-2.5 py-1 rounded-full font-mono-tech text-[9px] bg-white/[0.06] text-[#FFD000] border border-white/10">
                    {tool.badge}
                  </span>
                </div>

                <div>
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    {tool.code}
                  </span>
                  <h2 className="font-serif-museum italic text-2xl text-white mt-0.5 group-hover:text-[#FFD000] transition-colors">
                    {tool.title}
                  </h2>
                  <p className="text-[11px] font-mono-tech text-[#0055FF] mt-1">
                    {tool.subtitle}
                  </p>
                </div>

                <p className="text-xs text-zinc-300 font-light leading-relaxed">
                  {tool.description}
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs font-bold text-white group-hover:text-[#FFD000]">
                <span>Abrir Instrumento</span>
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
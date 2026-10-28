// src/app/planes-y-privacidad/page.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  ShieldCheck,
  Lock,
  Award,
  AlertTriangle,
  FileText,
  ArrowUpRight,
} from 'lucide-react';

const GOVERNANCE_PILLARS = [
  {
    number: 'NORMA 01–06',
    title: 'Ingreso por Mérito y Voluntariado Filtro',
    detail:
      'El ingreso al equipo núcleo de ArtiumLabs Studio requiere participar voluntariamente en 1 a 2 eventos o intervenciones filtro para validar ética de trabajo, puntualidad y compañerismo.',
  },
  {
    number: 'NORMA 07–12',
    title: 'Sistema Disciplinario Transparente de 3 Strikes',
    detail:
      '1º Strike: Observación formativa privada. 2º Strike: Amonestación oral en consejo. 3º Strike: Baja escrita definitiva para proteger la armonía del estudio.',
  },
  {
    number: 'NORMA 13–18',
    title: 'Protección Infantil Absoluta (Certificado RENAS Vigente)',
    detail:
      'Ningún tallerista o docente puede impartir clases a niños o adolescentes en /academia sin haber depositado su constancia RENAS vigente en el bucket privado kyc-documents.',
  },
  {
    number: 'NORMA 19–24',
    title: 'Régimen Fiscal Pequeño Contribuyente SAT (Norma 18 FEL)',
    detail:
      'Toda operación igual o superior a Q 90.00 emite Factura Electrónica en Línea (FEL). Comisión de galería del 15% estándar y 10% preferencial para artistas consolidados.',
  },
  {
    number: 'NORMA 25–30',
    title: 'Neutralidad Apolítica, Interculturalidad y Estado de Actividad',
    detail:
      'ArtiumLabs es un espacio 100% libre de proselitismo político, plurilingüe (Maya Q’eqchi’, Español e Inglés) y aplica baja automática tras 1 a 2 años de inactividad total.',
  },
];

export default function PlanesYPrivacidadPage() {
  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px]" />

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-6xl mx-auto space-y-14">
        <div className="border-b border-white/10 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#00FF66]/15 border border-[#00FF66]/40">
            <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#00FF66]">
              TRANSPARENCIA INSTITUCIONAL • CÓDIGO DE GOBERNANZA Y PRIVACIDAD
            </span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
            Tarifas, Gobernanza &{' '}
            <span className="font-serif-museum italic font-normal text-[#FFD000]">
              Privacidad.
            </span>
          </h1>
        </div>

        {/* Tabla Transparente de Tarifas Oficiales */}
        <section className="gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
          <h2 className="font-serif-museum italic text-3xl text-white">
            Estructura Oficial de Tarifas y Comisiones
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-2">
              <span className="font-mono-tech text-[10px] text-[#FFD000]">NOTARÍA DIGITAL IDAR</span>
              <p className="text-white font-bold">• Chip NFC Codificado Suelto: Q 20.00</p>
              <p className="text-white font-bold">• Pack Certificación Completa COA: Q 100.00</p>
              <p className="text-zinc-300">• Actualización de Ficha Técnica: Q 10.00</p>
            </div>

            <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-2">
              <span className="font-mono-tech text-[10px] text-[#00FF66]">
                GALERÍA & MERCADO SECUNDARIO
              </span>
              <p className="text-white font-bold">• Comisión Estándar de Galería: 15%</p>
              <p className="text-white font-bold">• Comisión Artista Consolidado: 10%</p>
              <p className="text-zinc-300">• Regalía Reventa Secundaria (Droit de Suite): 2% a 5%</p>
            </div>

            <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-2">
              <span className="font-mono-tech text-[10px] text-[#0055FF]">
                ACADEMIA & ENTERPRISE B2B
              </span>
              <p className="text-white font-bold">• Sábado Presencial c/Materiales: Q 150.00</p>
              <p className="text-white font-bold">• Sábado Presencial s/Materiales: Q 50.00</p>
              <p className="text-zinc-300">• Suscripción Micrositios B2B: Q 150 a Q 350 / mes</p>
            </div>
          </div>
        </section>

        {/* Las 30 Normas de Gobernanza */}
        <section className="space-y-6">
          <h2 className="font-serif-museum italic text-3xl text-white">
            Síntesis de las 30 Normas de Gobernanza de ArtiumLabs
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {GOVERNANCE_PILLARS.map((item) => (
              <div
                key={item.number}
                className="gallery-card-glass rounded-3xl p-6 space-y-2 border border-white/10"
              >
                <span className="font-mono-tech text-[10px] text-[#FFD000]">{item.number}</span>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="text-xs text-zinc-300 font-light leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacidad Criptográfica de DPI y RENAS */}
        <section className="gallery-glass rounded-[32px] p-6 sm:p-10 border border-[#00FF66]/40 space-y-4">
          <div className="flex items-center gap-3">
            <Lock className="w-6 h-6 text-[#00FF66]" />
            <h2 className="font-serif-museum italic text-3xl text-white">
              Arquitectura de Privacidad Criptográfica (DPI y RENAS)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-300 font-light leading-relaxed">
            Tus documentos de identidad (CUI/DPI de 13 dígitos, firma manuscrita y certificado
            RENAS) se resguardan en el contenedor aislado <code>kyc-documents</code> sin acceso
            público a Internet. Únicamente el Director de Operaciones puede auditarlos mediante
            enlaces firmados temporales que caducan automáticamente a los <strong>60 segundos</strong>.
          </p>
          <div className="pt-2">
            <Link
              href="/studio"
              className="artium-cta-flame inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
            >
              <span>Ir a Mi Centro de Cuentas en Creator Studio</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
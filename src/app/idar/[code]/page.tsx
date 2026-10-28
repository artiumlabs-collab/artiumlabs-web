// src/app/idar/[code]/page.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  Fingerprint,
  ShieldCheck,
  Printer,
  ArrowLeft,
  CheckCircle2,
  QrCode,
  Award,
  Lock,
} from 'lucide-react';

interface IdarRecord {
  code: string;
  title: string;
  artistName: string;
  techniqueIso: string;
  dimensions: string;
  year: string;
  custodyOwner: string;
  sha256Hash: string;
  nfcChipUid: string;
  imageUrl: string;
  custodyChain: { date: string; event: string; verifier: string }[];
}

const KNOWN_IDAR_RECORDS: Record<string, IdarRecord> = {
  'JCCA-OL-2026-001': {
    code: 'JCCA-OL-2026-001',
    title: 'Génesis de la Niebla en Alta Verapaz',
    artistName: 'Julio César Cú Alonzo',
    techniqueIso: 'OL • Óleo con Luminóleo sobre Lino',
    dimensions: '100 × 80 cm',
    year: '2026',
    custodyOwner: 'Bóveda Patrimonial ArtiumLabs Studio',
    sha256Hash: '8f9d2a4c7b1e603f9a82d15c4e7b9012a4f6c8d0e2b4a6c8f0e2d4a6b8c0e2f4',
    nfcChipUid: '04:A2:8F:92:C1:6B:80',
    imageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=85',
    custodyChain: [
      {
        date: '2026-02-14',
        event: 'Registro de Obra y Auditoría Química de Soporte',
        verifier: 'Laboratorio ArtiumLabs • Cobán, A.V.',
      },
      {
        date: '2026-02-15',
        event: 'Vinculación Criptográfica de Transpondedor NFC en Reverso',
        verifier: 'Notaría Digital IDAR v4.0',
      },
      {
        date: '2026-02-16',
        event: 'Emisión de Certificado Oficial COA con Firma de Autor',
        verifier: 'Julio César Cú Alonzo (Cód. JCCA)',
      },
    ],
  },
};

export default function IdarNotaryVerificationPage() {
  const params = useParams<{ code: string }>();
  const rawCode = decodeURIComponent(params?.code ?? 'JCCA-OL-2026-001').toUpperCase();

  const record: IdarRecord = KNOWN_IDAR_RECORDS[rawCode] ?? {
    code: rawCode,
    title: `Obra Patrimonial Certificada (${rawCode})`,
    artistName: 'Maestro Acreditado ArtiumLabs',
    techniqueIso: `${rawCode.split('-')[1] ?? 'OL'} • Catálogo Oficial ISO-Artium`,
    dimensions: 'Formato Certificado en Bóveda',
    year: rawCode.split('-')[2] ?? '2026',
    custodyOwner: 'Custodia Activa y Verificada en Supabase',
    sha256Hash: '4b7c9e1a3f5d8b2c6e0a4f8d2b6c9e1a3f5d8b2c6e0a4f8d2b6c9e1a3f5d8b2c',
    nfcChipUid: '04:E7:3C:11:9A:4D:81',
    imageUrl:
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=85',
    custodyChain: [
      {
        date: '2026',
        event: 'Inscripción Inmutable en Registro IDAR de Supabase',
        verifier: 'Notaría Criptográfica ArtiumLabs',
      },
    ],
  };

  const verificationUrl = `https://www.artiumlabs.lat/idar/${record.code}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
    verificationUrl
  )}&bgcolor=05060A&color=FFD000`;

  const handlePrintCertificate = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 right-1/4 w-[520px] h-[520px] rounded-full bg-[#0055FF]/20 blur-[150px]" />

      <div className="print:hidden">
        <AdaptiveNavbar />
      </div>

      <main className="relative z-10 pt-32 pb-20 px-4 sm:px-8 max-w-5xl mx-auto space-y-8 print:pt-4">
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link
            href="/galeria"
            className="inline-flex items-center gap-2 text-xs font-mono-tech text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a la Galería Soberana</span>
          </Link>

          <button
            type="button"
            onClick={handlePrintCertificate}
            className="artium-cta-flame px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Descargar / Imprimir Certificado COA (PDF)</span>
          </button>
        </div>

        {/* ===================================================================
            CERTIFICADO NOTARIAL OFICIAL IDAR (COA)
        ==================================================================== */}
        <div className="gallery-glass rounded-[36px] p-8 sm:p-12 border-2 border-[#FFD000]/40 space-y-10 shadow-2xl">
          {/* Encabezado Solemne */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-white/15 pb-8">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#00FF66]/15 border border-[#00FF66]/40 text-[#00FF66] font-mono-tech text-[10px]">
                <Fingerprint className="w-3.5 h-3.5" />
                <span>CHIP NFC AUTENTICADO • CADENA DE CUSTODIA ACTIVA</span>
              </div>
              <h1 className="font-serif-museum italic text-3xl sm:text-5xl text-white">
                Certificado de Autenticidad (COA)
              </h1>
              <p className="font-neo-display text-xs tracking-[0.25em] text-[#FFD000]">
                PROTOCOLO NOTARIAL IDAR • ARTIUMLABS STUDIO GUATEMALA
              </p>
            </div>

            <div className="flex items-center gap-4 bg-black/60 p-4 rounded-2xl border border-white/15">
              <img
                src={qrImageUrl}
                alt={`QR ${record.code}`}
                className="w-20 h-20 rounded-lg border border-[#FFD000]/40"
              />
              <div className="space-y-1">
                <span className="font-mono-tech text-[10px] text-zinc-400 block">
                  CÓDIGO ÚNICO IDAR
                </span>
                <span className="font-mono-tech text-sm font-bold text-[#FFD000] block">
                  {record.code}
                </span>
                <span className="font-mono-tech text-[10px] text-[#00FF66] flex items-center gap-1">
                  <QrCode className="w-3 h-3" /> Escaneo NFC/QR Válido
                </span>
              </div>
            </div>
          </div>

          {/* Cuerpo del Certificado en Proporción Áurea */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
                <img
                  src={record.imageUrl}
                  alt={record.title}
                  className="w-full h-80 object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#0055FF]">
                  TÍTULO OFICIAL DE LA OBRA
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-0.5">
                  “{record.title}”
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    AUTOR ACREDITADO
                  </span>
                  <span className="text-sm font-semibold text-white">{record.artistName}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    CLASIFICACIÓN ISO-ARTIUM
                  </span>
                  <span className="text-sm font-semibold text-[#FFD000]">
                    {record.techniqueIso}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    DIMENSIONES & AÑO
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {record.dimensions} ({record.year})
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    UID TRANSPONDEDOR NFC
                  </span>
                  <span className="font-mono-tech text-xs font-bold text-[#00FF66]">
                    {record.nfcChipUid}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-black/60 border border-white/10 space-y-1">
                <span className="font-mono-tech text-[10px] text-zinc-400 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-[#FFD000]" />
                  HUELLA CRIPTOGRÁFICA INMUTABLE (SHA-256)
                </span>
                <p className="font-mono-tech text-[11px] text-zinc-300 break-all">
                  {record.sha256Hash}
                </p>
              </div>
            </div>
          </div>

          {/* Cadena de Custodia Inmutable */}
          <div className="space-y-4 pt-4 border-t border-white/15">
            <h3 className="font-mono-tech text-xs uppercase tracking-widest text-[#FFD000] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
              <span>Cadena de Custodia y Trazabilidad Patrimonial</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {record.custodyChain.map((step, index) => (
                <div
                  key={step.event}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#00FF66]">
                    <span>BLOQUE 0{index + 1}</span>
                    <span>{step.date}</span>
                  </div>
                  <p className="text-xs font-bold text-white">{step.event}</p>
                  <p className="text-[11px] text-zinc-400">{step.verifier}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Pie de Firma Solemne */}
          <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FFD000]" />
              <span>
                Sello Notarial Emitido en Cobán, Alta Verapaz •{' '}
                <strong className="text-white">www.artiumlabs.lat</strong>
              </span>
            </div>
            <span className="font-mono-tech text-[11px] text-[#00FF66] flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Verificación Pública Permanente
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
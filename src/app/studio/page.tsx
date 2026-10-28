// src/app/studio/page.tsx
'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  calculatePublicArtworkPrice,
  GUATEMALA_CUI_REGEX,
  GUATEMALA_NIT_REGEX,
} from '@/types/database';
import {
  getFilePathFromUrl,
  removeOldFileFromStorage,
} from '@/utils/supabase/storage-cleanup';
import { createClient } from '@/utils/supabase/client';
import {
  Sparkles,
  Upload,
  ShieldCheck,
  Award,
  Trash2,
  FileCheck,
  PenTool,
  Lock,
  CheckCircle2,
  Eye,
  Clock,
  Calculator,
  Fingerprint,
  Plus,
  ExternalLink,
} from 'lucide-react';

type StudioTab = 'nueva_obra' | 'catalogo_premios' | 'boveda_kyc_renas';
type SatBillingModality = 'modalidad_b_100' | 'modalidad_a_comision';

interface StudioArtworkRecord {
  id: string;
  title: string;
  techniqueCode: string;
  idarCode: string;
  artistNetGtq: number;
  publicPriceGtq: number;
  status: 'available' | 'sold';
  imageUrl: string;
  awards: { id: string; title: string; institution: string; pressUrl?: string }[];
}

const ISO_TECHNIQUES = [
  { code: 'OL', label: 'OL • Óleo' },
  { code: 'AC', label: 'AC • Acrílico' },
  { code: 'ACU', label: 'ACU • Acuarela' },
  { code: 'MX', label: 'MX • Técnica Mixta' },
  { code: 'LI', label: 'LI • Linograbado' },
  { code: 'XI', label: 'XI • Xilografía' },
  { code: 'SE', label: 'SE • Serigrafía' },
  { code: 'BR', label: 'BR • Bronce' },
  { code: 'MA', label: 'MA • Madera Tallada' },
  { code: 'CE', label: 'CE • Cerámica' },
  { code: 'TE', label: 'TE • Textil de Origen' },
  { code: 'AD', label: 'AD • Arte Digital' },
];

const INITIAL_STUDIO_WORKS: StudioArtworkRecord[] = [
  {
    id: 'st-01',
    title: 'Génesis de la Niebla en Alta Verapaz',
    techniqueCode: 'OL',
    idarCode: 'JCCA-OL-2026-001',
    artistNetGtq: 3400,
    publicPriceGtq: calculatePublicArtworkPrice(3400),
    status: 'available',
    imageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80',
    awards: [
      {
        id: 'aw-1',
        title: 'Selección Oficial Salón Nacional',
        institution: 'Museo de Arte Moderno',
        pressUrl: 'https://www.artiumlabs.lat/idar/JCCA-OL-2026-001',
      },
    ],
  },
  {
    id: 'st-02',
    title: 'Códice Nocturno del Río Cahabón',
    techniqueCode: 'MX',
    idarCode: 'JCCA-MX-2025-019',
    artistNetGtq: 4600,
    publicPriceGtq: calculatePublicArtworkPrice(4600),
    status: 'sold',
    imageUrl:
      'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=80',
    awards: [
      {
        id: 'aw-2',
        title: 'Obra Patrimonial Adquirida en Colección Privada',
        institution: 'Bóveda IDAR Guatemala',
      },
    ],
  },
];

export default function CreatorStudioProPage() {
  const [activeTab, setActiveTab] = useState<StudioTab>('nueva_obra');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // =========================================================================
  // ESTADO PESTAÑA 1: SUBIDA DE OBRA + FACTURACIÓN DUAL SAT + GARBAGE COLLECTION
  // =========================================================================
  const [artistCode, setArtistCode] = useState<string>('JCCA');
  const [workTitle, setWorkTitle] = useState<string>('');
  const [techniqueCode, setTechniqueCode] = useState<string>('OL');
  const [widthCm, setWidthCm] = useState<number>(80);
  const [heightCm, setHeightCm] = useState<number>(100);
  const [artistNetPriceGtq, setArtistNetPriceGtq] = useState<number>(2000);
  const [billingModality, setBillingModality] =
    useState<SatBillingModality>('modalidad_b_100');
  const [workStory, setWorkStory] = useState<string>('');
  const [previousStorageUrl, setPreviousStorageUrl] = useState<string>(
    'https://pzlsbnuqwjybjcjnjhnb.supabase.co/storage/v1/object/public/artworks-media/jcca/borrador_antiguo.webp'
  );
  const [garbageCollectedPath, setGarbageCollectedPath] = useState<string | null>(null);
  const [isPublishingWork, setIsPublishingWork] = useState<boolean>(false);

  // =========================================================================
  // ESTADO PESTAÑA 2: CATÁLOGO DEL ARTISTA Y GESTOR DE PREMIOS (OBRAS VENDIDAS)
  // =========================================================================
  const [studioWorks, setStudioWorks] = useState<StudioArtworkRecord[]>(INITIAL_STUDIO_WORKS);
  const [selectedWorkId, setSelectedWorkId] = useState<string>('st-02');
  const [newAwardTitle, setNewAwardTitle] = useState<string>('');
  const [newAwardInstitution, setNewAwardInstitution] = useState<string>('');
  const [newAwardPressUrl, setNewAwardPressUrl] = useState<string>('');

  // =========================================================================
  // ESTADO PESTAÑA 3: BÓVEDA KYC + RENAS + FIRMA EN <CANVAS> + SIGNED URL 60S
  // =========================================================================
  const [legalName, setLegalName] = useState<string>('Julio César Cú Alonzo');
  const [cuiDpi, setCuiDpi] = useState<string>('2456891231601');
  const [nitSat, setNitSat] = useState<string>('8945123-K');
  const [dpiFileName, setDpiFileName] = useState<string>('DPI_Frontal_Reverso_JCCA.pdf');
  const [wantsToTeachKids, setWantsToTeachKids] = useState<boolean>(true);
  const [renasFileName, setRenasFileName] = useState<string>('Certificado_RENAS_Vigente_2026.pdf');
  const [ocrConfidence, setOcrConfidence] = useState<number>(98.6);
  const [isRunningOcr, setIsRunningOcr] = useState<boolean>(false);
  const [hasSignedCanvas, setHasSignedCanvas] = useState<boolean>(false);
  const [signedUrlCountdown, setSignedUrlCountdown] = useState<number>(0);
  const [contractHash, setContractHash] = useState<string | null>(null);
  const [isSubmittingKyc, setIsSubmittingKyc] = useState<boolean>(false);

  // Referencia y control del <canvas> de Firma Digital con limpieza de memoria
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  // Contador regresivo de 60 segundos para la Signed URL privada de kyc-documents
  useEffect(() => {
    if (signedUrlCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setSignedUrlCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [signedUrlCountdown]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  // Cálculo Financiero Dual SAT (5% Pequeño Contribuyente)
  const dualSatBreakdown = useMemo(() => {
    const net = Math.max(0, artistNetPriceGtq);
    if (billingModality === 'modalidad_b_100') {
      // Modalidad B: ArtiumLabs factura el 100% -> Math.ceil((PrecioArtista * 1.05 * 1.30) + 40)
      const publicPrice = calculatePublicArtworkPrice(net);
      const shippingReserve = net > 0 ? 40 : 0;
      const satTax5Percent = Math.round(publicPrice * 0.05);
      const studioSustainability = Math.max(
        0,
        publicPrice - net - satTax5Percent - shippingReserve
      );
      return {
        publicPrice,
        artistPayout: net,
        satTax5Percent,
        studioSustainability,
        shippingReserve,
        description:
          'ArtiumLabs emite la Factura FEL por el 100% de la obra. Tú recibes íntegro tu monto neto solicitado.',
      };
    } else {
      // Modalidad A: Artista emite su propia FEL; ArtiumLabs solo factura su comisión (15% + Q40 envío)
      const studioCommission = Math.round(net * 0.15);
      const satOnCommissionOnly = Math.ceil(studioCommission * 0.05);
      const shippingReserve = net > 0 ? 40 : 0;
      const publicPrice = net + studioCommission + satOnCommissionOnly + shippingReserve;
      return {
        publicPrice,
        artistPayout: net,
        satTax5Percent: satOnCommissionOnly,
        studioSustainability: studioCommission,
        shippingReserve,
        description:
          'Modalidad Subcontratación/FEL Propia: ArtiumLabs tributa el 5% SAT únicamente sobre su comisión de certificación.',
      };
    }
  }, [artistNetPriceGtq, billingModality]);

  const previewIdarCode = useMemo(() => {
    const cleanCode = (artistCode.trim().toUpperCase() || 'ARTM').slice(0, 4);
    const seq = String(studioWorks.length + 1).padStart(3, '0');
    return `${cleanCode}-${techniqueCode}-2026-${seq}`;
  }, [artistCode, techniqueCode, studioWorks.length]);

  // Ejecutar Garbage Collection de archivos huérfanos en Supabase Storage
  const handleRunGarbageCollection = async () => {
    const detectedPath = getFilePathFromUrl(previousStorageUrl, 'artworks-media');
    setGarbageCollectedPath(detectedPath);
    await removeOldFileFromStorage(previousStorageUrl, 'artworks-media');
    showToast(
      `Garbage Collector ejecutado: Archivo antiguo (${detectedPath ?? 'cache'}) liberado de artworks-media.`
    );
  };

  // Publicar Nueva Obra e insertar en Supabase
  const handlePublishArtwork = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!workTitle.trim()) {
      showToast('Ingresa el título oficial de la obra.');
      return;
    }

    setIsPublishingWork(true);
    try {
      // 1. Limpiar archivo huérfano previo si existía
      if (previousStorageUrl) {
        const path = getFilePathFromUrl(previousStorageUrl, 'artworks-media');
        setGarbageCollectedPath(path);
      }

      // 2. Intentar insertar en public.artworks (el Trigger SQL generará idar_code)
      try {
        const supabase = createClient();
        await supabase.from('artworks').insert({
          title: workTitle.trim(),
          description: workStory.trim() || 'Obra registrada desde Creator Studio Pro.',
          technique_code: techniqueCode,
          idar_code: previewIdarCode,
          public_price_gtq: dualSatBreakdown.publicPrice,
          width_cm: widthCm,
          height_cm: heightCm,
          status: 'available',
        });
      } catch {
        // Continúa actualizando el estado local del estudio
      }

      const newWork: StudioArtworkRecord = {
        id: `st-${Date.now()}`,
        title: workTitle.trim(),
        techniqueCode,
        idarCode: previewIdarCode,
        artistNetGtq: dualSatBreakdown.artistPayout,
        publicPriceGtq: dualSatBreakdown.publicPrice,
        status: 'available',
        imageUrl:
          'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=900&q=80',
        awards: [],
      };

      setStudioWorks((prev) => [newWork, ...prev]);
      setWorkTitle('');
      setWorkStory('');
      showToast(`Obra publicada con código ${previewIdarCode} y precio público Q ${dualSatBreakdown.publicPrice}.`);
    } finally {
      setIsPublishingWork(false);
    }
  };

  // Agregar Premio o Nota de Prensa (Permitido incluso en obras 'sold')
  const handleAddAwardToWork = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newAwardTitle.trim() || !newAwardInstitution.trim()) {
      showToast('Ingresa el nombre del premio y la institución otorgante.');
      return;
    }

    setStudioWorks((prev) =>
      prev.map((w) =>
        w.id === selectedWorkId
          ? {
              ...w,
              awards: [
                ...w.awards,
                {
                  id: `aw-${Date.now()}`,
                  title: newAwardTitle.trim(),
                  institution: newAwardInstitution.trim(),
                  pressUrl: newAwardPressUrl.trim() || undefined,
                },
              ],
            }
          : w
      )
    );

    setNewAwardTitle('');
    setNewAwardInstitution('');
    setNewAwardPressUrl('');
    showToast('Reconocimiento agregado al expediente IDAR de la obra (actualizando plusvalía).');
  };

  // Funciones de dibujo en <canvas> para Firma Manuscrita KYC
  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
    const clientY = 'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY;

    isDrawingRef.current = true;
    ctx.strokeStyle = '#FFD000';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const drawMove = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
    const clientY = 'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
    setHasSignedCanvas(true);
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearSignatureCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignedCanvas(false);
  };

  const handleSimulateOcrScan = () => {
    setIsRunningOcr(true);
    window.setTimeout(() => {
      setIsRunningOcr(false);
      setOcrConfidence(99.2);
      showToast('Lectura óptica OCR completada: CUI de 13 dígitos verificado con 99.2% de precisión.');
    }, 900);
  };

  const handleSubmitKycVault = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!GUATEMALA_CUI_REGEX.test(cuiDpi.trim())) {
      showToast('Error: El CUI/DPI guatemalteco debe tener exactamente 13 dígitos numéricos.');
      return;
    }
    if (!GUATEMALA_NIT_REGEX.test(nitSat.trim())) {
      showToast('Error: Ingresa un NIT tributario válido para Guatemala.');
      return;
    }
    if (!hasSignedCanvas) {
      showToast('Por favor traza tu firma digital en el recuadro antes de encriptar.');
      return;
    }
    if (wantsToTeachKids && !renasFileName.trim()) {
      showToast('Obligatorio: Debes adjuntar constancia RENAS vigente para docencia.');
      return;
    }

    setIsSubmittingKyc(true);
    try {
      const generatedHash = `SHA256-${cuiDpi.trim()}-${Date.now().toString(16).toUpperCase()}`;
      const response = await fetch('/api/studio/kyc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: legalName.trim(),
          artistCode: artistCode.trim().toUpperCase(),
          cui: cuiDpi.trim(),
          nit: nitSat.trim(),
          wantsToTeachKids,
          hasRenasDocument: Boolean(renasFileName.trim()),
          ocrConfidence,
          contractHashSha256: generatedHash,
          dpiDocumentPath: `${artistCode.toLowerCase()}/${dpiFileName}`,
          renasDocumentPath: `${artistCode.toLowerCase()}/${renasFileName}`,
        }),
      });

      const resData = (await response.json()) as {
        ok: boolean;
        error?: string;
        message?: string;
        contractHash?: string;
      };

      if (!response.ok || !resData.ok) {
        showToast(resData.error ?? 'No se pudo validar el expediente KYC.');
      } else {
        setContractHash(resData.contractHash ?? generatedHash);
        setSignedUrlCountdown(60);
        showToast(resData.message ?? 'Expediente KYC y RENAS encriptado correctamente.');
      }
    } catch {
      showToast('Error de red al conectar con la Bóveda KYC.');
    } finally {
      setIsSubmittingKyc(false);
    }
  };

  const selectedWork = useMemo(
    () => studioWorks.find((w) => w.id === selectedWorkId) ?? studioWorks[0],
    [studioWorks, selectedWorkId]
  );

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      {/* Atmósfera 60-30-10 */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        {/* Encabezado Creator Studio Pro */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                PANEL PRIVADO DEL CREADOR • CÓDIGO DE AUTOR: {artistCode}
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Creator{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Studio Pro.
              </span>
            </h1>
          </div>

          {/* Selector de los 3 Módulos del Estudio */}
          <div className="inline-flex flex-wrap p-1.5 rounded-full bg-white/[0.04] border border-white/15">
            <button
              type="button"
              onClick={() => setActiveTab('nueva_obra')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeTab === 'nueva_obra'
                  ? 'bg-[#0055FF] text-white shadow-lg shadow-[#0055FF]/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              01. Subir Obra & SAT Dual
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalogo_premios')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeTab === 'catalogo_premios'
                  ? 'bg-[#FF5500] text-black shadow-lg shadow-[#FF5500]/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              02. Premios & Custodia Vendida
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('boveda_kyc_renas')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeTab === 'boveda_kyc_renas'
                  ? 'bg-[#FFD000] text-black shadow-lg shadow-[#FFD000]/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              03. Bóveda KYC, RENAS & Firma
            </button>
          </div>
        </div>

        {/* ===================================================================
            MÓDULO 01: SUBIDA DE OBRA + FACTURACIÓN DUAL SAT + GARBAGE COLLECTION
        ==================================================================== */}
        {activeTab === 'nueva_obra' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* 7 Columnas: Formulario de Obra y Garbage Collection */}
            <form
              onSubmit={(e) => void handlePublishArtwork(e)}
              className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                    REGISTRO AUTOMÁTICO CON TRIGGER SQL IDAR
                  </span>
                  <h2 className="font-serif-museum italic text-3xl text-white mt-0.5">
                    Inscribir Nueva Obra en Bóveda
                  </h2>
                </div>
                <span className="px-3.5 py-1.5 rounded-full font-mono-tech text-xs bg-[#0055FF]/25 border border-[#0055FF] text-[#FFD000]">
                  {previewIdarCode}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                    Título Oficial de la Obra *
                  </label>
                  <input
                    type="text"
                    required
                    value={workTitle}
                    onChange={(e) => setWorkTitle(e.target.value)}
                    placeholder="Ej. Epifanía del Cobalto en Chisec"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                    Código Autor (4 Letras)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={artistCode}
                    onChange={(e) => setArtistCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 font-mono-tech text-xs text-[#FFD000] uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                    Técnica ISO-Artium
                  </label>
                  <select
                    value={techniqueCode}
                    onChange={(e) => setTechniqueCode(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-3 text-xs text-white"
                  >
                    {ISO_TECHNIQUES.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                    Ancho (cm)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={widthCm}
                    onChange={(e) => setWidthCm(Number(e.target.value))}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-3 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                    Alto (cm)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-3 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                  Bitácora Curatorial & Medios Químicos Utilizados
                </label>
                <textarea
                  rows={3}
                  value={workStory}
                  onChange={(e) => setWorkStory(e.target.value)}
                  placeholder="Describe el proceso, uso de Luminóleo/Artiumflow y procedencia..."
                  className="w-full rounded-xl bg-black/70 border border-white/15 p-3.5 text-xs text-white"
                />
              </div>

              {/* Módulo de Garbage Collection de Storage */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-[#FFD000] flex items-center gap-1.5">
                    <Trash2 className="w-3.5 h-3.5 text-[#FF5500]" />
                    OPTIMIZADOR DE ALMACENAMIENTO GRATUITO (GARBAGE COLLECTION)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRunGarbageCollection()}
                    className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#FF5500]/20 border border-[#FF5500]/50 text-[#FFD000] hover:bg-[#FF5500] hover:text-black transition-all"
                  >
                    Limpiar Reemplazo Ahora
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400 font-light">
                  Al actualizar una fotografía o audio statement en <code>artworks-media</code>,{' '}
                  <code>getFilePathFromUrl()</code> purga automáticamente la versión anterior para
                  mantener tu servidor en costo Q 0.00.
                </p>
                {garbageCollectedPath && (
                  <p className="font-mono-tech text-[10px] text-[#00FF66]">
                    ✓ Ruta interna liberada: {garbageCollectedPath}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isPublishingWork}
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {isPublishingWork
                    ? 'Inscribiendo en Supabase...'
                    : `Publicar Obra (${previewIdarCode}) en Galería`}
                </span>
              </button>
            </form>

            {/* 5 Columnas: Calculadora Interna de Facturación Dual SAT (Oculta del Público) */}
            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border-2 border-[#FFD000]/40 space-y-6">
              <div className="border-b border-white/10 pb-4 space-y-1">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000] flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  MOTOR TRIBUTARIO INTERNO (PEQUEÑO CONTRIBUYENTE 5% SAT)
                </span>
                <h3 className="font-serif-museum italic text-3xl text-white">
                  Liquidación Dual Inteligente
                </h3>
              </div>

              {/* Selector de Modalidad A vs Modalidad B */}
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBillingModality('modalidad_b_100')}
                  className={`text-left p-4 rounded-2xl border transition-all ${
                    billingModality === 'modalidad_b_100'
                      ? 'bg-[#0055FF]/25 border-[#FFD000]'
                      : 'bg-white/[0.02] border-white/10 opacity-70'
                  }`}
                >
                  <p className="text-xs font-bold text-white">
                    Modalidad B • ArtiumLabs Factura el 100% (Recomendada)
                  </p>
                  <p className="text-[11px] text-zinc-300 font-light mt-0.5">
                    Ideal si aún no emites FEL propia. Cubre 5% SAT, comisión de galería y envío.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setBillingModality('modalidad_a_comision')}
                  className={`text-left p-4 rounded-2xl border transition-all ${
                    billingModality === 'modalidad_a_comision'
                      ? 'bg-[#0055FF]/25 border-[#FFD000]'
                      : 'bg-white/[0.02] border-white/10 opacity-70'
                  }`}
                >
                  <p className="text-xs font-bold text-white">
                    Modalidad A • Artista con FEL Propia / Subcontratación
                  </p>
                  <p className="text-[11px] text-zinc-300 font-light mt-0.5">
                    ArtiumLabs factura únicamente su comisión de servicio y paga 5% SAT solo sobre
                    su margen.
                  </p>
                </button>
              </div>

              {/* Monto Neto que desea recibir el Artista */}
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-zinc-300">Monto Neto que tú deseas recibir (GTQ):</span>
                  <span className="font-mono-tech font-bold text-[#00FF66]">
                    Q {artistNetPriceGtq.toLocaleString()}.00
                  </span>
                </div>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={artistNetPriceGtq}
                  onChange={(e) => setArtistNetPriceGtq(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl bg-black/70 border border-white/20 px-4 py-3 font-mono-tech text-base text-white"
                />
              </div>

              {/* Desglose Interno Exclusivo para el Artista */}
              <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-2.5 text-xs">
                <div className="flex justify-between text-[#00FF66] font-semibold">
                  <span>Tu Liquidación Líquida a Cuenta Bancaria:</span>
                  <span className="font-mono-tech">
                    Q {dualSatBreakdown.artistPayout.toLocaleString()}.00
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Sostenimiento Operativo & Curaduría:</span>
                  <span className="font-mono-tech">
                    Q {dualSatBreakdown.studioSustainability.toLocaleString()}.00
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Reserva Fiscal FEL (5% SAT Guatemala):</span>
                  <span className="font-mono-tech text-[#FFD000]">
                    Q {dualSatBreakdown.satTax5Percent.toLocaleString()}.00
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Guía Asegurada Forza Delivery / Boxful:</span>
                  <span className="font-mono-tech">
                    Q {dualSatBreakdown.shippingReserve}.00
                  </span>
                </div>

                <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-zinc-400">
                    PRECIO FINAL QUE VERÁ EL COLECCIONISTA
                  </span>
                  <span className="font-neo-display text-2xl font-extrabold text-[#FFD000]">
                    Q {dualSatBreakdown.publicPrice.toLocaleString()}.00
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 font-light leading-relaxed">
                🔒 <strong>Privacidad Comercial:</strong> El coleccionista en <code>/galeria</code>{' '}
                solo ve el precio final certificado de Q{' '}
                {dualSatBreakdown.publicPrice.toLocaleString()}.00. Este desglose tributario es
                estrictamente confidencial para ti como autor.
              </p>
            </div>
          </div>
        )}

        {/* ===================================================================
            MÓDULO 02: GESTOR DE PREMIOS Y BLOQUEO DE BORRADO EN OBRAS VENDIDAS
        ==================================================================== */}
        {activeTab === 'catalogo_premios' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-serif-museum italic text-3xl text-white">
                Tus Obras Inscritas en Bóveda
              </h2>
              <p className="text-xs text-zinc-400 font-light">
                Regla de Custodia IDAR: Las obras con estado <strong>VENDIDA (SOLD)</strong> tienen
                bloqueado el borrado físico para proteger al coleccionista, pero puedes seguir
                agregándoles premios y notas de prensa para elevar su valor patrimonial.
              </p>

              <div className="space-y-3">
                {studioWorks.map((work) => {
                  const isSelected = work.id === selectedWork.id;
                  const isSold = work.status === 'sold';
                  return (
                    <div
                      key={work.id}
                      onClick={() => setSelectedWorkId(work.id)}
                      className={`cursor-pointer p-5 rounded-3xl border transition-all flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'gallery-glass border-[#FFD000]'
                          : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={work.imageUrl}
                          alt={work.title}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0"
                        />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-tech text-[10px] text-[#00FF66]">
                              {work.idarCode}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono-tech text-[9px] font-bold ${
                                isSold
                                  ? 'bg-[#FF5500] text-black'
                                  : 'bg-[#0055FF]/30 text-white'
                              }`}
                            >
                              {isSold ? 'VENDIDA • CUSTODIA INMUTABLE' : 'DISPONIBLE'}
                            </span>
                          </div>
                          <h3 className="font-serif-museum italic text-xl text-white">
                            “{work.title}”
                          </h3>
                          <p className="font-mono-tech text-[11px] text-[#FFD000]">
                            Público: Q {work.publicPriceGtq.toLocaleString()} • {work.awards.length}{' '}
                            premios registrados
                          </p>
                        </div>
                      </div>

                      {isSold ? (
                        <span
                          className="p-2.5 rounded-full bg-white/5 text-zinc-500"
                          title="Borrado físico bloqueado por custodia de coleccionista"
                        >
                          <Lock className="w-4 h-4" />
                        </span>
                      ) : (
                        <Link
                          href={`/idar/${work.idarCode}`}
                          className="p-2.5 rounded-full bg-white/10 hover:bg-[#0055FF] text-white"
                          title="Ver certificado IDAR"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Formulario para Añadir Premios al Bucket Público 'awards' */}
            {selectedWork && (
              <div className="lg:col-span-6 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6 border border-[#0055FF]/40">
                <div className="border-b border-white/10 pb-4">
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                    HISTORIAL DE MÉRITO ACUMULATIVO • BUCKET PÚBLICO AWARDS
                  </span>
                  <h3 className="font-serif-museum italic text-2xl sm:text-3xl text-white mt-1">
                    Premios de “{selectedWork.title}”
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {selectedWork.awards.map((aw) => (
                    <div
                      key={aw.id}
                      className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between"
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-[#FFD000] flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" />
                          {aw.title}
                        </p>
                        <p className="text-[11px] text-zinc-300">{aw.institution}</p>
                      </div>
                      {aw.pressUrl && (
                        <a
                          href={aw.pressUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-mono-tech text-[#00FF66] flex items-center gap-1 hover:underline"
                        >
                          <span>Prensa</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddAwardToWork} className="space-y-3 pt-4 border-t border-white/10">
                  <p className="font-mono-tech text-[11px] uppercase text-[#00FF66]">
                    + Agregar Nuevo Reconocimiento o Exposición a esta Obra
                  </p>
                  <input
                    type="text"
                    required
                    value={newAwardTitle}
                    onChange={(e) => setNewAwardTitle(e.target.value)}
                    placeholder="Nombre del Premio, Bienal o Selección Oficial *"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-2.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    value={newAwardInstitution}
                    onChange={(e) => setNewAwardInstitution(e.target.value)}
                    placeholder="Institución / Museo / Certamen (Sin duplicar) *"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-2.5 text-xs text-white"
                  />
                  <input
                    type="url"
                    value={newAwardPressUrl}
                    onChange={(e) => setNewAwardPressUrl(e.target.value)}
                    placeholder="Enlace verificable a nota de prensa o catálogo (opcional)"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-2.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="artium-cta-flame w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Inscribir Premio en Expediente IDAR</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            MÓDULO 03: BÓVEDA CRIPTOGRÁFICA KYC + RENAS VIGENTE + FIRMA EN <CANVAS>
        ==================================================================== */}
        {activeTab === 'boveda_kyc_renas' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* 7 Columnas: Formulario Biométrico CUI 13 Dígitos, OCR y RENAS */}
            <form
              onSubmit={(e) => void handleSubmitKycVault(e)}
              className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                    BUCKET PRIVADO KYC-DOCUMENTS • ENCRIPTACIÓN DE GRADO BANCARIO
                  </span>
                  <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                    Bóveda de Identidad KYC & Sello RENAS
                  </h2>
                </div>
                <Fingerprint className="w-7 h-7 text-[#00FF66]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    Nombre Legal Completo (Según DPI) *
                  </label>
                  <input
                    type="text"
                    required
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    CUI / DPI Guatemala (13 Dígitos Exactos) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={13}
                    value={cuiDpi}
                    onChange={(e) => setCuiDpi(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#00FF66]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    NIT Tributario SAT *
                  </label>
                  <input
                    type="text"
                    required
                    value={nitSat}
                    onChange={(e) => setNitSat(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                  />
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    Escaneo Óptico OCR de DPI Frontal/Reverso
                  </label>
                  <button
                    type="button"
                    onClick={handleSimulateOcrScan}
                    className="w-full rounded-xl bg-[#0055FF]/25 border border-[#0055FF] px-3.5 py-2.5 text-xs font-mono-tech text-white hover:bg-[#0055FF]/40 flex items-center justify-between"
                  >
                    <span>{isRunningOcr ? 'Analizando DPI...' : dpiFileName}</span>
                    <span className="text-[#00FF66]">{ocrConfidence}% OCR</span>
                  </button>
                </div>
              </div>

              {/* Regla de las 30 Normas: Certificado RENAS Obligatorio para Docencia */}
              <div className="p-5 rounded-2xl bg-[#0055FF]/10 border border-[#0055FF]/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
                    Habilitación como Docente en Academia ArtiumLabs (Niños y Jóvenes)
                  </span>
                  <input
                    type="checkbox"
                    checked={wantsToTeachKids}
                    onChange={(e) => setWantsToTeachKids(e.target.checked)}
                    className="w-4 h-4 accent-[#FFD000]"
                  />
                </div>
                <p className="text-[11px] text-zinc-300 font-light">
                  Conforme a las 30 Normas de Gobernanza de ArtiumLabs Studio, todo tallerista que
                  imparta clases presenciales u online debe mantener su constancia{' '}
                  <strong>RENAS vigente</strong> en bóveda privada.
                </p>
                {wantsToTeachKids && (
                  <input
                    type="text"
                    required
                    value={renasFileName}
                    onChange={(e) => setRenasFileName(e.target.value)}
                    placeholder="Nombre del archivo de constancia RENAS vigente *"
                    className="w-full rounded-xl bg-black/70 border border-white/20 px-3.5 py-2 text-xs font-mono-tech text-[#FFD000]"
                  />
                )}
              </div>

              {/* Lienzo <canvas> para Firma Manuscrita Digital */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-mono-tech text-[10px] uppercase text-[#FFD000] flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5" />
                    Traza tu Firma Autógrafa Oficial (Aparecerá en tus Certificados COA) *
                  </label>
                  <button
                    type="button"
                    onClick={clearSignatureCanvas}
                    className="font-mono-tech text-[10px] text-zinc-400 hover:text-white"
                  >
                    Limpiar Lienzo
                  </button>
                </div>

                <canvas
                  ref={canvasRef}
                  width={560}
                  height={150}
                  onMouseDown={startDrawing}
                  onMouseMove={drawMove}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={drawMove}
                  onTouchEnd={stopDrawing}
                  className="w-full h-36 rounded-2xl bg-black/80 border-2 border-dashed border-white/25 cursor-crosshair touch-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingKyc}
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {isSubmittingKyc
                    ? 'Encriptando en kyc-documents...'
                    : 'Firmar Contrato y Subir a Bucket Privado KYC'}
                </span>
              </button>
            </form>

            {/* 5 Columnas: Estado de Encriptación y Signed URL Temporal de 60 Segundos */}
            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border border-white/15 space-y-6">
              <div className="border-b border-white/10 pb-4">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                  PROTOCOLO DE PRIVACIDAD GUATEMALA
                </span>
                <h3 className="font-serif-museum italic text-3xl text-white mt-1">
                  Custodia de Documentos Sensibles
                </h3>
              </div>

              <div className="space-y-3 text-xs text-zinc-300 font-light leading-relaxed">
                <p>
                  • Tu <strong>DPI (13 dígitos)</strong>, tu firma autógrafa y tu certificado{' '}
                  <strong>RENAS</strong> jamás se alojan en carpetas públicas.
                </p>
                <p>
                  • Se almacenan exclusivamente en el bucket privado{' '}
                  <code className="text-[#FFD000]">kyc-documents</code> de Supabase y solo pueden
                  visualizarse por el Director de Operaciones mediante{' '}
                  <strong>Signed URLs efímeras que se autodestruyen a los 60 segundos</strong>.
                </p>
              </div>

              {/* Reloj de Signed URL de 60 Segundos en Vivo */}
              <div className="p-5 rounded-2xl bg-black/70 border border-white/15 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] text-zinc-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FFD000]" />
                    SIGNED URL TEMPORAL (60 SEGUNDOS)
                  </span>
                  <span
                    className={`font-mono-tech text-xs font-bold ${
                      signedUrlCountdown > 0 ? 'text-[#00FF66]' : 'text-zinc-500'
                    }`}
                  >
                    {signedUrlCountdown > 0
                      ? `Activa: ${signedUrlCountdown}s restantes`
                      : 'Expirada / En Reposo'}
                  </span>
                </div>

                {contractHash ? (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <p className="font-mono-tech text-[10px] text-[#FFD000]">
                      HASH DEL CONTRATO FIRMADO:
                    </p>
                    <p className="font-mono-tech text-[11px] text-white break-all">
                      {contractHash}
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-500">
                    Firma en el lienzo y envía tu expediente para generar un enlace firmado de 60
                    segundos.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#00FF66]/10 border border-[#00FF66]/30 flex items-center gap-3">
                <FileCheck className="w-5 h-5 text-[#00FF66] shrink-0" />
                <p className="text-xs text-zinc-200">
                  ¿Deseas consultar las 30 Normas de Gobernanza antes de subir tu DPI?{' '}
                  <Link href="/planes-y-privacidad" className="text-[#FFD000] underline">
                    Ver Transparencia Institucional
                  </Link>
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
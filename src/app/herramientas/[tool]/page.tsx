// src/app/herramientas/[tool]/page.tsx
'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  GUATEMALA_CUI_REGEX,
  GUATEMALA_NIT_REGEX,
} from '@/types/database';
import {
  ArrowLeft,
  Camera,
  Printer,
  CheckCircle2,
  FlaskConical,
  Compass,
  Calculator,
  Volume2,
  Code2,
  Lock,
  Unlock,
  Upload,
  Sparkles,
  Send,
  ExternalLink,
  Copy,
  Key,
  Layers,
  AlertTriangle,
  RefreshCw,
  FileText,
  Trash2,
} from 'lucide-react';

interface UploadedContextDoc {
  name: string;
  mimeType: string;
  sizeKb: number;
  base64Data?: string;
  textContent?: string;
}

interface SlideItem {
  slideNumber: number;
  title: string;
  subtitle: string;
  bulletPoints: string[];
  visualDirection: string;
  speakerNotes: string;
}

interface BridgeStatus {
  geminiKey1Configured: boolean;
  geminiKey2Configured: boolean;
  canvaClientIdConfigured: boolean;
  canvaClientSecretConfigured: boolean;
  canvaOAuthConnected: boolean;
}

const LOCAL_KEYS_STORAGE = 'artiumlabs_canva_gemini_keys_v1';

export default function InteractiveToolWorkspacePage() {
  const params = useParams<{ tool: string }>();
  const toolSlug = (params?.tool ?? 'canva-ai').toLowerCase();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // =========================================================================
  // ESTADO CREADOR DE PRESENTACIONES EN CANVA + LECTOR DE DOCUMENTOS IA
  // =========================================================================
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatus>({
    geminiKey1Configured: false,
    geminiKey2Configured: false,
    canvaClientIdConfigured: false,
    canvaClientSecretConfigured: false,
    canvaOAuthConnected: false,
  });

  // Claves configurables directamente en pantalla (guardadas en tu navegador)
  const [localGeminiKey1, setLocalGeminiKey1] = useState<string>('');
  const [localGeminiKey2, setLocalGeminiKey2] = useState<string>('');
  const [localCanvaClientId, setLocalCanvaClientId] = useState<string>('');
  const [localCanvaClientSecret, setLocalCanvaClientSecret] = useState<string>('');
  const [showKeysForm, setShowKeysForm] = useState<boolean>(true);

  // Documentos subidos para que Gemini los lea como contexto (PDF, TXT, CSV, Imágenes)
  const [contextDocs, setContextDocs] = useState<UploadedContextDoc[]>([]);
  const docFileInputRef = useRef<HTMLInputElement | null>(null);

  const [callbackUrl, setCallbackUrl] = useState<string>(
    'https://artiumlabs-web.vercel.app/api/canva/mcp-bridge'
  );
  const [presentationPrompt, setPresentationPrompt] = useState<string>(
    'Lee el documento adjunto (o usa este contexto) y créame una presentación comercial sobre nuestro servicio de Muralismo Monumental B2B en Cobán, explicando los 4 planes, el caso de éxito de El Peñascal (40.04 m²), la química Artiumflow y cómo reservar con el 50% de anticipo.'
  );
  const [slidesCount, setSlidesCount] = useState<number>(6);
  const [styleTone, setStyleTone] = useState<string>(
    'Ejecutivo B2B & Galería de Lujo (Paleta Obsidiana, Azul Eléctrico y Oro)'
  );
  const [isGeneratingSlides, setIsGeneratingSlides] = useState<boolean>(false);
  const [usedKeySlot, setUsedKeySlot] = useState<string | null>(null);
  const [canvaStatusMsg, setCanvaStatusMsg] = useState<string | null>(null);
  const [createdCanvaDesign, setCreatedCanvaDesign] = useState<{
    id: string;
    title: string;
    editUrl: string;
    viewUrl: string;
  } | null>(null);
  const [generatedPresentation, setGeneratedPresentation] = useState<{
    presentationTitle: string;
    slides: SlideItem[];
  } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Ahora la URL de Callback apunta al archivo unificado /api/canva/mcp-bridge
      setCallbackUrl(`${window.location.origin}/api/canva/mcp-bridge`);

      try {
        const saved = window.localStorage.getItem(LOCAL_KEYS_STORAGE);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            g1?: string;
            g2?: string;
            cid?: string;
            csec?: string;
          };
          if (parsed.g1) setLocalGeminiKey1(parsed.g1);
          if (parsed.g2) setLocalGeminiKey2(parsed.g2);
          if (parsed.cid) setLocalCanvaClientId(parsed.cid);
          if (parsed.csec) setLocalCanvaClientSecret(parsed.csec);
        }
      } catch {
        // Ignorar
      }
    }

    if (toolSlug === 'canva-ai') {
      void fetch('/api/canva/mcp-bridge')
        .then((r) => r.json())
        .then((d: { ok?: boolean; status?: BridgeStatus }) => {
          if (d.ok && d.status) setBridgeStatus(d.status);
        })
        .catch(() => undefined);
    }
  }, [toolSlug]);

  // Guardar las 4 claves en la Bóveda Rápida del navegador
  const handleSaveKeysLocally = () => {
    try {
      window.localStorage.setItem(
        LOCAL_KEYS_STORAGE,
        JSON.stringify({
          g1: localGeminiKey1.trim(),
          g2: localGeminiKey2.trim(),
          cid: localCanvaClientId.trim(),
          csec: localCanvaClientSecret.trim(),
        })
      );
      setShowKeysForm(false);
      showToast('¡Tus 4 claves quedaron activadas y listas para crear presentaciones!');
    } catch {
      showToast('Claves activadas en memoria para esta sesión.');
    }
  };

  // Subir Documentos (PDF, TXT, MD, CSV o Imágenes) para que Gemini los lea
  const handleUploadContextDocuments = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const loadedDocs: UploadedContextDoc[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!file) continue;

      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const isTextDocument =
        file.type.startsWith('text/') ||
        file.name.endsWith('.txt') ||
        file.name.endsWith('.md') ||
        file.name.endsWith('.csv') ||
        file.name.endsWith('.json');

      if (isTextDocument) {
        const textContent = await file.text();
        loadedDocs.push({
          name: file.name,
          mimeType: file.type || 'text/plain',
          sizeKb,
          textContent,
        });
      } else {
        // Para PDFs e Imágenes, convertir a Base64 limpio para Gemini inlineData
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = String(reader.result ?? '');
            const base64Clean = result.includes(',') ? result.split(',')[1] : result;
            resolve(base64Clean);
          };
          reader.onerror = () => reject(new Error('Error leyendo archivo'));
          reader.readAsDataURL(file);
        });

        loadedDocs.push({
          name: file.name,
          mimeType: file.type || 'application/pdf',
          sizeKb,
          base64Data,
        });
      }
    }

    if (loadedDocs.length > 0) {
      setContextDocs((prev) => [...prev, ...loadedDocs]);
      showToast(
        `${loadedDocs.length} documento(s) cargado(s). Gemini los leerá para armar tus diapositivas.`
      );
    }
  };

  // =========================================================================
  // ESTADO CÁMARA LÚCIDA WEBRTC & ARTIUM MAPPER AR
  // =========================================================================
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [overlayImageUrl, setOverlayImageUrl] = useState<string>(
    'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80'
  );
  const [overlayOpacity, setOverlayOpacity] = useState<number>(55);
  const [showTriangleGrid] = useState<boolean>(true);
  const [edgeContourMode] = useState<boolean>(toolSlug === 'artium-mapper');
  const [keystoneSkewX, setKeystoneSkewX] = useState<number>(0);
  const [keystoneScale, setKeystoneScale] = useState<number>(100);
  const [canvasLocked, setCanvasLocked] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const toggleWebRtcCamera = async () => {
    if (cameraActive && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
      return;
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraActive(true);
    } catch {
      showToast(
        'Permiso de cámara no concedido o dispositivo sin cámara; usando lienzo óptico simulado.'
      );
    }
  };

  // =========================================================================
  // ESTADO CONTRATOS LEGALES GUATEMALA (DECRETO 33-98)
  // =========================================================================
  const [contractType, setContractType] = useState<
    'obra_encargo' | 'comision_mural' | 'cesion_licencia'
  >('obra_encargo');
  const [artistLegalName, setArtistLegalName] = useState<string>('Julio César Cú Alonzo');
  const [artistCui, setArtistCui] = useState<string>('2456891231601');
  const [artistNit, setArtistNit] = useState<string>('8945123-K');
  const [clientLegalName, setClientLegalName] = useState<string>('');
  const [clientCui, setClientCui] = useState<string>('2987654321601');
  const [clientNit] = useState<string>('CF');
  const [clientWhatsapp, setClientWhatsapp] = useState<string>('');
  const [contractWorkTitle, setContractWorkTitle] = useState<string>(
    'Obra Pictórica / Intervención por Encargo'
  );
  const [contractAmountGtq, setContractAmountGtq] = useState<number>(4500);
  const [contractDeliveryDays, setContractDeliveryDays] = useState<number>(15);

  // =========================================================================
  // ESTADO MIXELAB / COTIZADOR / COMPOSICIÓN / NARRATOR / CODE GALLERY
  // =========================================================================
  const [canvasW, setCanvasW] = useState<number>(80);
  const [canvasH, setCanvasH] = useState<number>(100);
  const [careerIndex] = useState<number>(1.4);
  const [hoursWorked, setHoursWorked] = useState<number>(28);
  const [materialsCostGtq, setMaterialsCostGtq] = useState<number>(480);
  const [goldenOverlayType, setGoldenOverlayType] = useState<
    'fibonacci' | 'tercios' | 'diagonales'
  >('fibonacci');
  const [narratorTheme, setNarratorTheme] = useState<string>(
    'La neblina matinal sobre las montañas de Alta Verapaz como metáfora de la memoria.'
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  const handleGenerateCanvaPresentation = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!presentationPrompt.trim() && contextDocs.length === 0) {
      showToast('Escribe tu instrucción o adjunta un documento.');
      return;
    }

    setIsGeneratingSlides(true);
    try {
      const res = await fetch('/api/canva/mcp-bridge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: presentationPrompt,
          slidesCount,
          styleTone,
          documents: contextDocs,
          customKeys: {
            geminiKey1: localGeminiKey1.trim(),
            geminiKey2: localGeminiKey2.trim(),
            canvaClientId: localCanvaClientId.trim(),
            canvaClientSecret: localCanvaClientSecret.trim(),
          },
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        usedKeySlot?: string;
        canvaMessage?: string;
        canvaDesign?: { id: string; title: string; editUrl: string; viewUrl: string } | null;
        presentation?: { presentationTitle: string; slides: SlideItem[] };
      };

      if (!res.ok || !data.ok) {
        showToast(data.error ?? 'Error al generar la presentación con Gemini.');
      } else {
        setUsedKeySlot(data.usedKeySlot ?? null);
        setCanvaStatusMsg(data.canvaMessage ?? null);
        setCreatedCanvaDesign(data.canvaDesign ?? null);
        setGeneratedPresentation(data.presentation ?? null);
        showToast('¡Presentación generada con éxito leyendo tu contexto!');
      }
    } catch {
      showToast('Error de red al conectar con el puente Gemini + Canva.');
    } finally {
      setIsGeneratingSlides(false);
    }
  };

  const handleCopySlideText = async (slide: SlideItem) => {
    const text = `${slide.title}\n${slide.subtitle}\n\n${slide.bulletPoints
      .map((b) => `• ${b}`)
      .join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Diapositiva ${slide.slideNumber} copiada al portapapeles.`);
    } catch {
      showToast('Lista para copiar.');
    }
  };

  const handleOverlayFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setOverlayImageUrl(url);
    showToast('Boceto cargado en el visor óptico.');
  };

  const parametricValuation = useMemo(() => {
    const areaCm2 = canvasW * canvasH;
    const areaBaseGtq = Math.round(areaCm2 * 0.35 * careerIndex);
    const laborGtq = hoursWorked * 65;
    const suggestedNetGtq = areaBaseGtq + laborGtq + materialsCostGtq;
    const galleryRecommendedGtq = Math.ceil(suggestedNetGtq * 1.18);
    return {
      areaCm2,
      areaBaseGtq,
      laborGtq,
      suggestedNetGtq,
      galleryRecommendedGtq,
    };
  }, [canvasW, canvasH, careerIndex, hoursWorked, materialsCostGtq]);

  const handleExportLegalContractPdf = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!GUATEMALA_CUI_REGEX.test(artistCui.trim())) {
      showToast('El CUI/DPI del autor debe tener exactamente 13 dígitos numéricos.');
      return;
    }
    if (!GUATEMALA_CUI_REGEX.test(clientCui.trim())) {
      showToast('El CUI/DPI del comitente debe tener exactamente 13 dígitos numéricos.');
      return;
    }
    if (!GUATEMALA_NIT_REGEX.test(artistNit.trim()) || !GUATEMALA_NIT_REGEX.test(clientNit.trim())) {
      showToast('Verifica el formato del NIT tributario.');
      return;
    }
    if (!clientLegalName.trim() || !clientWhatsapp.trim()) {
      showToast('Ingresa el nombre del cliente y un WhatsApp para emitir el contrato.');
      return;
    }

    try {
      await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: `${artistLegalName.trim()} / ${clientLegalName.trim()}`,
          whatsapp: clientWhatsapp.trim(),
          email: '',
          client_profile: 'artista',
          source_module: `herramienta_contratos_${contractType}`,
          estimated_value_gtq: contractAmountGtq,
          payload_summary: {
            contract_type: contractType,
            artist_cui: artistCui.trim(),
            client_cui: clientCui.trim(),
            work_title: contractWorkTitle,
          },
        }),
      });
    } catch {
      // Continúa impresión limpia
    }

    window.setTimeout(() => {
      window.print();
    }, 200);
  };

  const isKey1Ready = bridgeStatus.geminiKey1Configured || Boolean(localGeminiKey1.trim());
  const isKey2Ready = bridgeStatus.geminiKey2Configured || Boolean(localGeminiKey2.trim());
  const isCanvaIdReady =
    bridgeStatus.canvaClientIdConfigured || Boolean(localCanvaClientId.trim());
  const isCanvaSecReady =
    bridgeStatus.canvaClientSecretConfigured || Boolean(localCanvaClientSecret.trim());

  const canvaAuthHref = `/api/canva/mcp-bridge?action=auth&client_id=${encodeURIComponent(
    localCanvaClientId.trim()
  )}&client_secret=${encodeURIComponent(localCanvaClientSecret.trim())}`;

  return (
    <>
      <div className="print:hidden min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
        <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px]" />

        {toastMessage && (
          <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
            <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
            <p className="text-xs font-medium text-white">{toastMessage}</p>
          </div>
        )}

        <AdaptiveNavbar />

        <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
          {/* Barra Superior de Herramientas */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
            <Link
              href="/herramientas"
              className="inline-flex items-center gap-2 text-xs font-mono-tech text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a las Herramientas del Atelier</span>
            </Link>

            <div className="flex flex-wrap gap-1.5">
              {[
                { slug: 'canva-ai', label: '✨ Canva + Gemini (Presentaciones)' },
                { slug: 'camara-lucida', label: 'Cámara Lúcida' },
                { slug: 'artium-mapper', label: 'MuralMapper AR' },
                { slug: 'mixelab', label: 'Mixelab Pro' },
                { slug: 'composicion', label: 'Proporción Áurea' },
                { slug: 'cotizador', label: 'Cotizador Obra' },
                { slug: 'contratos', label: 'Contratos GT' },
              ].map((t) => (
                <Link
                  key={t.slug}
                  href={`/herramientas/${t.slug}`}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono-tech transition-all ${
                    toolSlug === t.slug
                      ? 'bg-[#FF5500] text-black font-bold'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>

          {/* =================================================================
              ESTUDIO CREADOR DE PRESENTACIONES EN CANVA + LECTOR DE DOCUMENTOS IA
          ================================================================== */}
          {toolSlug === 'canva-ai' && (
            <div className="space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* 7 Columnas: Subidor de Documentos + Redactor por Texto */}
                <form
                  onSubmit={(e) => void handleGenerateCanvaPresentation(e)}
                  className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6 border border-[#FFD000]/40"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                        LECTOR MULTIMODAL DE DOCUMENTOS + CREADOR DE DIAPOSITIVAS CANVA
                      </span>
                      <h1 className="font-serif-museum italic text-3xl sm:text-4xl text-white mt-1">
                        Crear Presentación con Documentos y Texto
                      </h1>
                    </div>
                    <Sparkles className="w-7 h-7 text-[#FFD000]" />
                  </div>

                  {/* NUEVO ESPACIO PARA SUBIR DOCUMENTOS DE CONTEXTO (PDF, TXT, CSV, IMÁGENES) */}
                  <div className="p-5 rounded-2xl bg-[#0055FF]/10 border border-dashed border-[#0055FF] space-y-3">
                    <input
                      ref={docFileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.txt,.md,.csv,.json,image/*"
                      onChange={(e) => void handleUploadContextDocuments(e)}
                      className="hidden"
                    />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-white flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#FFD000]" />
                          <span>
                            Subir Documentos para que la IA los lea ({contextDocs.length} cargados)
                          </span>
                        </p>
                        <p className="text-[11px] text-zinc-300 font-light">
                          Adjunta PDFs, apuntes en TXT/Word, tablas CSV o capturas; Gemini extraerá
                          datos, cifras e ideas de tus archivos para armar las diapositivas.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => docFileInputRef.current?.click()}
                        className="px-4 py-2.5 rounded-full text-xs font-bold bg-[#0055FF] hover:bg-[#FF5500] text-white hover:text-black shrink-0 flex items-center gap-2 transition-all"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir PDF / Documento / Imagen</span>
                      </button>
                    </div>

                    {contextDocs.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        {contextDocs.map((doc, idx) => (
                          <div
                            key={`${doc.name}-${idx}`}
                            className="p-2.5 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between text-xs"
                          >
                            <span className="font-mono-tech text-[#00FF66] truncate max-w-xs">
                              ✓ {doc.name} ({doc.sizeKb} KB)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setContextDocs((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-zinc-400 hover:text-[#FF5500]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Instrucción por Texto */}
                  <div>
                    <label className="block font-mono-tech text-[11px] uppercase text-[#FFD000] mb-2">
                      Escribe qué quieres que Gemini destaque en la presentación *
                    </label>
                    <textarea
                      rows={4}
                      value={presentationPrompt}
                      onChange={(e) => setPresentationPrompt(e.target.value)}
                      placeholder="Ej. Basándote en el PDF que subí, créame una presentación de 8 diapositivas enfocada en..."
                      className="w-full rounded-2xl bg-black/80 border border-white/20 p-4 text-sm text-white leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                        Número de Diapositivas
                      </label>
                      <select
                        value={slidesCount}
                        onChange={(e) => setSlidesCount(Number(e.target.value))}
                        className="w-full rounded-xl bg-black/80 border border-white/15 px-3.5 py-3 text-xs text-white"
                      >
                        <option value={5}>5 Diapositivas (Pitch Rápido)</option>
                        <option value={6}>6 Diapositivas (Ejecutiva Estándar)</option>
                        <option value={8}>8 Diapositivas (Dossier Comercial Completo)</option>
                        <option value={10}>10 Diapositivas (Exposición Magistral)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1.5">
                        Estilo Visual y Narrativo
                      </label>
                      <select
                        value={styleTone}
                        onChange={(e) => setStyleTone(e.target.value)}
                        className="w-full rounded-xl bg-black/80 border border-white/15 px-3.5 py-3 text-xs text-white"
                      >
                        <option value="Ejecutivo B2B & Galería de Lujo">
                          Ejecutivo B2B & Galería de Lujo
                        </option>
                        <option value="Curatorial de Museo & Alta Plástica">
                          Curatorial de Museo & Alta Plástica
                        </option>
                        <option value="Educativo & Cercano para Familias">
                          Educativo & Cercano (Academia)
                        </option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isGeneratingSlides}
                    className="artium-cta-flame w-full py-4 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2.5"
                  >
                    {isGeneratingSlides ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>
                          Leyendo documentos y creando {slidesCount} diapositivas...
                        </span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Generar Presentación con Gemini y Crear en Canva</span>
                      </>
                    )}
                  </button>
                </form>

                {/* 5 Columnas: BÓVEDA RÁPIDA DE CLAVES EN PANTALLA + ESTADO DEL PUENTE */}
                <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-5 border border-[#0055FF]/40">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif-museum italic text-2xl text-white">
                      Estado del Puente (Gemini + Canva)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowKeysForm((prev) => !prev)}
                      className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#FFD000]/20 text-[#FFD000] border border-[#FFD000]/40"
                    >
                      {showKeysForm ? 'Ocultar Cajas' : 'Pegar Claves Aquí'}
                    </button>
                  </div>

                  {/* Cajas directas para pegar las 4 claves y activarlas al instante */}
                  {showKeysForm && (
                    <div className="p-4 rounded-2xl bg-black/80 border border-[#FFD000]/40 space-y-3">
                      <p className="font-mono-tech text-[10px] text-[#FFD000]">
                        BÓVEDA RÁPIDA: PEGA AQUÍ TUS 4 CLAVES PARA ACTIVARLAS AL INSTANTE
                      </p>
                      <input
                        type="password"
                        value={localGeminiKey1}
                        onChange={(e) => setLocalGeminiKey1(e.target.value)}
                        placeholder="1. Pega tu GEMINI_API_KEY (AIzaSy...)"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="password"
                        value={localGeminiKey2}
                        onChange={(e) => setLocalGeminiKey2(e.target.value)}
                        placeholder="2. Pega tu GEMINI_API_KEY_2 (Respaldo)"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={localCanvaClientId}
                        onChange={(e) => setLocalCanvaClientId(e.target.value)}
                        placeholder="3. Pega tu CANVA_CLIENT_ID"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="password"
                        value={localCanvaClientSecret}
                        onChange={(e) => setLocalCanvaClientSecret(e.target.value)}
                        placeholder="4. Pega tu CANVA_CLIENT_SECRET"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={handleSaveKeysLocally}
                        className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#00FF66] text-black"
                      >
                        Guardar y Activar Mis 4 Claves Ahora
                      </button>
                    </div>
                  )}

                  {/* Semáforo de las 5 conexiones */}
                  <div className="space-y-2 text-xs">
                    {[
                      { label: '1. GEMINI_API_KEY (Clave 1)', ok: isKey1Ready },
                      { label: '2. GEMINI_API_KEY_2 (Clave 2)', ok: isKey2Ready },
                      { label: '3. CANVA_CLIENT_ID', ok: isCanvaIdReady },
                      { label: '4. CANVA_CLIENT_SECRET', ok: isCanvaSecReady },
                      {
                        label: '5. Cuenta de Canva Autorizada',
                        ok: bridgeStatus.canvaOAuthConnected,
                      },
                    ].map((st) => (
                      <div
                        key={st.label}
                        className="p-3 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between"
                      >
                        <span className="font-mono-tech text-[11px] text-zinc-200">{st.label}</span>
                        {st.ok ? (
                          <span className="font-mono-tech text-[10px] text-[#00FF66] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> LISTA
                          </span>
                        ) : (
                          <span className="font-mono-tech text-[10px] text-[#FFD000] flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> FALTA
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* URL de Redirección Unificada (Sin 404) */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/15 space-y-2">
                    <span className="font-mono-tech text-[10px] text-[#FFD000] block">
                      URL DE REDIRECCIÓN UNIFICADA PARA CANVA DEVELOPERS:
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={callbackUrl}
                        className="flex-1 rounded-xl bg-black px-3 py-2 font-mono-tech text-[10px] text-[#00FF66] border border-white/10"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(callbackUrl);
                          showToast('URL copiada. Pégala en Redirect URLs de Canva.');
                        }}
                        className="p-2 rounded-xl bg-[#0055FF] text-white"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <a
                    href={canvaAuthHref}
                    className="w-full py-3.5 rounded-full text-xs font-bold bg-[#0055FF] hover:bg-[#0055FF]/80 text-white flex items-center justify-center gap-2"
                  >
                    <Key className="w-4 h-4 text-[#FFD000]" />
                    <span>
                      {bridgeStatus.canvaOAuthConnected
                        ? 'Reconectar Mi Cuenta de Canva'
                        : 'Autorizar Mi Cuenta de Canva (OAuth)'}
                    </span>
                  </a>
                </div>
              </div>

              {/* ===============================================================
                  DIAPOSITIVAS GENERADAS + BOTÓN PARA ABRIR EN CANVA.COM
              ================================================================ */}
              {generatedPresentation && (
                <section className="gallery-glass rounded-[32px] p-6 sm:p-10 space-y-8 border-2 border-[#00FF66]/40">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-6">
                    <div className="space-y-1">
                      <span className="font-mono-tech text-[10px] text-[#00FF66]">
                        PRESENTACIÓN GENERADA CON {usedKeySlot}
                      </span>
                      <h2 className="font-serif-museum italic text-3xl sm:text-4xl text-white">
                        “{generatedPresentation.presentationTitle}”
                      </h2>
                      {canvaStatusMsg && (
                        <p className="text-xs text-[#FFD000]">{canvaStatusMsg}</p>
                      )}
                    </div>

                    {createdCanvaDesign && (
                      <a
                        href={createdCanvaDesign.editUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="artium-cta-flame px-7 py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 shrink-0"
                      >
                        <Layers className="w-4 h-4" />
                        <span>Abrir Presentación en Canva.com</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {generatedPresentation.slides.map((slide) => (
                      <div
                        key={slide.slideNumber}
                        className="rounded-3xl bg-gradient-to-br from-[#0A1024] via-[#05060A] to-[#1A0B05] border border-white/15 p-6 flex flex-col justify-between space-y-5 shadow-2xl"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#0055FF]/30 text-[#FFD000] border border-[#0055FF]/50">
                              DIAPOSITIVA 0{slide.slideNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopySlideText(slide)}
                              className="text-xs font-mono-tech text-zinc-400 hover:text-white flex items-center gap-1"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar Texto</span>
                            </button>
                          </div>

                          <div>
                            <h3 className="font-serif-museum italic text-2xl text-white">
                              {slide.title}
                            </h3>
                            <p className="text-xs font-mono-tech text-[#FF5500] mt-0.5">
                              {slide.subtitle}
                            </p>
                          </div>

                          <ul className="space-y-1.5 pt-2">
                            {slide.bulletPoints.map((pt, i) => (
                              <li
                                key={i}
                                className="text-xs text-zinc-200 flex items-start gap-2 leading-relaxed"
                              >
                                <span className="text-[#FFD000] font-bold">•</span>
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-4 border-t border-white/10 space-y-2 text-[11px]">
                          <p className="text-zinc-400">
                            <strong className="text-[#00FF66]">Dirección Visual Canva:</strong>{' '}
                            {slide.visualDirection}
                          </p>
                          <p className="text-zinc-400 italic">
                            <strong className="text-[#FFD000] not-italic">Nota de Orador:</strong>{' '}
                            “{slide.speakerNotes}”
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Resto de Herramientas (Cámara Lúcida, MuralMapper, Contratos, etc.) */}
          {(toolSlug === 'camara-lucida' || toolSlug === 'artium-mapper') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 gallery-glass rounded-[32px] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-serif-museum italic text-2xl text-white">
                    {toolSlug === 'artium-mapper' ? 'MuralMapper AR' : 'Cámara Lúcida v21.1'}
                  </h1>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleWebRtcCamera()}
                      className="px-4 py-2 rounded-full text-xs font-bold bg-[#00FF66] text-black"
                    >
                      {cameraActive ? 'Apagar Cámara' : 'Activar Cámara'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCanvasLocked((prev) => !prev)}
                      className="px-3.5 py-2 rounded-full text-xs font-mono-tech bg-white/10 text-white"
                    >
                      {canvasLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="relative h-[440px] rounded-2xl overflow-hidden bg-zinc-950 border border-white/15 flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`absolute inset-0 w-full h-full object-cover ${
                      cameraActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  <img
                    src={overlayImageUrl}
                    alt="Boceto"
                    style={{
                      opacity: overlayOpacity / 100,
                      transform: `perspective(800px) rotateY(${keystoneSkewX}deg) scale(${
                        keystoneScale / 100
                      })`,
                      filter: edgeContourMode
                        ? 'grayscale(100%) contrast(350%) invert(100%)'
                        : 'none',
                    }}
                    className="relative z-10 max-h-[390px] object-contain pointer-events-none"
                  />
                  {showTriangleGrid && (
                    <svg
                      viewBox="0 0 400 300"
                      className="absolute inset-0 w-full h-full z-20 pointer-events-none"
                    >
                      <line x1="0" y1="0" x2="400" y2="300" stroke="#FFD000" strokeOpacity="0.4" />
                      <line x1="400" y1="0" x2="0" y2="300" stroke="#FFD000" strokeOpacity="0.4" />
                    </svg>
                  )}
                </div>
              </div>
              <div className="lg:col-span-4 gallery-glass rounded-[32px] p-6 space-y-4">
                <label className="block p-4 rounded-2xl bg-white/[0.04] border border-dashed border-white/20 cursor-pointer text-center">
                  <Upload className="w-5 h-5 text-[#FFD000] mx-auto" />
                  <span className="text-xs font-bold text-white block mt-1">Subir Boceto</span>
                  <input type="file" accept="image/*" onChange={handleOverlayFileUpload} className="hidden" />
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  className="w-full artium-slider"
                />
                <input
                  type="range"
                  min={40}
                  max={160}
                  value={keystoneScale}
                  onChange={(e) => setKeystoneScale(Number(e.target.value))}
                  className="w-full artium-slider"
                />
                <input
                  type="range"
                  min={-35}
                  max={35}
                  value={keystoneSkewX}
                  onChange={(e) => setKeystoneSkewX(Number(e.target.value))}
                  className="w-full artium-slider"
                />
              </div>
            </div>
          )}

          {toolSlug === 'contratos' && (
            <form
              onSubmit={(e) => void handleExportLegalContractPdf(e)}
              className="gallery-glass rounded-[32px] p-8 space-y-5"
            >
              <h1 className="font-serif-museum italic text-3xl text-white">
                Generador de Contratos Legales GT (Decreto 33-98)
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={artistLegalName}
                  onChange={(e) => setArtistLegalName(e.target.value)}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  maxLength={13}
                  required
                  value={artistCui}
                  onChange={(e) => setArtistCui(e.target.value.replace(/\D/g, ''))}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 font-mono-tech text-xs text-[#00FF66]"
                />
                <input
                  type="text"
                  required
                  value={artistNit}
                  onChange={(e) => setArtistNit(e.target.value)}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={clientLegalName}
                  onChange={(e) => setClientLegalName(e.target.value)}
                  placeholder="Nombre del Cliente *"
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  maxLength={13}
                  required
                  value={clientCui}
                  onChange={(e) => setClientCui(e.target.value.replace(/\D/g, ''))}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 font-mono-tech text-xs text-[#00FF66]"
                />
                <input
                  type="tel"
                  required
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  placeholder="WhatsApp *"
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={contractWorkTitle}
                  onChange={(e) => setContractWorkTitle(e.target.value)}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  value={contractAmountGtq}
                  onChange={(e) => setContractAmountGtq(Number(e.target.value))}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                />
                <input
                  type="number"
                  value={contractDeliveryDays}
                  onChange={(e) => setContractDeliveryDays(Number(e.target.value))}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Emitir y Descargar Contrato Legal en PDF
              </button>
            </form>
          )}

          {toolSlug !== 'canva-ai' &&
            toolSlug !== 'camara-lucida' &&
            toolSlug !== 'artium-mapper' &&
            toolSlug !== 'contratos' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                    {toolSlug === 'mixelab' && <FlaskConical className="w-6 h-6 text-[#FF5500]" />}
                    {toolSlug === 'composicion' && <Compass className="w-6 h-6 text-[#FFD000]" />}
                    {toolSlug === 'cotizador' && <Calculator className="w-6 h-6 text-[#0055FF]" />}
                    {toolSlug === 'narrator' && <Volume2 className="w-6 h-6 text-[#FF5500]" />}
                    {toolSlug === 'code-gallery' && <Code2 className="w-6 h-6 text-[#00FF66]" />}
                    <h1 className="font-serif-museum italic text-3xl text-white capitalize">
                      Instrumento: {toolSlug.replace('-', ' ')}
                    </h1>
                  </div>

                  {toolSlug === 'composicion' ? (
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        {(['fibonacci', 'tercios', 'diagonales'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setGoldenOverlayType(mode)}
                            className="px-4 py-2 rounded-full text-xs font-mono-tech uppercase bg-white/10 text-white"
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                      <img
                        src={overlayImageUrl}
                        alt="Lienzo"
                        className="w-full h-80 object-cover rounded-2xl"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        type="number"
                        value={canvasW}
                        onChange={(e) => setCanvasW(Number(e.target.value))}
                        className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={canvasH}
                        onChange={(e) => setCanvasH(Number(e.target.value))}
                        className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={hoursWorked}
                        onChange={(e) => setHoursWorked(Number(e.target.value))}
                        className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={materialsCostGtq}
                        onChange={(e) => setMaterialsCostGtq(Number(e.target.value))}
                        className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                      />
                      {toolSlug === 'narrator' && (
                        <textarea
                          rows={2}
                          value={narratorTheme}
                          onChange={(e) => setNarratorTheme(e.target.value)}
                          className="col-span-2 rounded-xl bg-black/70 border border-white/15 p-3 text-xs text-white"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border border-[#FFD000]/35 space-y-4">
                  <h2 className="font-serif-museum italic text-3xl text-white">
                    Dictamen de Valuación
                  </h2>
                  <p className="font-neo-display text-2xl font-extrabold text-[#FFD000]">
                    Q {parametricValuation.galleryRecommendedGtq.toLocaleString()}.00
                  </p>
                </div>
              </div>
            )}
        </main>
      </div>

      <div className="hidden print:block bg-white text-zinc-950 p-8 max-w-[210mm] mx-auto font-sans text-xs">
        <h1 className="font-bold text-lg">CONTRATO DE CREACIÓN ARTÍSTICA — DECRETO 33-98</h1>
        <p>
          Autor: {artistLegalName} (CUI {artistCui}) • Cliente: {clientLegalName} (CUI {clientCui})
          • Obra: {contractWorkTitle} • Valor: Q {contractAmountGtq.toLocaleString()}.00.
        </p>
      </div>
    </>
  );
}
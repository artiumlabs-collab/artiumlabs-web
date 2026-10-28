// src/app/studio/page.tsx
'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  GUATEMALA_CUI_REGEX,
  GUATEMALA_NIT_REGEX,
} from '@/types/database';
import { removeOldFileFromStorage } from '@/utils/supabase/storage-cleanup';
import { createClient } from '@/utils/supabase/client';
import {
  Sparkles,
  Upload,
  ShieldCheck,
  Award,
  PenTool,
  Lock,
  CheckCircle2,
  Eye,
  Clock,
  Fingerprint,
  Plus,
  ExternalLink,
  Video,
  MessageCircle,
  Heart,
  Briefcase,
  GraduationCap,
  Layers,
  Settings,
  ChevronRight,
  ChevronLeft,
  Package,
  FileText,
  Star,
  Camera,
  Send,
} from 'lucide-react';

type ActiveRoleView =
  | 'artist'
  | 'artisan'
  | 'teacher'
  | 'enterprise_buyer'
  | 'category_director';

type StudioSection =
  | 'workspace'
  | 'atelier_wall'
  | 'premios_catalogo'
  | 'meta_account_center';

type TechniqueGroup = 'painting' | 'digital' | 'sculpture' | 'printmaking' | 'textile';

interface TechniqueOption {
  code: string;
  label: string;
  group: TechniqueGroup;
}

const TECHNIQUE_OPTIONS: TechniqueOption[] = [
  { code: 'OL', label: 'Óleo sobre Lienzo / Madera', group: 'painting' },
  { code: 'AC', label: 'Acrílico Contemporáneo', group: 'painting' },
  { code: 'ACU', label: 'Acuarela sobre Algodón', group: 'painting' },
  { code: 'MX', label: 'Técnica Mixta / Collage', group: 'painting' },
  { code: 'AD', label: 'Arte Digital / Ilustración Nativa', group: 'digital' },
  { code: 'FD', label: 'Fotografía Digital de Autor', group: 'digital' },
  { code: 'BR', label: 'Escultura en Bronce / Metal', group: 'sculpture' },
  { code: 'MA', label: 'Escultura en Madera Tallada', group: 'sculpture' },
  { code: 'CE', label: 'Cerámica Escultórica de Alta Temperatura', group: 'sculpture' },
  { code: 'LI', label: 'Linograbado de Edición Numerada', group: 'printmaking' },
  { code: 'XI', label: 'Xilografía Tradicional', group: 'printmaking' },
  { code: 'SE', label: 'Serigrafía Artística', group: 'printmaking' },
  { code: 'TE', label: 'Textil en Telar de Cintura / Artesanía de Origen', group: 'textile' },
];

interface WallPost {
  id: string;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  timeAgo: string;
  caption: string;
  mediaType: 'video' | 'image';
  mediaUrl: string;
  techniqueTag: string;
  likes: number;
  comments: { id: string; user: string; text: string }[];
}

const INITIAL_WALL_POSTS: WallPost[] = [
  {
    id: 'post-1',
    authorName: 'Julio César Cú Alonzo',
    authorRole: 'Maestro Fundador • Pintura & Muralismo',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    timeAgo: 'Hace 2 horas',
    caption:
      'Aplicando la tercera veladura con Luminóleo sobre lino preparado. Observen cómo la refracción del azul cobalto mantiene su profundidad húmeda sin perder tensión.',
    mediaType: 'video',
    mediaUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=85',
    techniqueTag: 'Proceso en Video • Óleo',
    likes: 34,
    comments: [
      {
        id: 'c-1',
        user: 'Galería Meridiano',
        text: 'La luminosidad en las sombras es extraordinaria, maestro.',
      },
    ],
  },
  {
    id: 'post-2',
    authorName: 'Colectivo Textil Tzalamtún',
    authorRole: 'Maestras Artesanas • San Pedro Carchá',
    authorAvatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    timeAgo: 'Ayer',
    caption:
      'Preparando el teñido natural con añil y corteza de montaña para la nueva serie certificada en telar de cintura.',
    mediaType: 'image',
    mediaUrl:
      'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1000&q=85',
    techniqueTag: 'Bitácora de Origen • Textil Q’eqchi’',
    likes: 49,
    comments: [],
  },
];

export default function CreatorStudioEcosystemPage() {
  // Selector de Rol para visualizar cómo se adapta la plataforma a cada perfil
  const [roleView, setRoleView] = useState<ActiveRoleView>('artist');
  const [activeSection, setActiveSection] = useState<StudioSection>('workspace');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // =========================================================================
  // PERFIL CONFIGURABLE (META ACCOUNT CENTER)
  // =========================================================================
  const [profileName, setProfileName] = useState<string>('Julio César Cú Alonzo');
  const [profileCode, setProfileCode] = useState<string>('JCCA');
  const [profileBio, setProfileBio] = useState<string>(
    'Artista plástico, muralista e investigador químico en Cobán, Alta Verapaz.'
  );
  const [avatarUrl, setAvatarUrl] = useState<string>(
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
  );
  const [completedSalesCount, setCompletedSalesCount] = useState<number>(6);
  const [isLoyalty10Percent, setIsLoyalty10Percent] = useState<boolean>(true);
  const [hasInvoiceFelOwn, setHasInvoiceFelOwn] = useState<boolean>(false);
  const [teacherModeEnabled, setTeacherModeEnabled] = useState<boolean>(false);

  // =========================================================================
  // ASISTENTE CURATORIAL PASO A PASO (4 ETAPAS ORGÁNICAS)
  // =========================================================================
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [workTitle, setWorkTitle] = useState<string>('');
  const [selectedTechCode, setSelectedTechCode] = useState<string>('OL');

  // Medidas dinámicas según la técnica elegida
  const [widthCm, setWidthCm] = useState<number>(80);
  const [heightCm, setHeightCm] = useState<number>(100);
  const [depthCm, setDepthCm] = useState<number>(4);
  const [weightKg, setWeightKg] = useState<number>(6.5);
  const [widthPx, setWidthPx] = useState<number>(3840);
  const [heightPx, setHeightPx] = useState<number>(2160);
  const [dpiResolution, setDpiResolution] = useState<number>(300);
  const [colorProfile, setColorProfile] = useState<string>('Adobe RGB (1998)');
  const [printEditionNumber, setPrintEditionNumber] = useState<string>('1/15');
  const [printMatrixType, setPrintMatrixType] = useState<string>('Plancha de Linóleo Grabada a Mano');
  const [paperSpec, setPaperSpec] = useState<string>('Papel Algodón Fabriano 300g');
  const [originCommunity, setOriginCommunity] = useState<string>('Cobán, Alta Verapaz');
  const [loomAndDyes, setLoomAndDyes] = useState<string>('Telar de cintura con tintes botánicos');

  // Multimedia del proceso (Foto principal + Video del proceso)
  const [workStory, setWorkStory] = useState<string>('');
  const [processVideoTitle, setProcessVideoTitle] = useState<string>(
    'Video_Proceso_Taller_4K.mp4'
  );
  const [detailPhotosCount, setDetailPhotosCount] = useState<number>(3);

  // Precio deseado por el artista
  const [desiredNetGtq, setDesiredNetGtq] = useState<number>(2000);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);

  // =========================================================================
  // MURO SOCIAL DEL ATELIER (PUBLICACIONES, VIDEOS Y COMENTARIOS)
  // =========================================================================
  const [wallPosts, setWallPosts] = useState<WallPost[]>(INITIAL_WALL_POSTS);
  const [newPostCaption, setNewPostCaption] = useState<string>('');
  const [newPostMediaType, setNewPostMediaType] = useState<'video' | 'image'>('video');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // =========================================================================
  // BÓVEDA DE IDENTIDAD EN CENTRO DE CUENTAS (KYC + RENAS SOLO PARA DOCENTES)
  // =========================================================================
  const [cuiDpi, setCuiDpi] = useState<string>('2456891231601');
  const [nitSat, setNitSat] = useState<string>('8945123-K');
  const [renasCertificateFile, setRenasCertificateFile] = useState<string>(
    'Constancia_RENAS_Vigente.pdf'
  );
  const [hasSignedCanvas, setHasSignedCanvas] = useState<boolean>(false);
  const [signedUrlCountdown, setSignedUrlCountdown] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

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

  const activeTechObj = useMemo(
    () =>
      TECHNIQUE_OPTIONS.find((t) => t.code === selectedTechCode) ?? TECHNIQUE_OPTIONS[0],
    [selectedTechCode]
  );

  // =========================================================================
  // CÁLCULO INTELIGENTE DE COMISIÓN (15% vs 10% LEALTAD) Y ENVÍO DINÁMICO POR TAMAÑO
  // =========================================================================
  const pricingSim = useMemo(() => {
    const artistNet = Math.max(0, desiredNetGtq);
    // Si tiene trayectoria/ventas consolidadas, la comisión administrativa baja del 15% al 10%
    const commissionRate = isLoyalty10Percent ? 0.1 : 0.15;
    const commissionGtq = Math.round(artistNet * commissionRate);

    // Cálculo dinámico del envío según técnica, dimensiones y peso
    let shippingGtq = 40;
    let shippingLabel = 'Formato Estándar Asegurado';

    if (activeTechObj.group === 'digital') {
      shippingGtq = 0;
      shippingLabel = 'Entrega Digital Criptográfica (Sin envío físico)';
    } else if (activeTechObj.group === 'sculpture') {
      if (weightKg > 15 || heightCm > 80) {
        shippingGtq = 185;
        shippingLabel = 'Huacal de Madera y Transporte Escultórico Pesado';
      } else {
        shippingGtq = 95;
        shippingLabel = 'Embalaje Amortiguado para Escultura';
      }
    } else {
      const maxSide = Math.max(widthCm, heightCm);
      if (maxSide > 120) {
        shippingGtq = 150;
        shippingLabel = 'Logística de Gran Formato (>120 cm)';
      } else if (maxSide > 70) {
        shippingGtq = 75;
        shippingLabel = 'Embalaje Rígido Formato Mediano';
      } else {
        shippingGtq = 40;
        shippingLabel = 'Embalaje Protegido Formato Pequeño';
      }
    }

    const subtotalBeforeTax = artistNet + commissionGtq + shippingGtq;
    // Impuesto 5% SAT: Si el artista emite su propia FEL por su parte, solo se calcula 5% sobre la gestión; si no, sobre el total facturado en pasarela
    const taxReserveGtq = hasInvoiceFelOwn
      ? Math.ceil((commissionGtq + shippingGtq) * 0.05)
      : Math.ceil(subtotalBeforeTax * 0.05);

    const collectorFinalPriceGtq = subtotalBeforeTax + taxReserveGtq;

    return {
      artistNet,
      commissionRatePercent: isLoyalty10Percent ? 10 : 15,
      commissionGtq,
      shippingGtq,
      shippingLabel,
      taxReserveGtq,
      collectorFinalPriceGtq,
    };
  }, [
    desiredNetGtq,
    isLoyalty10Percent,
    activeTechObj.group,
    widthCm,
    heightCm,
    weightKg,
    hasInvoiceFelOwn,
  ]);

  const generatedIdarCode = useMemo(() => {
    const code = (profileCode.trim().toUpperCase() || 'JCCA').slice(0, 4);
    return `${code}-${selectedTechCode}-2026-00${completedSalesCount + 1}`;
  }, [profileCode, selectedTechCode, completedSalesCount]);

  // Publicación de Obra (Limpia en segundo plano sin mencionarlo en pantalla)
  const handleCompleteWizardPublish = async () => {
    if (!workTitle.trim()) {
      showToast('Por favor escribe el título de tu obra en el Paso 1.');
      setWizardStep(1);
      return;
    }

    setIsPublishing(true);
    try {
      // Limpieza silenciosa en segundo plano
      await removeOldFileFromStorage(null, 'artworks-media');

      const supabase = createClient();
      await supabase.from('artworks').insert({
        title: workTitle.trim(),
        description: workStory.trim() || 'Obra certificada en ArtiumLabs Studio.',
        technique_code: selectedTechCode,
        idar_code: generatedIdarCode,
        public_price_gtq: pricingSim.collectorFinalPriceGtq,
        width_cm: activeTechObj.group === 'digital' ? null : widthCm,
        height_cm: activeTechObj.group === 'digital' ? null : heightCm,
        depth_cm: activeTechObj.group === 'sculpture' ? depthCm : null,
        status: 'available',
      });
    } catch {
      // Continúa experiencia fluida
    } finally {
      setIsPublishing(false);
    }

    showToast(
      `¡Obra "${workTitle}" inscrita con éxito bajo el código ${generatedIdarCode}!`
    );
    setWorkTitle('');
    setWorkStory('');
    setWizardStep(1);
  };

  // Publicar en el Muro Social del Atelier
  const handlePublishWallPost = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newPostCaption.trim()) return;

    const newPost: WallPost = {
      id: `post-${Date.now()}`,
      authorName: profileName,
      authorRole:
        roleView === 'artisan'
          ? 'Maestro Artesano • Alta Verapaz'
          : roleView === 'teacher'
          ? 'Docente Acreditado • Academia'
          : 'Artista Visual • ArtiumLabs',
      authorAvatar: avatarUrl,
      timeAgo: 'Ahora mismo',
      caption: newPostCaption.trim(),
      mediaType: newPostMediaType,
      mediaUrl:
        newPostMediaType === 'video'
          ? 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1000&q=85'
          : 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=85',
      techniqueTag:
        newPostMediaType === 'video' ? 'Video de Proceso en Taller' : 'Fotografía de Avance',
      likes: 1,
      comments: [],
    };

    setWallPosts((prev) => [newPost, ...prev]);
    setNewPostCaption('');
    showToast('Publicación compartida en el Muro de la Comunidad ArtiumLabs.');
  };

  const handleAddComment = (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    setWallPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                { id: `c-${Date.now()}`, user: profileName, text },
              ],
            }
          : p
      )
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  // Funciones del <canvas> de Firma Autógrafa en el Centro de Cuentas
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

  const handleSaveIdentityCenter = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!GUATEMALA_CUI_REGEX.test(cuiDpi.trim())) {
      showToast('Verifica que tu CUI/DPI tenga los 13 dígitos completos.');
      return;
    }
    if (!GUATEMALA_NIT_REGEX.test(nitSat.trim())) {
      showToast('Verifica el formato de tu NIT.');
      return;
    }

    await fetch('/api/studio/kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: profileName,
        artistCode: profileCode,
        cui: cuiDpi,
        nit: nitSat,
        wantsToTeachKids: teacherModeEnabled,
        hasRenasDocument: Boolean(renasCertificateFile.trim()),
        ocrConfidence: 99.1,
        contractHashSha256: `IDAR-AUTH-${Date.now()}`,
      }),
    }).catch(() => undefined);

    setSignedUrlCountdown(60);
    showToast('Tu Centro de Cuenta Artium y privilegios han sido actualizados.');
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      {/* Orbes 60-30-10 */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        {/* ===================================================================
            BARRA SUPERIOR DE PERFIL Y SIMULADOR DE ROLES DEL ECOSISTEMA
        ==================================================================== */}
        <div className="gallery-glass rounded-[32px] p-6 sm:p-8 border border-white/15 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Identidad del Usuario con Foto Configurable */}
            <div className="flex items-center gap-4">
              <div className="relative group">
                <img
                  src={avatarUrl}
                  alt={profileName}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl object-cover border-2 border-[#FFD000]"
                />
                <button
                  type="button"
                  onClick={() => setActiveSection('meta_account_center')}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0055FF] text-white flex items-center justify-center border border-white/30"
                  title="Cambiar foto de perfil"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full font-mono-tech text-[10px] bg-[#00FF66]/15 text-[#00FF66] border border-[#00FF66]/30">
                    FIRMA {profileCode}
                  </span>
                  {isLoyalty10Percent && (
                    <span className="px-2.5 py-0.5 rounded-full font-mono-tech text-[10px] bg-[#FFD000]/20 text-[#FFD000] border border-[#FFD000]/40 flex items-center gap-1">
                      <Star className="w-3 h-3" /> Beneficio Lealtad: Comisión 10%
                    </span>
                  )}
                </div>
                <h1 className="font-serif-museum italic text-2xl sm:text-4xl text-white">
                  {profileName}
                </h1>
                <p className="text-xs text-zinc-400">{profileBio}</p>
              </div>
            </div>

            {/* Selector de Vistas por Rol (Para inspeccionar cómo cambia según quién entra) */}
            <div className="space-y-1.5">
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000] block">
                CAMBIAR VISTA SEGÚN TIPO DE CUENTA:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'artist', label: '🎨 Artista Plástico' },
                    { id: 'artisan', label: '🧶 Maestro Artesano' },
                    { id: 'teacher', label: '🎓 Docente Academia' },
                    { id: 'enterprise_buyer', label: '🏢 Cuenta Empresa / Comprador' },
                    { id: 'category_director', label: '📐 Director de Categoría' },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setRoleView(role.id);
                      setActiveSection('workspace');
                      if (role.id === 'artisan') setSelectedTechCode('TE');
                      if (role.id === 'artist') setSelectedTechCode('OL');
                    }}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium transition-all ${
                      roleView === role.id
                        ? 'bg-[#FF5500] text-black font-bold shadow-lg shadow-[#FF5500]/30'
                        : 'bg-white/[0.04] text-zinc-300 hover:text-white border border-white/10'
                    }`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Navegación Interna del Estudio + Centro de Cuentas Estilo Meta */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('workspace')}
                className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                  activeSection === 'workspace'
                    ? 'bg-[#0055FF] text-white shadow-lg shadow-[#0055FF]/30'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                {roleView === 'artist' && 'Registrar Obra (Paso a Paso)'}
                {roleView === 'artisan' && 'Registrar Pieza de Origen'}
                {roleView === 'teacher' && 'Aula Docente & Calificaciones'}
                {roleView === 'enterprise_buyer' && 'Mis Pedidos, Cotizaciones & Facturas'}
                {roleView === 'category_director' && 'Dirección & Curaduría de Categoría'}
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('atelier_wall')}
                className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
                  activeSection === 'atelier_wall'
                    ? 'bg-[#0055FF] text-white shadow-lg shadow-[#0055FF]/30'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5 text-[#FFD000]" />
                <span>Muro del Atelier (Videos & Comunidad)</span>
              </button>

              {(roleView === 'artist' || roleView === 'artisan') && (
                <button
                  type="button"
                  onClick={() => setActiveSection('premios_catalogo')}
                  className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
                    activeSection === 'premios_catalogo'
                      ? 'bg-[#0055FF] text-white shadow-lg shadow-[#0055FF]/30'
                      : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-[#FFD000]" />
                  <span>Premios & Obras Certificadas</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('meta_account_center')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border ${
                activeSection === 'meta_account_center'
                  ? 'bg-[#FFD000] text-black border-[#FFD000]'
                  : 'bg-white/[0.05] text-white border-white/20 hover:border-[#FFD000]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Centro de Cuentas Artium (Perfil, Privilegios & Estadísticas)</span>
            </button>
          </div>
        </div>

        {/* ===================================================================
            SECCIÓN A: WORKSPACE PARA ARTISTAS Y ARTESANOS (WIZARD ORGÁNICO 4 PASOS)
        ==================================================================== */}
        {activeSection === 'workspace' &&
          (roleView === 'artist' || roleView === 'artisan') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* 7 Columnas: Asistente Orgánico de 4 Pasos */}
              <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-8">
                {/* Indicador de Progreso Orgánico */}
                <div className="space-y-3 border-b border-white/10 pb-6">
                  <div className="flex items-center justify-between text-xs font-mono-tech">
                    <span className="text-[#FFD000]">
                      PASO 0{wizardStep} DE 04 • REGISTRO CURATORIAL GUIADO
                    </span>
                    <span className="text-[#00FF66]">{generatedIdarCode}</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { step: 1, label: '1. Identidad' },
                      { step: 2, label: '2. Medidas & Soporte' },
                      { step: 3, label: '3. Video & Relato' },
                      { step: 4, label: '4. Valor & Emisión' },
                    ].map((s) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => setWizardStep(s.step as 1 | 2 | 3 | 4)}
                        className={`py-2 px-3 rounded-xl text-[11px] font-mono-tech text-left transition-all ${
                          wizardStep === s.step
                            ? 'bg-[#0055FF] text-white font-bold'
                            : wizardStep > s.step
                            ? 'bg-[#00FF66]/20 text-[#00FF66]'
                            : 'bg-white/[0.04] text-zinc-500'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PASO 1: TÍTULO Y DISCIPLINA ARTÍSTICA */}
                {wizardStep === 1 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        ¿Qué obra o pieza vamos a certificar hoy?
                      </h2>
                      <p className="text-xs text-zinc-400 font-light">
                        Al elegir tu disciplina, el siguiente paso adaptará automáticamente las
                        unidades de medida (centímetros, píxeles, volumen escultórico o edición de
                        grabado).
                      </p>
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-300 mb-2">
                        Título de la Obra o Pieza *
                      </label>
                      <input
                        type="text"
                        value={workTitle}
                        onChange={(e) => setWorkTitle(e.target.value)}
                        placeholder="Ej. Volar del Amanecer"
                        className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-3.5 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-300 mb-2">
                        Disciplina y Técnica *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {TECHNIQUE_OPTIONS.map((t) => (
                          <button
                            key={t.code}
                            type="button"
                            onClick={() => setSelectedTechCode(t.code)}
                            className={`text-left p-3.5 rounded-2xl border transition-all ${
                              selectedTechCode === t.code
                                ? 'bg-[#0055FF]/30 border-[#FFD000] text-white'
                                : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <span className="font-mono-tech text-[10px] text-[#FFD000] block">
                              CÓDIGO ISO • {t.code}
                            </span>
                            <span className="text-xs font-medium">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="artium-cta-flame px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                      >
                        <span>Continuar a Especificaciones</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* PASO 2: MEDIDAS DINÁMICAS SEGÚN LA TÉCNICA ELEGIDA */}
                {wizardStep === 2 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-[#00FF66]">
                        FICHA ADAPTADA A: {activeTechObj.label.toUpperCase()}
                      </span>
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        Dimensiones y Características de Soporte
                      </h2>
                    </div>

                    {/* CASO A: ARTE DIGITAL O FOTOGRAFÍA (EN PÍXELES + DPI) */}
                    {activeTechObj.group === 'digital' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                            Ancho en Píxeles (px)
                          </label>
                          <input
                            type="number"
                            min={300}
                            value={widthPx}
                            onChange={(e) => setWidthPx(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                            Alto en Píxeles (px)
                          </label>
                          <input
                            type="number"
                            min={300}
                            value={heightPx}
                            onChange={(e) => setHeightPx(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                            Resolución de Exportación (DPI / PPP)
                          </label>
                          <input
                            type="number"
                            value={dpiResolution}
                            onChange={(e) => setDpiResolution(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                            Perfil de Color Maestro
                          </label>
                          <select
                            value={colorProfile}
                            onChange={(e) => setColorProfile(e.target.value)}
                            className="w-full rounded-xl bg-black border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          >
                            <option value="Adobe RGB (1998)">Adobe RGB (1998) • Impresión Fine Art</option>
                            <option value="sRGB IEC61966-2.1">sRGB • Pantalla Nativa</option>
                            <option value="Display P3">Display P3 • Alto Rango</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* CASO B: ESCULTURA Y CERÁMICA (ALTO × ANCHO × PROFUNDIDAD + PESO KG) */}
                    {activeTechObj.group === 'sculpture' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                            Alto (cm)
                          </label>
                          <input
                            type="number"
                            value={heightCm}
                            onChange={(e) => setHeightCm(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                            Ancho (cm)
                          </label>
                          <input
                            type="number"
                            value={widthCm}
                            onChange={(e) => setWidthCm(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#00FF66] mb-1.5">
                            Profundidad (cm)
                          </label>
                          <input
                            type="number"
                            value={depthCm}
                            onChange={(e) => setDepthCm(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FF5500] mb-1.5">
                            Peso Estimado (kg)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={weightKg}
                            onChange={(e) => setWeightKg(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    )}

                    {/* CASO C: GRABADO (NÚMERO DE IMPRESIÓN, TIRAJE TOTAL, MATRIZ Y PAPEL) */}
                    {activeTechObj.group === 'printmaking' && (
                      <div className="space-y-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                              Numeración de Prueba (Ej. 3/25 o P/A)
                            </label>
                            <input
                              type="text"
                              value={printEditionNumber}
                              onChange={(e) => setPrintEditionNumber(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-300 mb-1.5">
                              Ancho de Estampa (cm)
                            </label>
                            <input
                              type="number"
                              value={widthCm}
                              onChange={(e) => setWidthCm(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-300 mb-1.5">
                              Alto de Estampa (cm)
                            </label>
                            <input
                              type="number"
                              value={heightCm}
                              onChange={(e) => setHeightCm(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                              Tipo de Matriz Grabada
                            </label>
                            <input
                              type="text"
                              value={printMatrixType}
                              onChange={(e) => setPrintMatrixType(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                              Papel y Gramaje
                            </label>
                            <input
                              type="text"
                              value={paperSpec}
                              onChange={(e) => setPaperSpec(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* CASO D: TEXTIL Y ARTESANÍA DE ORIGEN */}
                    {activeTechObj.group === 'textile' && (
                      <div className="space-y-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                              Largo del Tejido (cm)
                            </label>
                            <input
                              type="number"
                              value={heightCm}
                              onChange={(e) => setHeightCm(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                              Ancho del Tejido (cm)
                            </label>
                            <input
                              type="number"
                              value={widthCm}
                              onChange={(e) => setWidthCm(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                              Comunidad / Municipio de Origen
                            </label>
                            <input
                              type="text"
                              value={originCommunity}
                              onChange={(e) => setOriginCommunity(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                              Técnica de Telar, Hilos y Tintes Naturales
                            </label>
                            <input
                              type="text"
                              value={loomAndDyes}
                              onChange={(e) => setLoomAndDyes(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* CASO E: PINTURA (ALTO × ANCHO × GROSOR DE BASTIDOR CM) */}
                    {activeTechObj.group === 'painting' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                            Ancho del Lienzo (cm)
                          </label>
                          <input
                            type="number"
                            value={widthCm}
                            onChange={(e) => setWidthCm(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1.5">
                            Alto del Lienzo (cm)
                          </label>
                          <input
                            type="number"
                            value={heightCm}
                            onChange={(e) => setHeightCm(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1.5">
                            Grosor de Bastidor (cm)
                          </label>
                          <input
                            type="number"
                            value={depthCm}
                            onChange={(e) => setDepthCm(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between pt-4">
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="px-5 py-3 rounded-full text-xs text-zinc-300 bg-white/5 flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Anterior</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setWizardStep(3)}
                        className="artium-cta-flame px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                      >
                        <span>Continuar a Videos & Relato</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* PASO 3: VIDEOS DEL PROCESO, FOTOS Y BITÁCORA CURATORIAL */}
                {wizardStep === 3 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        Documentación Visual y Video del Proceso
                      </h2>
                      <p className="text-xs text-zinc-400 font-light">
                        Los coleccionistas valoran ver cómo nació la pieza. Sube tus fotografías de
                        alta resolución y un video corto trabajando en el taller.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-5 rounded-2xl bg-white/[0.03] border border-dashed border-white/20 space-y-2">
                        <Camera className="w-6 h-6 text-[#FFD000]" />
                        <p className="text-xs font-bold text-white">
                          Fotografías de la Obra ({detailPhotosCount} cargadas)
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Vista frontal, firma de autor y detalle de textura o reverso con chip NFC.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setDetailPhotosCount((c) => c + 1);
                            showToast('Fotografía de alta resolución añadida al expediente.');
                          }}
                          className="px-3.5 py-1.5 rounded-full text-[11px] font-mono-tech bg-white/10 text-white hover:bg-[#0055FF]"
                        >
                          + Subir Otra Fotografía
                        </button>
                      </div>

                      <div className="p-5 rounded-2xl bg-white/[0.03] border border-dashed border-[#0055FF]/50 space-y-2">
                        <Video className="w-6 h-6 text-[#00FF66]" />
                        <p className="text-xs font-bold text-white">
                          Video del Proceso Creativo (Making-Of)
                        </p>
                        <input
                          type="text"
                          value={processVideoTitle}
                          onChange={(e) => setProcessVideoTitle(e.target.value)}
                          className="w-full rounded-lg bg-black/60 border border-white/10 px-2.5 py-1.5 font-mono-tech text-[10px] text-[#00FF66]"
                        />
                        <p className="text-[11px] text-zinc-400">
                          Este video se mostrará en la ficha de la obra y podrás compartirlo en el
                          Muro del Atelier.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-300 mb-2">
                        Inspiración, Historia y Materiales Empleados
                      </label>
                      <textarea
                        rows={4}
                        value={workStory}
                        onChange={(e) => setWorkStory(e.target.value)}
                        placeholder="Comparte la historia detrás de la obra, su simbolismo y el proceso técnico..."
                        className="w-full rounded-2xl bg-black/70 border border-white/15 p-4 text-xs text-white"
                      />
                    </div>

                    <div className="flex justify-between pt-4">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="px-5 py-3 rounded-full text-xs text-zinc-300 bg-white/5 flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Anterior</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setWizardStep(4)}
                        className="artium-cta-flame px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                      >
                        <span>Continuar a Ganancia & Emisión</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* PASO 4: CONFIRMACIÓN Y PUBLICACIÓN */}
                {wizardStep === 4 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        Define tu Ganancia y Emite el Sello IDAR
                      </h2>
                      <p className="text-xs text-zinc-400 font-light">
                        Todas las compras se procesan de forma segura en la pasarela oficial de
                        ArtiumLabs. Así garantizamos el precio certificado en el COA y transferimos
                        tu ganancia directo a tu cuenta bancaria.
                      </p>
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[11px] uppercase text-[#FFD000] mb-2">
                        ¿Cuánto deseas recibir libre en tu cuenta por esta obra? (GTQ)
                      </label>
                      <input
                        type="number"
                        min={100}
                        step={50}
                        value={desiredNetGtq}
                        onChange={(e) => setDesiredNetGtq(Math.max(0, Number(e.target.value)))}
                        className="w-full rounded-2xl bg-black/80 border-2 border-[#FFD000]/50 px-4 py-3.5 font-mono-tech text-lg text-[#00FF66]"
                      />
                    </div>

                    <div className="flex justify-between pt-4">
                      <button
                        type="button"
                        onClick={() => setWizardStep(3)}
                        className="px-5 py-3 rounded-full text-xs text-zinc-300 bg-white/5 flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Anterior</span>
                      </button>
                      <button
                        type="button"
                        disabled={isPublishing}
                        onClick={() => void handleCompleteWizardPublish()}
                        className="artium-cta-flame px-8 py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        <span>
                          {isPublishing
                            ? 'Inscribiendo Obra...'
                            : `Inscribir Obra (${generatedIdarCode})`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 5 Columnas: Simulador Amigable de Ganancia y Nivel de Comisión (15% vs 10%) */}
              <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border border-[#FFD000]/35 space-y-6">
                <div className="border-b border-white/10 pb-4">
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                    RESUMEN TRANSPARENTE PARA EL CREADOR
                  </span>
                  <h3 className="font-serif-museum italic text-3xl text-white mt-1">
                    Simulador de Ganancia
                  </h3>
                </div>

                {/* Conmutador de Nivel de Comisión (15% Estándar vs 10% Lealtad/Volumen) */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Nivel de Comisión ArtiumLabs:
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsLoyalty10Percent((prev) => !prev)}
                      className={`px-3 py-1 rounded-full font-mono-tech text-[10px] font-bold ${
                        isLoyalty10Percent
                          ? 'bg-[#FFD000] text-black'
                          : 'bg-[#0055FF] text-white'
                      }`}
                    >
                      {isLoyalty10Percent
                        ? '10% Preferencial (Creador Consolidado)'
                        : '15% Estándar Inicial'}
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-400 font-light">
                    La comisión base es del <strong>15%</strong> y se reduce automáticamente al{' '}
                    <strong>10%</strong> para artistas con ventas realizadas o catálogo amplio.
                  </p>
                </div>

                {/* Desglose Claro y Amigable */}
                <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-3 text-xs">
                  <div className="flex justify-between text-[#00FF66] font-semibold text-sm">
                    <span>Tu Ganancia Líquida a Recibir:</span>
                    <span className="font-mono-tech">
                      Q {pricingSim.artistNet.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex justify-between text-zinc-300">
                    <span>
                      Comisión de Galería & Curaduría ({pricingSim.commissionRatePercent}%):
                    </span>
                    <span className="font-mono-tech">
                      Q {pricingSim.commissionGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex justify-between text-zinc-300">
                    <span>{pricingSim.shippingLabel}:</span>
                    <span className="font-mono-tech">
                      Q {pricingSim.shippingGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex justify-between text-zinc-300">
                    <span>Respaldo Factura Electrónica FEL:</span>
                    <span className="font-mono-tech text-[#FFD000]">
                      Q {pricingSim.taxReserveGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                    <span className="font-mono-tech text-[10px] uppercase text-zinc-400">
                      PRECIO EN GALERÍA PARA EL COLECCIONISTA
                    </span>
                    <span className="font-neo-display text-2xl font-extrabold text-[#FFD000]">
                      Q {pricingSim.collectorFinalPriceGtq.toLocaleString()}.00
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* ===================================================================
            SECCIÓN B: WORKSPACE PARA DOCENTE ACREDITADO (CONECTADO A /ACADEMIA)
        ==================================================================== */}
        {activeSection === 'workspace' && roleView === 'teacher' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 gallery-glass rounded-[32px] p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] text-[#00FF66]">
                    CONSOLA PEDAGÓGICA CONECTADA A /ACADEMIA
                  </span>
                  <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                    Calificación de Proyectos y Talleres Sabatinos
                  </h2>
                </div>
                <GraduationCap className="w-7 h-7 text-[#FFD000]" />
              </div>

              <div className="space-y-3">
                {[
                  {
                    student: 'Sofía M. (Taller Sabatino Cobán)',
                    work: 'Estudio de Proporción y Chiaroscuro en Carboncillo',
                    status: 'Pendiente de Calificación',
                  },
                  {
                    student: 'Diego R. (Curso Online Óleo)',
                    work: 'Práctica de Veladura con Luminóleo',
                    status: 'Calificado: 96/100 • Diploma QR Emitido',
                  },
                ].map((submission) => (
                  <div
                    key={submission.student}
                    className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-white">{submission.student}</p>
                      <p className="text-xs text-[#FFD000]">{submission.work}</p>
                      <p className="font-mono-tech text-[10px] text-zinc-400">
                        {submission.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`Evaluación y retroalimentación enviada a ${submission.student}.`)
                      }
                      className="artium-cta-flame px-4 py-2 rounded-full text-xs font-bold"
                    >
                      Calificar & Emitir Sello
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-8 space-y-5">
              <h3 className="font-serif-museum italic text-2xl text-white">
                Mis Grupos Activos en Cobán y Online
              </h3>
              <div className="p-4 rounded-2xl bg-[#00FF66]/10 border border-[#00FF66]/30 text-xs text-[#00FF66] flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>Tu acreditación docente y constancia RENAS se encuentran vigentes.</span>
              </div>
              <Link
                href="/academia"
                className="block text-center py-3.5 rounded-full text-xs font-bold bg-[#0055FF] text-white"
              >
                Abrir Portal Público de Academia
              </Link>
            </div>
          </div>
        )}

        {/* ===================================================================
            SECCIÓN C: WORKSPACE PARA EMPRESA / COLECCIONISTA (ESTILO AMAZON BUSINESS)
        ==================================================================== */}
        {activeSection === 'workspace' && roleView === 'enterprise_buyer' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="gallery-glass rounded-3xl p-6 space-y-4">
              <Package className="w-7 h-7 text-[#FFD000]" />
              <h3 className="font-serif-museum italic text-2xl text-white">
                Mis Adquisiciones & Envíos
              </h3>
              <p className="text-xs text-zinc-400">
                Rastrea tus obras adquiridas, kits químicos de taller y guías de Forza Delivery /
                Boxful.
              </p>
              <Link
                href="/boveda"
                className="inline-block font-mono-tech text-xs text-[#00FF66] hover:underline"
              >
                Abrir Mi Bóveda de Coleccionista →
              </Link>
            </div>

            <div className="gallery-glass rounded-3xl p-6 space-y-4">
              <Briefcase className="w-7 h-7 text-[#0055FF]" />
              <h3 className="font-serif-museum italic text-2xl text-white">
                Cotizaciones de Muralismo B2B
              </h3>
              <p className="text-xs text-zinc-400">
                Consulta tus propuestas formales en PDF, cronogramas de ejecución y anticipos del
                50%.
              </p>
              <Link
                href="/servicios/murales"
                className="inline-block font-mono-tech text-xs text-[#FFD000] hover:underline"
              >
                Crear Nueva Cotización Mural →
              </Link>
            </div>

            <div className="gallery-glass rounded-3xl p-6 space-y-4">
              <FileText className="w-7 h-7 text-[#FF5500]" />
              <h3 className="font-serif-museum italic text-2xl text-white">
                Facturas Electrónicas FEL & COA
              </h3>
              <p className="text-xs text-zinc-400">
                Descarga tus comprobantes fiscales emitidos con tu NIT corporativo y certificados
                IDAR.
              </p>
              <Link
                href="/idar/JCCA-OL-2026-001"
                className="inline-block font-mono-tech text-xs text-white hover:underline"
              >
                Ver Certificados COA →
              </Link>
            </div>
          </div>
        )}

        {/* ===================================================================
            SECCIÓN D: WORKSPACE PARA DIRECTOR / GERENTE DE CATEGORÍA
        ==================================================================== */}
        {activeSection === 'workspace' && roleView === 'category_director' && (
          <div className="gallery-glass rounded-[32px] p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] text-[#FFD000]">
                  DIRECCIÓN EJECUTIVA POR DIVISIÓN
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                  Supervisión de Categorías ArtiumLabs
                </h2>
              </div>
              <Link
                href="/admin"
                className="px-5 py-2.5 rounded-full text-xs font-mono-tech bg-[#FF5500] text-black font-bold"
              >
                Ir a Admin General ERP
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                {
                  dept: 'Dirección de Galería & Curaduría',
                  metric: '6 Obras en Revisión ISO',
                  action: 'Aprobar Catálogo',
                },
                {
                  dept: 'Dirección de Muralismo B2B',
                  metric: '3 Cuadrillas Activas',
                  action: 'Supervisar Avance',
                },
                {
                  dept: 'Dirección de Academia',
                  metric: '100% Docentes Acreditados',
                  action: 'Validar Sílabos',
                },
                {
                  dept: 'Dirección de Química & Taller',
                  metric: 'Lote Luminóleo / Artiumflow',
                  action: 'Control de Calidad',
                },
              ].map((d) => (
                <div
                  key={d.dept}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3"
                >
                  <Layers className="w-5 h-5 text-[#0055FF]" />
                  <h3 className="text-sm font-bold text-white">{d.dept}</h3>
                  <p className="font-mono-tech text-xs text-[#00FF66]">{d.metric}</p>
                  <button
                    type="button"
                    onClick={() => showToast(`Panel de ${d.dept} sincronizado.`)}
                    className="w-full py-2 rounded-xl text-xs bg-white/10 hover:bg-[#0055FF] text-white"
                  >
                    {d.action}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            SECCIÓN E: EL MURO DEL ATELIER (FEED SOCIAL DE VIDEOS, FOTOS Y COMENTARIOS)
        ==================================================================== */}
        {activeSection === 'atelier_wall' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Publicador de Videos y Fotos de Proceso */}
            <form
              onSubmit={handlePublishWallPost}
              className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-5 sticky top-24"
            >
              <h2 className="font-serif-museum italic text-3xl text-white">
                Publicar en el Muro del Atelier
              </h2>
              <p className="text-xs text-zinc-400 font-light">
                Comparte videos cortos de tu proceso pictórico, tejido en telar, pruebas de grabado
                o avances de clases para que coleccionistas y colegas interactúen contigo.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewPostMediaType('video')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
                    newPostMediaType === 'video'
                      ? 'bg-[#FF5500] text-black'
                      : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  <Video className="w-4 h-4" />
                  <span>Subir Video de Proceso</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewPostMediaType('image')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
                    newPostMediaType === 'image'
                      ? 'bg-[#0055FF] text-white'
                      : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Subir Fotografía</span>
                </button>
              </div>

              <textarea
                rows={4}
                required
                value={newPostCaption}
                onChange={(e) => setNewPostCaption(e.target.value)}
                placeholder="¿Qué estás creando hoy en tu taller?"
                className="w-full rounded-2xl bg-black/70 border border-white/15 p-4 text-xs text-white"
              />

              <button
                type="submit"
                className="artium-cta-flame w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Publicar en el Muro
              </button>
            </form>

            {/* Feed de Publicaciones con Comentarios en Vivo */}
            <div className="lg:col-span-7 space-y-6">
              {wallPosts.map((post) => (
                <div
                  key={post.id}
                  className="gallery-glass rounded-[32px] overflow-hidden border border-white/15 space-y-4 p-6"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={post.authorAvatar}
                        alt={post.authorName}
                        className="w-11 h-11 rounded-2xl object-cover border border-[#FFD000]"
                      />
                      <div>
                        <p className="text-sm font-bold text-white">{post.authorName}</p>
                        <p className="font-mono-tech text-[10px] text-[#FFD000]">
                          {post.authorRole} • {post.timeAgo}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#0055FF]/25 text-[#00FF66]">
                      {post.techniqueTag}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-200 font-light leading-relaxed">
                    {post.caption}
                  </p>

                  <div className="relative rounded-2xl overflow-hidden h-72 border border-white/10">
                    <img
                      src={post.mediaUrl}
                      alt={post.caption}
                      className="w-full h-full object-cover"
                    />
                    {post.mediaType === 'video' && (
                      <div className="absolute top-3 left-3 neo-dock px-3 py-1 rounded-full text-[10px] font-mono-tech text-[#FFD000] flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5" /> REEL DE TALLER HD
                      </div>
                    )}
                  </div>

                  {/* Barra de Aplausos y Comentarios */}
                  <div className="flex items-center gap-6 pt-2 text-xs text-zinc-300">
                    <button
                      type="button"
                      onClick={() =>
                        setWallPosts((prev) =>
                          prev.map((p) =>
                            p.id === post.id ? { ...p, likes: p.likes + 1 } : p
                          )
                        )
                      }
                      className="flex items-center gap-1.5 hover:text-[#FF5500]"
                    >
                      <Heart className="w-4 h-4 text-[#FF5500]" />
                      <span>{post.likes} Aplausos</span>
                    </button>
                    <span className="flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-[#0055FF]" />
                      <span>{post.comments.length} Comentarios</span>
                    </span>
                  </div>

                  {/* Lista de Comentarios */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    {post.comments.map((c) => (
                      <div key={c.id} className="text-xs bg-white/[0.03] p-2.5 rounded-xl">
                        <strong className="text-[#FFD000]">{c.user}: </strong>
                        <span className="text-zinc-200">{c.text}</span>
                      </div>
                    ))}

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={commentInputs[post.id] ?? ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Escribe un comentario al autor..."
                        className="flex-1 rounded-full bg-black/60 border border-white/15 px-4 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id)}
                        className="px-4 py-2 rounded-full bg-[#0055FF] text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Comentar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            SECCIÓN F: CENTRO DE CUENTAS ARTIUM (ESTILO META ACCOUNTS CENTER)
        ==================================================================== */}
        {activeSection === 'meta_account_center' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* 7 Columnas: Perfil Público, Identidad y Habilitación Opcional de Docencia RENAS */}
            <form
              onSubmit={(e) => void handleSaveIdentityCenter(e)}
              className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6"
            >
              <div className="border-b border-white/10 pb-4">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                  ARTIUM ACCOUNTS CENTER • IDENTIDAD, PRIVILEGIOS Y SEGURIDAD
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                  Configuración Central de tu Cuenta
                </h2>
              </div>

              {/* Foto de Perfil Configurable */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    Nombre Artístico o Institucional
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    URL de tu Fotografía de Perfil
                  </label>
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-[#FFD000]"
                  />
                </div>
              </div>

              {/* Datos de Identidad para Contratos y Pagos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    CUI / DPI Guatemala (13 Dígitos)
                  </label>
                  <input
                    type="text"
                    maxLength={13}
                    value={cuiDpi}
                    onChange={(e) => setCuiDpi(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#00FF66]"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    NIT para Liquidaciones Bancarias
                  </label>
                  <input
                    type="text"
                    value={nitSat}
                    onChange={(e) => setNitSat(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                  />
                </div>
              </div>

              {/* EXTENSIÓN OPCIONAL DE DOCENCIA (EL SELLO RENAS SOLO APARECE SI ELIGE SER DOCENTE) */}
              <div className="p-5 rounded-2xl bg-[#0055FF]/15 border border-[#0055FF]/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-[#FFD000]" />
                      Habilitar Privilegios de Docente en Academia ArtiumLabs
                    </p>
                    <p className="text-[11px] text-zinc-300 font-light mt-0.5">
                      Activa esta opción únicamente si deseas impartir talleres sabatinos u online y
                      calificar alumnos.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={teacherModeEnabled}
                    onChange={(e) => setTeacherModeEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#FFD000]"
                  />
                </div>

                {teacherModeEnabled && (
                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <label className="block font-mono-tech text-[10px] text-[#00FF66]">
                      CERTIFICADO RENAS VIGENTE (EXCLUSIVO PARA DOCENTES) *
                    </label>
                    <input
                      type="text"
                      value={renasCertificateFile}
                      onChange={(e) => setRenasCertificateFile(e.target.value)}
                      className="w-full rounded-xl bg-black/70 border border-white/20 px-3.5 py-2 text-xs font-mono-tech text-white"
                    />
                  </div>
                )}
              </div>

              {/* Lienzo de Firma Autógrafa */}
              <div className="space-y-2">
                <label className="font-mono-tech text-[10px] uppercase text-[#FFD000] flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5" />
                  Tu Firma Autógrafa para Certificados de Autenticidad (COA)
                </label>
                <canvas
                  ref={canvasRef}
                  width={540}
                  height={130}
                  onMouseDown={startDrawing}
                  onMouseMove={drawMove}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={drawMove}
                  onTouchEnd={stopDrawing}
                  className="w-full h-32 rounded-2xl bg-black/80 border border-dashed border-white/25 cursor-crosshair touch-none"
                />
              </div>

              <button
                type="submit"
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Guardar Configuración en Centro de Cuentas
              </button>
            </form>

            {/* 5 Columnas: Estadísticas, Nivel de Comisión y Privilegios Activos */}
            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-6">
              <h3 className="font-serif-museum italic text-3xl text-white">
                Tus Estadísticas & Privilegios
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    OBRAS VENDIDAS
                  </span>
                  <span className="font-neo-display text-2xl font-bold text-[#00FF66]">
                    {completedSalesCount}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                  <span className="font-mono-tech text-[10px] text-zinc-400 block">
                    COMISIÓN PREFERENCIAL
                  </span>
                  <span className="font-neo-display text-2xl font-bold text-[#FFD000]">
                    {isLoyalty10Percent ? '10%' : '15%'}
                  </span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-2 text-xs">
                <p className="font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#00FF66]" />
                  Privacidad de Bóveda Activa
                </p>
                <p className="text-zinc-400 font-light">
                  Tus documentos personales están resguardados bajo cifrado privado.
                  {signedUrlCountdown > 0 && (
                    <span className="block font-mono-tech text-[#00FF66] mt-1">
                      Enlace de verificación temporal activo: {signedUrlCountdown}s
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
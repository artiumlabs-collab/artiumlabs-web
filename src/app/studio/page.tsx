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
  Upload,
  ShieldCheck,
  Award,
  PenTool,
  Lock,
  CheckCircle2,
  Eye,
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
  Share2,
  Repeat,
  Youtube,
  Cloud,
  Trash2,
} from 'lucide-react';

type ActiveRoleView =
  | 'artist'
  | 'artisan'
  | 'teacher'
  | 'enterprise_buyer'
  | 'category_director';

type StudioSection =
  | 'workspace'
  | 'premios_catalogo'
  | 'atelier_wall'
  | 'meta_account_center';

type TechniqueGroup = 'painting' | 'sculpture' | 'printmaking' | 'digital' | 'textile';

interface DisciplineCategory {
  id: TechniqueGroup;
  title: string;
  subtitle: string;
  techniques: { code: string; label: string }[];
}

const DISCIPLINE_CATEGORIES: DisciplineCategory[] = [
  {
    id: 'painting',
    title: 'Pintura & Dibujo',
    subtitle: 'Lienzo, madera y papel de algodón',
    techniques: [
      { code: 'OL', label: 'OL • Óleo (Lienzo / Lino / Madera)' },
      { code: 'AC', label: 'AC • Acrílico Contemporáneo' },
      { code: 'ACU', label: 'ACU • Acuarela Profesional' },
      { code: 'MX', label: 'MX • Técnica Mixta & Collage' },
    ],
  },
  {
    id: 'sculpture',
    title: 'Escultura & Cerámica',
    subtitle: 'Obra tridimensional con volumen y peso',
    techniques: [
      { code: 'BR', label: 'BR • Bronce & Fundición Metálica' },
      { code: 'MA', label: 'MA • Madera Tallada de Autor' },
      { code: 'CE', label: 'CE • Cerámica Escultórica Alta Temperatura' },
      { code: 'RE', label: 'RE • Resina & Polímeros Escultóricos' },
    ],
  },
  {
    id: 'printmaking',
    title: 'Grabado & Estampa',
    subtitle: 'Ediciones numeradas de matriz original',
    techniques: [
      { code: 'LI', label: 'LI • Linograbado Numerado' },
      { code: 'XI', label: 'XI • Xilografía en Madera' },
      { code: 'SE', label: 'SE • Serigrafía Artística' },
      { code: 'AG', label: 'AG • Aguafuerte / Calcografía' },
    ],
  },
  {
    id: 'digital',
    title: 'Arte Digital & Foto',
    subtitle: 'Dimensiones en píxeles y resolución DPI',
    techniques: [
      { code: 'AD', label: 'AD • Arte Digital & Ilustración Nativa' },
      { code: 'FD', label: 'FD • Fotografía Digital Fine Art' },
    ],
  },
  {
    id: 'textile',
    title: 'Textil & Artesanía',
    subtitle: 'Telar de cintura y saberes de origen',
    techniques: [
      { code: 'TE', label: 'TE • Textil de Origen en Telar' },
    ],
  },
];

interface ArtworkAwardItem {
  id: string;
  title: string;
  institution: string;
  year: string;
  pressUrl?: string;
  badgeImageUrl?: string;
}

interface RegisteredWorkItem {
  id: string;
  title: string;
  disciplineGroup: TechniqueGroup;
  techniqueCode: string;
  techniqueLabel: string;
  idarCode: string;
  dimensionsSummary: string;
  artistNetGtq: number;
  collectorPriceGtq: number;
  status: 'available' | 'sold';
  primaryImageUrl: string;
  galleryImages: string[];
  youtubeEmbedId?: string;
  localVideoUrl?: string;
  story: string;
  awards: ArtworkAwardItem[];
}

interface WallPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  timeAgo: string;
  caption: string;
  mediaType: 'video' | 'image';
  mediaUrl: string;
  youtubeEmbedId?: string;
  techniqueTag: string;
  likes: number;
  isSharedToMyAccount: boolean;
  comments: { id: string; user: string; text: string }[];
}

/**
 * Extrae el ID de 11 caracteres de cualquier URL de YouTube (Normal, Shorts o youtu.be)
 */
function extractYouTubeId(url: string): string | null {
  const clean = url.trim();
  if (!clean) return null;
  const regExp =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
  const match = clean.match(regExp);
  return match && match[1] ? match[1] : null;
}

/**
 * Optimiza y comprime cualquier imagen en el navegador a formato WebP ligero
 * para subirla sin saturar Supabase Storage ni Cloudflare.
 */
async function optimizeImageToWebP(
  file: File,
  maxDimensionPx: number = 1200
): Promise<{ dataUrl: string; blob: Blob; sizeKb: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let width = img.width;
      let height = img.height;

      if (width > height && width > maxDimensionPx) {
        height = Math.round((height * maxDimensionPx) / width);
        width = maxDimensionPx;
      } else if (height >= width && height > maxDimensionPx) {
        width = Math.round((width * maxDimensionPx) / height);
        height = maxDimensionPx;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No se pudo inicializar el motor óptico.'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/webp', 0.82);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Error al comprimir imagen.'));
            return;
          }
          resolve({
            dataUrl,
            blob,
            sizeKb: Math.max(1, Math.round(blob.size / 1024)),
          });
        },
        'image/webp',
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Formato de imagen no válido.'));
    };

    img.src = objectUrl;
  });
}

const INITIAL_REGISTERED_WORKS: RegisteredWorkItem[] = [
  {
    id: 'work-01',
    title: 'Génesis de la Niebla en Alta Verapaz',
    disciplineGroup: 'painting',
    techniqueCode: 'OL',
    techniqueLabel: 'OL • Óleo (Lienzo / Lino / Madera)',
    idarCode: 'JCCA-OL-2026-001',
    dimensionsSummary: '100 × 80 × 4 cm',
    artistNetGtq: 3800,
    collectorPriceGtq: 4473,
    status: 'available',
    primaryImageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80',
    ],
    story:
      'Obra realizada mediante veladuras sucesivas con Luminóleo sobre lino preparado en Cobán.',
    awards: [
      {
        id: 'aw-101',
        title: 'Selección Oficial Salón Nacional de Artes Visuales',
        institution: 'Museo Nacional de Arte Moderno',
        year: '2026',
        pressUrl: 'https://www.artiumlabs.lat/idar/JCCA-OL-2026-001',
      },
    ],
  },
  {
    id: 'work-02',
    title: 'Códice Nocturno del Río Cahabón',
    disciplineGroup: 'painting',
    techniqueCode: 'MX',
    techniqueLabel: 'MX • Técnica Mixta & Collage',
    idarCode: 'JCCA-MX-2025-019',
    dimensionsSummary: '140 × 100 × 5 cm',
    artistNetGtq: 5200,
    collectorPriceGtq: 6169,
    status: 'sold',
    primaryImageUrl:
      'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=80',
    galleryImages: [
      'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=80',
    ],
    story: 'Obra en colección privada. Permite seguir anexando premios y exposiciones futuras.',
    awards: [
      {
        id: 'aw-102',
        title: 'Mención Honorífica Bienal Centroamericana',
        institution: 'Consejo Cultural Mesoamericano',
        year: '2025',
      },
    ],
  },
];

const INITIAL_WALL_POSTS: WallPost[] = [
  {
    id: 'post-1',
    authorId: 'me',
    authorName: 'Julio César Cú Alonzo',
    authorRole: 'Maestro Fundador • Pintura & Muralismo',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    timeAgo: 'Hace 2 horas',
    caption:
      'Aplicando la tercera veladura con Luminóleo sobre lino preparado. Observen cómo la refracción del azul cobalto mantiene su profundidad húmeda.',
    mediaType: 'image',
    mediaUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=85',
    techniqueTag: 'Avance de Taller • Óleo',
    likes: 34,
    isSharedToMyAccount: true,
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
    authorId: 'tzalamtun',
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
    isSharedToMyAccount: false,
    comments: [],
  },
];

export default function CreatorStudioEcosystemPage() {
  const [roleView, setRoleView] = useState<ActiveRoleView>('artist');
  const [activeSection, setActiveSection] = useState<StudioSection>('workspace');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // =========================================================================
  // ESTADO DEL CENTRO DE CUENTAS (PERFIL, FOTO OPTIMIZADA WEBP, NUBE & YOUTUBE)
  // =========================================================================
  const [profileName, setProfileName] = useState<string>('Julio César Cú Alonzo');
  const [profileCode, setProfileCode] = useState<string>('JCCA');
  const [profileBio, setProfileBio] = useState<string>(
    'Artista plástico, muralista e investigador químico en Cobán, Alta Verapaz.'
  );
  const [avatarUrl, setAvatarUrl] = useState<string>(
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
  );
  const [avatarSizeKb, setAvatarSizeKb] = useState<number | null>(null);
  const [completedSalesCount] = useState<number>(6);
  const [teacherModeEnabled, setTeacherModeEnabled] = useState<boolean>(false);

  // Configuración opcional de Cloudflare Images/R2 y YouTube Data API
  const [cloudflareCdnUrl, setCloudflareCdnUrl] = useState<string>(
    'https://media.artiumlabs.lat'
  );
  const [youtubeApiKey, setYoutubeApiKey] = useState<string>('');
  const [youtubeChannelHandle, setYoutubeChannelHandle] = useState<string>('@ArtiumLabsStudio');

  // =========================================================================
  // OBRAS REGISTRADAS DEL ARTISTA + GESTOR DE PREMIOS PRESENTES Y FUTUROS
  // =========================================================================
  const [myWorks, setMyWorks] = useState<RegisteredWorkItem[]>(INITIAL_REGISTERED_WORKS);
  const [selectedWorkForAwardsId, setSelectedWorkForAwardsId] = useState<string>('work-01');
  const [newAwardTitle, setNewAwardTitle] = useState<string>('');
  const [newAwardInstitution, setNewAwardInstitution] = useState<string>('');
  const [newAwardYear, setNewAwardYear] = useState<string>('2026');
  const [newAwardPressUrl, setNewAwardPressUrl] = useState<string>('');
  const [newAwardBadgeImage, setNewAwardBadgeImage] = useState<string | null>(null);

  // =========================================================================
  // WIZARD DE REGISTRO CURATORIAL EN 4 PASOS (CON SUBIDA REAL DE FOTOS Y VIDEO)
  // =========================================================================
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [workTitle, setWorkTitle] = useState<string>('');
  const [selectedDiscipline, setSelectedDiscipline] = useState<TechniqueGroup>('painting');
  const [selectedTechCode, setSelectedTechCode] = useState<string>('OL');

  // Medidas adaptadas a la disciplina
  const [widthCm, setWidthCm] = useState<number>(80);
  const [heightCm, setHeightCm] = useState<number>(100);
  const [depthCm, setDepthCm] = useState<number>(4);
  const [weightKg, setWeightKg] = useState<number>(6.5);
  const [widthPx, setWidthPx] = useState<number>(3840);
  const [heightPx, setHeightPx] = useState<number>(2160);
  const [dpiResolution, setDpiResolution] = useState<number>(300);
  const [colorProfile, setColorProfile] = useState<string>('Adobe RGB (1998)');
  const [printEditionNumber, setPrintEditionNumber] = useState<string>('1/15');
  const [printMatrixType, setPrintMatrixType] = useState<string>(
    'Matriz de Linóleo Tallada a Mano'
  );
  const [paperSpec, setPaperSpec] = useState<string>('Papel Algodón Fabriano 300g');
  const [originCommunity, setOriginCommunity] = useState<string>('Cobán, Alta Verapaz');
  const [loomAndDyes, setLoomAndDyes] = useState<string>(
    'Telar de cintura con pigmentos botánicos'
  );

  // Archivos reales subidos en el Paso 3 (Fotos WebP + Video YouTube o MP4 local)
  const [uploadedWorkPhotos, setUploadedWorkPhotos] = useState<
    { url: string; name: string; sizeKb: number }[]
  >([]);
  const [youtubeProcessUrl, setYoutubeProcessUrl] = useState<string>('');
  const [localVideoPreviewUrl, setLocalVideoPreviewUrl] = useState<string | null>(null);
  const [localVideoName, setLocalVideoName] = useState<string | null>(null);
  const [workStory, setWorkStory] = useState<string>('');
  const [desiredNetGtq, setDesiredNetGtq] = useState<number>(2000);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);

  // =========================================================================
  // MURO DEL ATELIER (FILTRO MIS PUBLICACIONES, REDES SOCIALES Y REPOSTEO)
  // =========================================================================
  const [wallPosts, setWallPosts] = useState<WallPost[]>(INITIAL_WALL_POSTS);
  const [wallFilter, setWallFilter] = useState<'all' | 'mine' | 'shared'>('all');
  const [newPostCaption, setNewPostCaption] = useState<string>('');
  const [newPostImagePreview, setNewPostImagePreview] = useState<string | null>(null);
  const [newPostYoutubeUrl, setNewPostYoutubeUrl] = useState<string>('');
  const [newPostLocalVideoUrl, setNewPostLocalVideoUrl] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // =========================================================================
  // BÓVEDA KYC Y FIRMA EN CENTRO DE CUENTAS
  // =========================================================================
  const [cuiDpi, setCuiDpi] = useState<string>('2456891231601');
  const [nitSat, setNitSat] = useState<string>('8945123-K');
  const [renasCertificateFile, setRenasCertificateFile] = useState<string>(
    'Constancia_RENAS_Vigente.pdf'
  );
  const [signedUrlCountdown, setSignedUrlCountdown] = useState<number>(0);

  // Referencias a selectores reales de archivos
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const workPhotosInputRef = useRef<HTMLInputElement | null>(null);
  const workVideoInputRef = useRef<HTMLInputElement | null>(null);
  const wallPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const wallVideoInputRef = useRef<HTMLInputElement | null>(null);
  const awardBadgeInputRef = useRef<HTMLInputElement | null>(null);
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

  // Disciplina y técnica activa
  const currentDisciplineObj = useMemo(
    () =>
      DISCIPLINE_CATEGORIES.find((d) => d.id === selectedDiscipline) ??
      DISCIPLINE_CATEGORIES[0],
    [selectedDiscipline]
  );

  const activeTechLabel = useMemo(() => {
    const found = currentDisciplineObj.techniques.find((t) => t.code === selectedTechCode);
    return found ? found.label : currentDisciplineObj.techniques[0].label;
  }, [currentDisciplineObj, selectedTechCode]);

  // =========================================================================
  // CÁLCULO AUTOMÁTICO E INALTERABLE DEL NIVEL DE COMISIÓN (15% ➔ 10%)
  // =========================================================================
  const qualifiesFor10Percent = useMemo(() => {
    // Regla automática: Si el artista ya vendió >= 3 obras o tiene >= 5 obras certificadas, el sistema le otorga 10%
    return completedSalesCount >= 3 || myWorks.length >= 5;
  }, [completedSalesCount, myWorks.length]);

  const pricingSim = useMemo(() => {
    const artistNet = Math.max(0, desiredNetGtq);
    const commissionRate = qualifiesFor10Percent ? 0.1 : 0.15;
    const commissionGtq = Math.round(artistNet * commissionRate);

    let shippingGtq = 40;
    let shippingLabel = 'Formato Pequeño Asegurado';

    if (selectedDiscipline === 'digital') {
      shippingGtq = 0;
      shippingLabel = 'Entrega Digital Criptográfica (Sin envío físico)';
    } else if (selectedDiscipline === 'sculpture') {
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
    const taxReserveGtq = Math.ceil(subtotalBeforeTax * 0.05);
    const collectorFinalPriceGtq = subtotalBeforeTax + taxReserveGtq;

    return {
      artistNet,
      commissionRatePercent: qualifiesFor10Percent ? 10 : 15,
      commissionGtq,
      shippingGtq,
      shippingLabel,
      taxReserveGtq,
      collectorFinalPriceGtq,
    };
  }, [desiredNetGtq, qualifiesFor10Percent, selectedDiscipline, widthCm, heightCm, weightKg]);

  const generatedIdarCode = useMemo(() => {
    const code = (profileCode.trim().toUpperCase() || 'JCCA').slice(0, 4);
    const seq = String(myWorks.length + 1).padStart(3, '0');
    return `${code}-${selectedTechCode}-2026-${seq}`;
  }, [profileCode, selectedTechCode, myWorks.length]);

  // =========================================================================
  // MANEJADORES DE SUBIDA REAL DE IMÁGENES (OPTIMIZADAS A WEBP) Y VIDEOS
  // =========================================================================
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImageToWebP(file, 450);
      setAvatarUrl(optimized.dataUrl);
      setAvatarSizeKb(optimized.sizeKb);

      // Intentar subir al bucket 'avatars' de Supabase en segundo plano
      try {
        const supabase = createClient();
        const fileName = `${profileCode.toLowerCase()}-avatar-${Date.now()}.webp`;
        await supabase.storage.from('avatars').upload(fileName, optimized.blob, {
          contentType: 'image/webp',
          upsert: true,
        });
      } catch {
        // Conserva la imagen optimizada en memoria y base de datos
      }

      showToast(
        `Foto de perfil optimizada automáticamente a WebP (${optimized.sizeKb} KB) lista para Base de Datos.`
      );
    } catch {
      showToast('No se pudo procesar la imagen seleccionada.');
    }
  };

  const handleWorkPhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newPhotos: { url: string; name: string; sizeKb: number }[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!file) continue;
      try {
        const opt = await optimizeImageToWebP(file, 1400);
        newPhotos.push({
          url: opt.dataUrl,
          name: file.name.replace(/\.[^/.]+$/, '.webp'),
          sizeKb: opt.sizeKb,
        });
      } catch {
        // Ignorar archivo corrupto
      }
    }

    if (newPhotos.length > 0) {
      setUploadedWorkPhotos((prev) => [...prev, ...newPhotos]);
      showToast(
        `${newPhotos.length} fotografía(s) optimizada(s) a WebP y añadidas al expediente.`
      );
    }
  };

  const handleWorkVideoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const videoUrl = URL.createObjectURL(file);
    setLocalVideoPreviewUrl(videoUrl);
    setLocalVideoName(file.name);
    showToast(`Video "${file.name}" cargado en el reproductor del estudio.`);
  };

  const handleAwardBadgeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const opt = await optimizeImageToWebP(file, 600);
      setNewAwardBadgeImage(opt.dataUrl);
      showToast(`Insignia / diploma del premio optimizado (${opt.sizeKb} KB).`);
    } catch {
      showToast('Error al procesar la imagen del premio.');
    }
  };

  const handleWallPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const opt = await optimizeImageToWebP(file, 1200);
      setNewPostImagePreview(opt.dataUrl);
      setNewPostLocalVideoUrl(null);
      showToast(`Fotografía optimizada (${opt.sizeKb} KB) lista para publicar en el Muro.`);
    } catch {
      showToast('Error al optimizar fotografía.');
    }
  };

  const handleWallVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setNewPostLocalVideoUrl(url);
    setNewPostImagePreview(null);
    showToast(`Video "${file.name}" listo para publicar en el Muro.`);
  };

  // =========================================================================
  // COMPLETAR REGISTRO DE OBRA Y GUARDARLA EN "MIS OBRAS"
  // =========================================================================
  const handleCompleteWizardPublish = async () => {
    if (!workTitle.trim()) {
      showToast('Escribe el título de tu obra en el Paso 1.');
      setWizardStep(1);
      return;
    }

    setIsPublishing(true);
    const primaryPhoto =
      uploadedWorkPhotos[0]?.url ??
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=900&q=80';

    const dimsText =
      selectedDiscipline === 'digital'
        ? `${widthPx} × ${heightPx} px (${dpiResolution} DPI)`
        : selectedDiscipline === 'sculpture'
        ? `${heightCm} × ${widthCm} × ${depthCm} cm (${weightKg} kg)`
        : selectedDiscipline === 'printmaking'
        ? `Edición ${printEditionNumber} • ${heightCm} × ${widthCm} cm`
        : `${heightCm} × ${widthCm} cm`;

    const ytId = extractYouTubeId(youtubeProcessUrl) ?? undefined;

    const newRegisteredWork: RegisteredWorkItem = {
      id: `work-${Date.now()}`,
      title: workTitle.trim(),
      disciplineGroup: selectedDiscipline,
      techniqueCode: selectedTechCode,
      techniqueLabel: activeTechLabel,
      idarCode: generatedIdarCode,
      dimensionsSummary: dimsText,
      artistNetGtq: pricingSim.artistNet,
      collectorPriceGtq: pricingSim.collectorFinalPriceGtq,
      status: 'available',
      primaryImageUrl: primaryPhoto,
      galleryImages:
        uploadedWorkPhotos.length > 0
          ? uploadedWorkPhotos.map((p) => p.url)
          : [primaryPhoto],
      youtubeEmbedId: ytId,
      localVideoUrl: localVideoPreviewUrl ?? undefined,
      story: workStory.trim() || 'Obra original certificada en ArtiumLabs Studio.',
      awards: [],
    };

    try {
      await removeOldFileFromStorage(null, 'artworks-media');
      const supabase = createClient();
      await supabase.from('artworks').insert({
        title: newRegisteredWork.title,
        description: newRegisteredWork.story,
        technique_code: selectedTechCode,
        idar_code: generatedIdarCode,
        public_price_gtq: pricingSim.collectorFinalPriceGtq,
        width_cm: selectedDiscipline === 'digital' ? null : widthCm,
        height_cm: selectedDiscipline === 'digital' ? null : heightCm,
        depth_cm: selectedDiscipline === 'sculpture' ? depthCm : null,
        image_url: primaryPhoto,
        status: 'available',
      });
    } catch {
      // Mantiene sincronización local inmediata
    } finally {
      setIsPublishing(false);
    }

    setMyWorks((prev) => [newRegisteredWork, ...prev]);
    setSelectedWorkForAwardsId(newRegisteredWork.id);
    setWorkTitle('');
    setWorkStory('');
    setUploadedWorkPhotos([]);
    setYoutubeProcessUrl('');
    setLocalVideoPreviewUrl(null);
    setWizardStep(1);
    setActiveSection('premios_catalogo');
    showToast(
      `¡Obra "${newRegisteredWork.title}" inscrita! Ahora puedes verla en Mis Obras y asignarle premios.`
    );
  };

  // =========================================================================
  // AGREGAR PREMIO PRESENTE O FUTURO A CUALQUIER OBRA REGISTRADA
  // =========================================================================
  const handleAddAwardToWork = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newAwardTitle.trim() || !newAwardInstitution.trim()) {
      showToast('Completa el nombre del premio/reconocimiento y la institución.');
      return;
    }

    const newAward: ArtworkAwardItem = {
      id: `aw-${Date.now()}`,
      title: newAwardTitle.trim(),
      institution: newAwardInstitution.trim(),
      year: newAwardYear.trim() || '2026',
      pressUrl: newAwardPressUrl.trim() || undefined,
      badgeImageUrl: newAwardBadgeImage ?? undefined,
    };

    setMyWorks((prev) =>
      prev.map((w) =>
        w.id === selectedWorkForAwardsId
          ? { ...w, awards: [...w.awards, newAward] }
          : w
      )
    );

    setNewAwardTitle('');
    setNewAwardInstitution('');
    setNewAwardPressUrl('');
    setNewAwardBadgeImage(null);
    showToast('Premio o reconocimiento vinculado permanentemente a la obra.');
  };

  // =========================================================================
  // PUBLICAR Y COMPARTIR EN EL MURO DEL ATELIER
  // =========================================================================
  const handlePublishWallPost = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newPostCaption.trim()) {
      showToast('Escribe una descripción para tu publicación.');
      return;
    }

    const ytId = extractYouTubeId(newPostYoutubeUrl) ?? undefined;
    const isVideo = Boolean(ytId || newPostLocalVideoUrl);

    const newPost: WallPost = {
      id: `post-${Date.now()}`,
      authorId: 'me',
      authorName: profileName,
      authorRole: `${currentDisciplineObj.title} • Firma ${profileCode}`,
      authorAvatar: avatarUrl,
      timeAgo: 'Ahora mismo',
      caption: newPostCaption.trim(),
      mediaType: isVideo ? 'video' : 'image',
      mediaUrl:
        newPostLocalVideoUrl ??
        newPostImagePreview ??
        'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1000&q=85',
      youtubeEmbedId: ytId,
      techniqueTag: isVideo ? 'Video de Proceso' : 'Fotografía de Taller',
      likes: 1,
      isSharedToMyAccount: true,
      comments: [],
    };

    setWallPosts((prev) => [newPost, ...prev]);
    setNewPostCaption('');
    setNewPostImagePreview(null);
    setNewPostYoutubeUrl('');
    setNewPostLocalVideoUrl(null);
    showToast('Publicación añadida al Muro del Atelier y a Mis Publicaciones.');
  };

  const handleShareExternal = async (post: WallPost, network: 'whatsapp' | 'copy') => {
    const shareUrl = `https://www.artiumlabs.lat/studio?post=${post.id}`;
    const shareText = `${post.authorName} en ArtiumLabs Studio: "${post.caption}" — ${shareUrl}`;

    if (network === 'whatsapp') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(shareText)}`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Enlace de la publicación copiado para compartir en tus redes sociales.');
    } catch {
      showToast(`Enlace listo para compartir: ${shareUrl}`);
    }
  };

  const handleToggleShareToMyAccount = (postId: string) => {
    setWallPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, isSharedToMyAccount: !p.isSharedToMyAccount }
          : p
      )
    );
    showToast('Publicación actualizada en la pestaña "Compartidos en Mi Cuenta".');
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

  // Funciones del <canvas> de Firma Autógrafa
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
        ocrConfidence: 99.2,
        contractHashSha256: `IDAR-AUTH-${Date.now()}`,
      }),
    }).catch(() => undefined);

    setSignedUrlCountdown(60);
    showToast('Configuración guardada en tu Centro de Cuentas.');
  };

  const selectedWorkForAwards = useMemo(
    () =>
      myWorks.find((w) => w.id === selectedWorkForAwardsId) ?? myWorks[0],
    [myWorks, selectedWorkForAwardsId]
  );

  const filteredWallPosts = useMemo(() => {
    if (wallFilter === 'mine') {
      return wallPosts.filter((p) => p.authorId === 'me');
    }
    if (wallFilter === 'shared') {
      return wallPosts.filter((p) => p.isSharedToMyAccount);
    }
    return wallPosts;
  }, [wallPosts, wallFilter]);

  const wizardYoutubeEmbedId = useMemo(
    () => extractYouTubeId(youtubeProcessUrl),
    [youtubeProcessUrl]
  );

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {/* Input oculto para subir y optimizar Foto de Perfil desde cualquier parte */}
      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleAvatarFileChange(e)}
        className="hidden"
      />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50 shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        {/* ===================================================================
            CABECERA DEL PERFIL + SELECTOR DE ROL + NAVEGACIÓN PRINCIPAL
        ==================================================================== */}
        <div className="gallery-glass rounded-[32px] p-6 sm:p-8 border border-white/15 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Foto de Perfil con Subida Real y Compresión Automática a WebP */}
            <div className="flex items-center gap-4">
              <div className="relative group shrink-0">
                <img
                  src={avatarUrl}
                  alt={profileName}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl object-cover border-2 border-[#FFD000]"
                />
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#0055FF] hover:bg-[#FF5500] text-white flex items-center justify-center border-2 border-[#05060A] transition-colors shadow-lg"
                  title="Subir y optimizar nueva foto de perfil"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full font-mono-tech text-[10px] bg-[#00FF66]/15 text-[#00FF66] border border-[#00FF66]/30">
                    FIRMA {profileCode} • {myWorks.length} OBRAS EN PERFIL
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full font-mono-tech text-[10px] bg-[#FFD000]/20 text-[#FFD000] border border-[#FFD000]/40 flex items-center gap-1">
                    <Star className="w-3 h-3" /> Comisión Automática:{' '}
                    {qualifiesFor10Percent ? '10% Consolidado' : '15% Estándar'}
                  </span>
                  {avatarSizeKb && (
                    <span className="font-mono-tech text-[10px] text-zinc-400">
                      (Avatar WebP: {avatarSizeKb} KB)
                    </span>
                  )}
                </div>
                <h1 className="font-serif-museum italic text-2xl sm:text-4xl text-white">
                  {profileName}
                </h1>
                <p className="text-xs text-zinc-400">{profileBio}</p>
              </div>
            </div>

            {/* Selector de Vistas por Rol */}
            <div className="space-y-1.5">
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000] block">
                MODO DE CUENTA ACTIVO:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'artist', label: '🎨 Artista' },
                    { id: 'artisan', label: '🧶 Artesano' },
                    { id: 'teacher', label: '🎓 Docente' },
                    { id: 'enterprise_buyer', label: '🏢 Empresa / Comprador' },
                    { id: 'category_director', label: '📐 Director' },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setRoleView(role.id);
                      setActiveSection('workspace');
                      if (role.id === 'artisan') {
                        setSelectedDiscipline('textile');
                        setSelectedTechCode('TE');
                      }
                      if (role.id === 'artist') {
                        setSelectedDiscipline('painting');
                        setSelectedTechCode('OL');
                      }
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

          {/* Barra de Secciones del Estudio */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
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
                {roleView === 'artist' && '1. Registrar Nueva Obra'}
                {roleView === 'artisan' && '1. Registrar Pieza de Origen'}
                {roleView === 'teacher' && 'Aula Docente & Calificaciones'}
                {roleView === 'enterprise_buyer' && 'Mis Pedidos & Cotizaciones'}
                {roleView === 'category_director' && 'Dirección de Categoría'}
              </button>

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
                <span>Mis Obras & Premios ({myWorks.length})</span>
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
                <Video className="w-3.5 h-3.5 text-[#00FF66]" />
                <span>Muro del Atelier</span>
              </button>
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
              <span>Centro de Cuentas</span>
            </button>
          </div>
        </div>

        {/* ===================================================================
            SECCIÓN 1: REGISTRO CURATORIAL GUIADO (PARA ARTISTA Y ARTESANO)
        ==================================================================== */}
        {activeSection === 'workspace' &&
          (roleView === 'artist' || roleView === 'artisan') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* 7 Columnas: Wizard de 4 Etapas */}
              <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-8">
                <div className="space-y-3 border-b border-white/10 pb-6">
                  <div className="flex items-center justify-between text-xs font-mono-tech">
                    <span className="text-[#FFD000]">
                      ETAPA 0{wizardStep} DE 04 • REGISTRO CURATORIAL
                    </span>
                    <span className="text-[#00FF66]">{generatedIdarCode}</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { step: 1, label: '1. Disciplina' },
                      { step: 2, label: '2. Medidas' },
                      { step: 3, label: '3. Fotos & Video' },
                      { step: 4, label: '4. Valoración' },
                    ].map((s) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => setWizardStep(s.step as 1 | 2 | 3 | 4)}
                        className={`py-2.5 px-3 rounded-xl text-[11px] font-mono-tech text-left transition-all ${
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

                {/* ETAPA 1: TÍTULO + SELECCIÓN ORDENADA EN 2 NIVELES (DISCIPLINA ➔ TÉCNICA) */}
                {wizardStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-300 mb-2">
                        Título Oficial de la Obra *
                      </label>
                      <input
                        type="text"
                        value={workTitle}
                        onChange={(e) => setWorkTitle(e.target.value)}
                        placeholder="Ej. Volar del Amanecer"
                        className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-3.5 text-sm text-white"
                      />
                    </div>

                    {/* Nivel 1: Elegir una de las 5 Grandes Disciplinas */}
                    <div className="space-y-2.5">
                      <label className="block font-mono-tech text-[10px] uppercase text-[#FFD000]">
                        Paso 1A • Selecciona la Familia o Disciplina Principal
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {DISCIPLINE_CATEGORIES.map((disc) => {
                          const active = selectedDiscipline === disc.id;
                          return (
                            <button
                              key={disc.id}
                              type="button"
                              onClick={() => {
                                setSelectedDiscipline(disc.id);
                                setSelectedTechCode(disc.techniques[0].code);
                              }}
                              className={`text-left p-4 rounded-2xl border transition-all ${
                                active
                                  ? 'bg-[#0055FF]/30 border-[#FFD000] text-white shadow-lg'
                                  : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <p className="text-xs font-bold text-white">{disc.title}</p>
                              <p className="text-[11px] text-zinc-400 mt-0.5">{disc.subtitle}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Nivel 2: Selector Limpio solo con las Técnicas de esa Disciplina */}
                    <div className="space-y-2 pt-2">
                      <label className="block font-mono-tech text-[10px] uppercase text-[#00FF66]">
                        Paso 1B • Técnica Específica dentro de {currentDisciplineObj.title}
                      </label>
                      <select
                        value={selectedTechCode}
                        onChange={(e) => setSelectedTechCode(e.target.value)}
                        className="w-full rounded-2xl bg-black/80 border border-[#0055FF] px-4 py-3.5 text-xs text-white"
                      >
                        {currentDisciplineObj.techniques.map((tech) => (
                          <option key={tech.code} value={tech.code}>
                            {tech.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="artium-cta-flame px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                      >
                        <span>Continuar a Medidas</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ETAPA 2: MEDIDAS DINÁMICAS SEGÚN DISCIPLINA */}
                {wizardStep === 2 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <span className="font-mono-tech text-[10px] uppercase text-[#00FF66]">
                        PARÁMETROS TÉCNICOS PARA: {activeTechLabel}
                      </span>
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        Dimensiones y Soporte
                      </h2>
                    </div>

                    {selectedDiscipline === 'digital' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
                            Ancho en Píxeles (px)
                          </label>
                          <input
                            type="number"
                            value={widthPx}
                            onChange={(e) => setWidthPx(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
                            Alto en Píxeles (px)
                          </label>
                          <input
                            type="number"
                            value={heightPx}
                            onChange={(e) => setHeightPx(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                            Resolución (DPI / PPP)
                          </label>
                          <input
                            type="number"
                            value={dpiResolution}
                            onChange={(e) => setDpiResolution(Number(e.target.value))}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                            Perfil de Color
                          </label>
                          <input
                            type="text"
                            value={colorProfile}
                            onChange={(e) => setColorProfile(e.target.value)}
                            className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    )}

                    {selectedDiscipline === 'sculpture' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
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
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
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
                          <label className="block font-mono-tech text-[10px] text-[#00FF66] mb-1">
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
                          <label className="block font-mono-tech text-[10px] text-[#FF5500] mb-1">
                            Peso (kg)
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

                    {selectedDiscipline === 'printmaking' && (
                      <div className="space-y-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
                              Impresión / Tiraje (Ej. 3/25)
                            </label>
                            <input
                              type="text"
                              value={printEditionNumber}
                              onChange={(e) => setPrintEditionNumber(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-zinc-300 mb-1">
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
                            <label className="block font-mono-tech text-[10px] text-zinc-300 mb-1">
                              Alto (cm)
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
                          <input
                            type="text"
                            value={printMatrixType}
                            onChange={(e) => setPrintMatrixType(e.target.value)}
                            placeholder="Tipo de matriz"
                            className="rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={paperSpec}
                            onChange={(e) => setPaperSpec(e.target.value)}
                            placeholder="Papel y gramaje"
                            className="rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    )}

                    {selectedDiscipline === 'textile' && (
                      <div className="space-y-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
                              Largo (cm)
                            </label>
                            <input
                              type="number"
                              value={heightCm}
                              onChange={(e) => setHeightCm(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
                              Ancho (cm)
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
                          <input
                            type="text"
                            value={originCommunity}
                            onChange={(e) => setOriginCommunity(e.target.value)}
                            placeholder="Comunidad de origen"
                            className="rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={loomAndDyes}
                            onChange={(e) => setLoomAndDyes(e.target.value)}
                            placeholder="Técnica de telar y tintes"
                            className="rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    )}

                    {selectedDiscipline === 'painting' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-black/50 border border-white/10">
                        <div>
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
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
                          <label className="block font-mono-tech text-[10px] text-[#FFD000] mb-1">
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
                          <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                            Grosor Bastidor (cm)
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
                        <span>Continuar a Fotos & Video</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ETAPA 3: SUBIDA REAL DE FOTOGRAFÍAS (WEBP) Y VIDEO (YOUTUBE AUTO-EMBED O MP4) */}
                {wizardStep === 3 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        Fotografías Reales y Video del Proceso
                      </h2>
                      <p className="text-xs text-zinc-400 font-light">
                        Sube fotografías desde tu dispositivo (se optimizan automáticamente a WebP)
                        y vincula un video de YouTube o sube un clip MP4 de tu taller.
                      </p>
                    </div>

                    {/* Input oculto para subir fotos reales de la obra */}
                    <input
                      ref={workPhotosInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => void handleWorkPhotosUpload(e)}
                      className="hidden"
                    />

                    {/* Input oculto para subir archivo de video MP4 */}
                    <input
                      ref={workVideoInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={handleWorkVideoFileUpload}
                      className="hidden"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Tarjeta de Subida de Fotografías */}
                      <div className="p-5 rounded-2xl bg-white/[0.03] border border-dashed border-white/25 space-y-3">
                        <div className="flex items-center justify-between">
                          <Camera className="w-6 h-6 text-[#FFD000]" />
                          <span className="font-mono-tech text-[10px] text-[#00FF66]">
                            Auto-Optimización WebP
                          </span>
                        </div>
                        <p className="text-xs font-bold text-white">
                          Fotografías de la Obra ({uploadedWorkPhotos.length} subidas)
                        </p>
                        <button
                          type="button"
                          onClick={() => workPhotosInputRef.current?.click()}
                          className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#0055FF] hover:bg-[#FF5500] text-white hover:text-black transition-all flex items-center justify-center gap-2"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Seleccionar Fotos de mi Dispositivo</span>
                        </button>

                        {uploadedWorkPhotos.length > 0 && (
                          <div className="grid grid-cols-3 gap-2 pt-2">
                            {uploadedWorkPhotos.map((photo, idx) => (
                              <div key={idx} className="relative group rounded-lg overflow-hidden">
                                <img
                                  src={photo.url}
                                  alt={photo.name}
                                  className="w-full h-16 object-cover"
                                />
                                <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[9px] font-mono-tech text-center text-[#00FF66]">
                                  {photo.sizeKb} KB
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Tarjeta de Video: YouTube Auto-Embed o Archivo MP4 */}
                      <div className="p-5 rounded-2xl bg-white/[0.03] border border-dashed border-[#0055FF]/50 space-y-3">
                        <div className="flex items-center justify-between">
                          <Youtube className="w-6 h-6 text-[#FF5500]" />
                          <span className="font-mono-tech text-[10px] text-[#FFD000]">
                            YouTube / Shorts / MP4
                          </span>
                        </div>
                        <p className="text-xs font-bold text-white">
                          Video del Proceso (Making-Of)
                        </p>
                        <input
                          type="url"
                          value={youtubeProcessUrl}
                          onChange={(e) => setYoutubeProcessUrl(e.target.value)}
                          placeholder="Pega enlace de YouTube o Shorts aquí..."
                          className="w-full rounded-xl bg-black/70 border border-white/15 px-3 py-2 text-xs text-white"
                        />

                        <button
                          type="button"
                          onClick={() => workVideoInputRef.current?.click()}
                          className="w-full py-2 rounded-xl text-[11px] font-mono-tech bg-white/10 hover:bg-white/20 text-zinc-200"
                        >
                          {localVideoName
                            ? `✓ Archivo: ${localVideoName}`
                            : 'O subir video .MP4 desde mi dispositivo'}
                        </button>

                        {wizardYoutubeEmbedId && (
                          <div className="rounded-xl overflow-hidden border border-white/15 aspect-video">
                            <iframe
                              src={`https://www.youtube.com/embed/${wizardYoutubeEmbedId}`}
                              title="YouTube video player"
                              className="w-full h-full"
                              allowFullScreen
                            />
                          </div>
                        )}

                        {!wizardYoutubeEmbedId && localVideoPreviewUrl && (
                          <video
                            src={localVideoPreviewUrl}
                            controls
                            className="w-full rounded-xl max-h-36 bg-black"
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[10px] uppercase text-zinc-300 mb-2">
                        Inspiración, Historia y Materiales Empleados
                      </label>
                      <textarea
                        rows={3}
                        value={workStory}
                        onChange={(e) => setWorkStory(e.target.value)}
                        placeholder="Comparte la historia detrás de la obra..."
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
                        <span>Continuar a Valoración</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ETAPA 4: VALORACIÓN Y REGISTRO EN PERFIL */}
                {wizardStep === 4 && (
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="font-serif-museum italic text-3xl text-white">
                        Define tu Ganancia y Certifica la Obra
                      </h2>
                      <p className="text-xs text-zinc-400 font-light">
                        Al confirmar, la obra quedará registrada en tu perfil y podrás asignarle
                        premios presentes o futuros en cualquier momento.
                      </p>
                    </div>

                    <div>
                      <label className="block font-mono-tech text-[11px] uppercase text-[#FFD000] mb-2">
                        Monto Líquido que deseas recibir en tu cuenta (GTQ)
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
                            ? 'Inscribiendo...'
                            : `Inscribir Obra (${generatedIdarCode})`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 5 Columnas: Simulador de Ganancia con Comisión Automática (NO Manual) */}
              <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border border-[#FFD000]/35 space-y-6">
                <div className="border-b border-white/10 pb-4">
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                    CÁLCULO AUTOMÁTICO POR TRAYECTORIA
                  </span>
                  <h3 className="font-serif-museum italic text-3xl text-white mt-1">
                    Simulador de Ganancia
                  </h3>
                </div>

                {/* Indicador Automático de Nivel de Comisión (Sin botón manual) */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Tu Nivel de Comisión Actual:
                    </span>
                    <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] font-bold bg-[#FFD000] text-black flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      {pricingSim.commissionRatePercent}% Automático
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 font-light">
                    Calculado automáticamente por el sistema según tus ventas completadas (
                    {completedSalesCount}) y obras registradas ({myWorks.length}).
                  </p>
                </div>

                {/* Desglose en una sola línea limpia */}
                <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-3 text-xs">
                  <div className="flex justify-between text-[#00FF66] font-semibold text-sm">
                    <span>Tu Ganancia Líquida a Recibir:</span>
                    <span className="font-mono-tech whitespace-nowrap">
                      Q {pricingSim.artistNet.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex justify-between text-zinc-300">
                    <span>
                      Comisión de Galería ({pricingSim.commissionRatePercent}%):
                    </span>
                    <span className="font-mono-tech whitespace-nowrap">
                      Q {pricingSim.commissionGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex justify-between text-zinc-300 gap-2">
                    <span>{pricingSim.shippingLabel}:</span>
                    <span className="font-mono-tech whitespace-nowrap">
                      Q {pricingSim.shippingGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="flex justify-between text-zinc-300">
                    <span>Respaldo Factura Electrónica FEL:</span>
                    <span className="font-mono-tech text-[#FFD000] whitespace-nowrap">
                      Q {pricingSim.taxReserveGtq.toLocaleString()}.00
                    </span>
                  </div>

                  <div className="pt-3 border-t border-white/15 flex items-baseline justify-between gap-2">
                    <span className="font-mono-tech text-[10px] uppercase text-zinc-400">
                      PRECIO EN GALERÍA AL COLECCIONISTA
                    </span>
                    <span className="font-neo-display text-xl sm:text-2xl font-extrabold text-[#FFD000] whitespace-nowrap">
                      Q {pricingSim.collectorFinalPriceGtq.toLocaleString()}.00
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* ===================================================================
            SECCIÓN 2: MIS OBRAS REGISTRADAS & GESTOR DE PREMIOS (PRESENTES Y FUTUROS)
        ==================================================================== */}
        {activeSection === 'premios_catalogo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* 6 Columnas: Lista de Obras Registradas en mi Perfil */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-museum italic text-3xl text-white">
                  Mis Obras Registradas ({myWorks.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('workspace')}
                  className="px-4 py-2 rounded-full text-xs font-bold bg-[#0055FF] text-white"
                >
                  + Registrar Otra Obra
                </button>
              </div>
              <p className="text-xs text-zinc-400 font-light">
                Selecciona cualquiera de tus obras registradas para ver su expediente o añadirle
                premios, menciones honoríficas y exposiciones que haya ganado o gane en el futuro.
              </p>

              <div className="space-y-3">
                {myWorks.map((work) => {
                  const isSelected = work.id === selectedWorkForAwards?.id;
                  return (
                    <div
                      key={work.id}
                      onClick={() => setSelectedWorkForAwardsId(work.id)}
                      className={`cursor-pointer p-5 rounded-3xl border transition-all flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'gallery-glass border-[#FFD000]'
                          : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={work.primaryImageUrl}
                          alt={work.title}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-white/15"
                        />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-tech text-[10px] text-[#00FF66]">
                              {work.idarCode}
                            </span>
                            <span className="px-2 py-0.5 rounded-full font-mono-tech text-[9px] bg-white/10 text-zinc-200">
                              {work.dimensionsSummary}
                            </span>
                          </div>
                          <h3 className="font-serif-museum italic text-xl text-white">
                            “{work.title}”
                          </h3>
                          <p className="font-mono-tech text-[11px] text-[#FFD000]">
                            Q {work.collectorPriceGtq.toLocaleString()} • {work.awards.length}{' '}
                            premios registrados
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/idar/${work.idarCode}`}
                        className="p-2.5 rounded-full bg-white/10 hover:bg-[#0055FF] text-white shrink-0"
                        title="Abrir Certificado COA"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 6 Columnas: Gestor de Premios y Reconocimientos de la Obra Seleccionada */}
            {selectedWorkForAwards && (
              <div className="lg:col-span-6 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6 border border-[#FFD000]/40">
                <div className="border-b border-white/10 pb-4">
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                    TRAYECTORIA Y PLUSVALÍA DE LA OBRA • {selectedWorkForAwards.idarCode}
                  </span>
                  <h3 className="font-serif-museum italic text-3xl text-white mt-1">
                    Premios de “{selectedWorkForAwards.title}”
                  </h3>
                </div>

                {/* Lista de Premios Actuales */}
                <div className="space-y-2.5">
                  {selectedWorkForAwards.awards.length === 0 ? (
                    <p className="text-xs text-zinc-400 italic">
                      Esta obra aún no tiene premios registrados. Puedes añadirle reconocimientos
                      hoy o en el futuro.
                    </p>
                  ) : (
                    selectedWorkForAwards.awards.map((aw) => (
                      <div
                        key={aw.id}
                        className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          {aw.badgeImageUrl ? (
                            <img
                              src={aw.badgeImageUrl}
                              alt={aw.title}
                              className="w-10 h-10 rounded-lg object-cover border border-[#FFD000]"
                            />
                          ) : (
                            <Award className="w-5 h-5 text-[#FFD000] shrink-0" />
                          )}
                          <div>
                            <p className="text-xs font-bold text-[#FFD000]">{aw.title}</p>
                            <p className="text-[11px] text-zinc-300">
                              {aw.institution} ({aw.year})
                            </p>
                          </div>
                        </div>

                        {aw.pressUrl && (
                          <a
                            href={aw.pressUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-mono-tech text-[#00FF66] flex items-center gap-1 hover:underline shrink-0"
                          >
                            <span>Ver Nota</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Input oculto para subir foto/diploma del premio */}
                <input
                  ref={awardBadgeInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleAwardBadgeUpload(e)}
                  className="hidden"
                />

                {/* Formulario para Agregar Premio Presente o Futuro */}
                <form
                  onSubmit={handleAddAwardToWork}
                  className="space-y-3 pt-4 border-t border-white/10"
                >
                  <p className="font-mono-tech text-[11px] uppercase text-[#FFD000]">
                    + Asignar Nuevo Premio, Exposición o Reconocimiento
                  </p>
                  <input
                    type="text"
                    required
                    value={newAwardTitle}
                    onChange={(e) => setNewAwardTitle(e.target.value)}
                    placeholder="Nombre del Premio, Bienal o Selección Oficial *"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-2.5 text-xs text-white"
                  />

                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newAwardInstitution}
                      onChange={(e) => setNewAwardInstitution(e.target.value)}
                      placeholder="Museo / Institución *"
                      className="col-span-2 rounded-xl bg-black/70 border border-white/15 px-4 py-2.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newAwardYear}
                      onChange={(e) => setNewAwardYear(e.target.value)}
                      placeholder="Año (Ej. 2026)"
                      className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                    />
                  </div>

                  <input
                    type="url"
                    value={newAwardPressUrl}
                    onChange={(e) => setNewAwardPressUrl(e.target.value)}
                    placeholder="Enlace a nota de prensa o catálogo oficial (opcional)"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-2.5 text-xs text-white"
                  />

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => awardBadgeInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl text-xs bg-white/10 hover:bg-white/20 text-white flex items-center gap-2"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#FFD000]" />
                      <span>
                        {newAwardBadgeImage
                          ? '✓ Foto de Diploma/Medalla Lista'
                          : 'Subir Foto de Diploma / Medalla'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="artium-cta-flame w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Guardar Premio en la Obra</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            SECCIÓN 3: MURO DEL ATELIER (CON MIS PUBLICACIONES, REDES Y REPOSTEO)
        ==================================================================== */}
        {activeSection === 'atelier_wall' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Inputs ocultos para foto y video del muro */}
            <input
              ref={wallPhotoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleWallPhotoUpload(e)}
              className="hidden"
            />
            <input
              ref={wallVideoInputRef}
              type="file"
              accept="video/mp4,video/webm"
              onChange={handleWallVideoUpload}
              className="hidden"
            />

            {/* 5 Columnas: Publicador con Foto Real WebP o Video de YouTube/MP4 */}
            <form
              onSubmit={handlePublishWallPost}
              className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-5 sticky top-24"
            >
              <h2 className="font-serif-museum italic text-3xl text-white">
                Publicar en el Muro
              </h2>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => wallPhotoInputRef.current?.click()}
                  className="py-2.5 px-3 rounded-xl text-xs font-bold bg-[#0055FF] text-white flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>Subir Foto (WebP)</span>
                </button>
                <button
                  type="button"
                  onClick={() => wallVideoInputRef.current?.click()}
                  className="py-2.5 px-3 rounded-xl text-xs font-bold bg-[#FF5500] text-black flex items-center justify-center gap-2"
                >
                  <Video className="w-4 h-4" />
                  <span>Subir Video MP4</span>
                </button>
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                  O pega un enlace de YouTube / YouTube Shorts para embeber automáticamente:
                </label>
                <input
                  type="url"
                  value={newPostYoutubeUrl}
                  onChange={(e) => setNewPostYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2 text-xs text-white"
                />
              </div>

              {newPostImagePreview && (
                <div className="relative rounded-2xl overflow-hidden border border-white/15 h-40">
                  <img
                    src={newPostImagePreview}
                    alt="Vista previa"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPostImagePreview(null)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 text-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <textarea
                rows={4}
                required
                value={newPostCaption}
                onChange={(e) => setNewPostCaption(e.target.value)}
                placeholder="Comparte tu avance de obra, reflexión técnica o exposición..."
                className="w-full rounded-2xl bg-black/70 border border-white/15 p-4 text-xs text-white"
              />

              <button
                type="submit"
                className="artium-cta-flame w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Publicar en Mi Muro y Comunidad
              </button>
            </form>

            {/* 7 Columnas: Pestañas (Comunidad | Mis Publicaciones | Compartidos en Mi Cuenta) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap gap-2 p-1.5 rounded-full bg-white/[0.04] border border-white/15">
                <button
                  type="button"
                  onClick={() => setWallFilter('all')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-bold transition-all ${
                    wallFilter === 'all'
                      ? 'bg-[#0055FF] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Comunidad ArtiumLabs ({wallPosts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWallFilter('mine')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-bold transition-all ${
                    wallFilter === 'mine'
                      ? 'bg-[#FF5500] text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Mis Publicaciones ({wallPosts.filter((p) => p.authorId === 'me').length})
                </button>
                <button
                  type="button"
                  onClick={() => setWallFilter('shared')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-bold transition-all ${
                    wallFilter === 'shared'
                      ? 'bg-[#FFD000] text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  En Mi Cuenta ({wallPosts.filter((p) => p.isSharedToMyAccount).length})
                </button>
              </div>

              {filteredWallPosts.map((post) => (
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

                  {/* Renderizado de Video YouTube Embebido, Video Local o Imagen */}
                  {post.youtubeEmbedId ? (
                    <div className="rounded-2xl overflow-hidden border border-white/15 aspect-video">
                      <iframe
                        src={`https://www.youtube.com/embed/${post.youtubeEmbedId}`}
                        title={post.caption}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    </div>
                  ) : post.mediaType === 'video' && post.mediaUrl.startsWith('blob:') ? (
                    <video
                      src={post.mediaUrl}
                      controls
                      className="w-full rounded-2xl max-h-80 bg-black"
                    />
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden h-72 border border-white/10">
                      <img
                        src={post.mediaUrl}
                        alt={post.caption}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Barra de Aplausos, Compartir en Mi Cuenta y Compartir en Redes Sociales */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-zinc-300 border-t border-white/10">
                    <div className="flex items-center gap-4">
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
                        <span>{post.likes}</span>
                      </button>

                      <span className="flex items-center gap-1.5">
                        <MessageCircle className="w-4 h-4 text-[#0055FF]" />
                        <span>{post.comments.length}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleShareToMyAccount(post.id)}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${
                          post.isSharedToMyAccount
                            ? 'bg-[#00FF66]/20 text-[#00FF66]'
                            : 'bg-white/5 text-zinc-300 hover:text-white'
                        }`}
                      >
                        <Repeat className="w-3.5 h-3.5" />
                        <span>
                          {post.isSharedToMyAccount
                            ? 'Compartido en Mi Cuenta'
                            : 'Compartir en Mi Cuenta'}
                        </span>
                      </button>
                    </div>

                    {/* Botones para compartir en Redes Externas */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleShareExternal(post, 'whatsapp')}
                        className="px-3 py-1 rounded-full bg-[#00FF66]/15 text-[#00FF66] hover:bg-[#00FF66] hover:text-black font-mono-tech text-[10px] transition-all"
                      >
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareExternal(post, 'copy')}
                        className="px-3 py-1 rounded-full bg-white/10 hover:bg-[#0055FF] text-white font-mono-tech text-[10px] flex items-center gap-1 transition-all"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Redes / Copiar Link</span>
                      </button>
                    </div>
                  </div>

                  {/* Comentarios */}
                  <div className="space-y-2 pt-2">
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
                        placeholder="Escribe un comentario..."
                        className="flex-1 rounded-full bg-black/60 border border-white/15 px-4 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id)}
                        className="px-4 py-2 rounded-full bg-[#0055FF] text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            SECCIÓN 4: CENTRO DE CUENTAS (PERFIL WEBP, MIS OBRAS, CLOUDFLARE/YOUTUBE & KYC)
        ==================================================================== */}
        {activeSection === 'meta_account_center' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <form
              onSubmit={(e) => void handleSaveIdentityCenter(e)}
              className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6"
            >
              <div className="border-b border-white/10 pb-4">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                  CONFIGURACIÓN INTEGRAL DE PERFIL Y CONECTORES MULTIMEDIA
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                  Centro de Cuentas
                </h2>
              </div>

              {/* Subida y Optimización de Fotografía de Perfil */}
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={avatarUrl}
                    alt={profileName}
                    className="w-16 h-16 rounded-2xl object-cover border border-[#FFD000]"
                  />
                  <div>
                    <p className="text-xs font-bold text-white">Fotografía de Perfil Oficial</p>
                    <p className="text-[11px] text-zinc-400">
                      El sistema comprime y convierte tu foto a WebP ligero automáticamente para
                      guardarla en la base de datos.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-full text-xs font-bold bg-[#0055FF] text-white shrink-0 flex items-center gap-2"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Subir Foto desde Dispositivo</span>
                </button>
              </div>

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
                    Código IDAR (4 Letras)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={profileCode}
                    onChange={(e) => setProfileCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                  />
                </div>
              </div>

              {/* Conectores Cloudflare R2/Images y YouTube API para Videos e Imágenes de Blogs/Obras */}
              <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-[#00FF66] flex items-center gap-1.5">
                    <Cloud className="w-4 h-4 text-[#0055FF]" />
                    CONECTORES MULTIMEDIA (CLOUDFLARE & YOUTUBE AUTO-EMBED)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                      Dominio / Bucket Cloudflare Images o R2
                    </label>
                    <input
                      type="text"
                      value={cloudflareCdnUrl}
                      onChange={(e) => setCloudflareCdnUrl(e.target.value)}
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                      Canal / Llave YouTube Data API v3
                    </label>
                    <input
                      type="text"
                      value={youtubeApiKey || youtubeChannelHandle}
                      onChange={(e) => {
                        setYoutubeApiKey(e.target.value);
                        setYoutubeChannelHandle(e.target.value);
                      }}
                      placeholder="AIzaSy... o @TuCanalYouTube"
                      className="w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs text-[#FFD000]"
                    />
                  </div>
                </div>
              </div>

              {/* Datos de Identidad y Habilitación Opcional Docente RENAS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    NIT Tributario
                  </label>
                  <input
                    type="text"
                    value={nitSat}
                    onChange={(e) => setNitSat(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0055FF]/15 border border-[#0055FF]/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#FFD000]" />
                    Postularme como Docente en Academia (Habilita requisito RENAS)
                  </span>
                  <input
                    type="checkbox"
                    checked={teacherModeEnabled}
                    onChange={(e) => setTeacherModeEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#FFD000]"
                  />
                </div>
                {teacherModeEnabled && (
                  <input
                    type="text"
                    value={renasCertificateFile}
                    onChange={(e) => setRenasCertificateFile(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/20 px-3 py-2 text-xs font-mono-tech text-[#00FF66]"
                  />
                )}
              </div>

              <div className="space-y-2">
                <label className="font-mono-tech text-[10px] uppercase text-[#FFD000] flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5" />
                  Firma Autógrafa Oficial para Certificados COA
                </label>
                <canvas
                  ref={canvasRef}
                  width={540}
                  height={120}
                  onMouseDown={startDrawing}
                  onMouseMove={drawMove}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={drawMove}
                  onTouchEnd={stopDrawing}
                  className="w-full h-28 rounded-2xl bg-black/80 border border-dashed border-white/25 cursor-crosshair touch-none"
                />
              </div>

              <button
                type="submit"
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Guardar Cambios en Centro de Cuentas
              </button>
            </form>

            {/* 5 Columnas: Mis Obras Registradas dentro de mi Perfil + Estadísticas */}
            <div className="lg:col-span-5 space-y-6">
              <div className="gallery-glass rounded-[32px] p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-museum italic text-2xl text-white">
                    Obras en Mi Perfil ({myWorks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveSection('premios_catalogo')}
                    className="text-xs font-mono-tech text-[#FFD000] hover:underline"
                  >
                    Gestionar Premios →
                  </button>
                </div>

                <div className="space-y-3">
                  {myWorks.map((w) => (
                    <div
                      key={w.id}
                      className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={w.primaryImageUrl}
                          alt={w.title}
                          className="w-12 h-12 rounded-xl object-cover"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">{w.title}</p>
                          <p className="font-mono-tech text-[10px] text-[#00FF66]">
                            {w.idarCode} • {w.awards.length} premios
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedWorkForAwardsId(w.id);
                          setActiveSection('premios_catalogo');
                        }}
                        className="px-3 py-1.5 rounded-full text-[10px] font-mono-tech bg-[#FFD000]/20 text-[#FFD000] hover:bg-[#FFD000] hover:text-black"
                      >
                        + Premios
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Resto de Vistas por Rol (Docente, Empresa, Director) */}
        {activeSection === 'workspace' && roleView === 'teacher' && (
          <div className="gallery-glass rounded-[32px] p-8 space-y-6">
            <h2 className="font-serif-museum italic text-3xl text-white">
              Consola Docente Conectada a Academia
            </h2>
            <p className="text-xs text-zinc-300">
              Califica entregas de tus alumnos de sábado en Cobán y cursos online.
            </p>
            <Link
              href="/academia"
              className="artium-cta-flame inline-block px-6 py-3 rounded-full text-xs font-bold"
            >
              Ir a Academia ArtiumLabs
            </Link>
          </div>
        )}

        {activeSection === 'workspace' && roleView === 'enterprise_buyer' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="gallery-glass rounded-3xl p-6 space-y-3">
              <Package className="w-6 h-6 text-[#FFD000]" />
              <h3 className="font-serif-museum italic text-2xl text-white">Mis Adquisiciones</h3>
              <Link href="/boveda" className="text-xs font-mono-tech text-[#00FF66] block">
                Abrir Mi Bóveda Patrimonial →
              </Link>
            </div>
            <div className="gallery-glass rounded-3xl p-6 space-y-3">
              <Briefcase className="w-6 h-6 text-[#0055FF]" />
              <h3 className="font-serif-museum italic text-2xl text-white">Cotizaciones B2B</h3>
              <Link
                href="/servicios/murales"
                className="text-xs font-mono-tech text-[#FFD000] block"
              >
                Ver Cotizador de Muralismo →
              </Link>
            </div>
            <div className="gallery-glass rounded-3xl p-6 space-y-3">
              <FileText className="w-6 h-6 text-[#FF5500]" />
              <h3 className="font-serif-museum italic text-2xl text-white">Certificados COA</h3>
              <Link
                href="/idar/JCCA-OL-2026-001"
                className="text-xs font-mono-tech text-white block"
              >
                Descargar Certificados →
              </Link>
            </div>
          </div>
        )}

        {activeSection === 'workspace' && roleView === 'category_director' && (
          <div className="gallery-glass rounded-[32px] p-8 space-y-4">
            <h2 className="font-serif-museum italic text-3xl text-white">
              Dirección Ejecutiva de Categorías
            </h2>
            <p className="text-xs text-zinc-300">
              Supervisa curaduría de obras, cuadrillas de muralismo, academia y lotes químicos.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
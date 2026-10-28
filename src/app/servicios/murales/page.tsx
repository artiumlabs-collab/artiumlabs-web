// src/app/servicios/murales/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import { createClient } from '@/utils/supabase/client';
import {
  MURAL_RATES_PER_M2,
  GUATEMALA_NIT_REGEX,
  type MuralTier,
} from '@/types/database';
import {
  Sparkles,
  CheckCircle2,
  Printer,
  ShieldCheck,
  MapPin,
  Ruler,
  Users,
  Clock,
  Droplets,
  Truck,
  Award,
  Eye,
  X,
  RefreshCw,
} from 'lucide-react';

type WallEnvironment = 'interior_estandar' | 'exterior_intemperie' | 'muro_rustico';
type GuatemalaZone = 'local_coban' | 'alta_verapaz_regional' | 'corredor_central_gt' | 'nacional_extremo';

interface MuralTierSpec {
  id: MuralTier;
  code: string;
  name: string;
  rateGtq: number;
  speedM2PerArtistDay: number;
  subtitle: string;
  paintSystem: string;
  specs: string[];
}

interface RecentMuralProject {
  id: string;
  title: string;
  clientOrPlace: string;
  location: string;
  areaM2: number;
  tierLabel: string;
  completionDays: number;
  crewSize: number;
  year: string;
  summary: string;
  imageUrl: string;
  idarCode: string;
}

const MURAL_TIERS_CONFIG: MuralTierSpec[] = [
  {
    id: 'basico',
    code: 'PLAN 01',
    name: 'Síntesis Gráfica & Identidad',
    rateGtq: 400,
    speedM2PerArtistDay: 3.2,
    subtitle: 'Geometría monumental, estética corporativa y campos de color de alto contraste.',
    paintSystem: 'Acrílico Profesional + Sellador Mate UV',
    specs: ['Paleta optimizada de 4 a 6 tonos', 'Trazado láser/óptico', 'Secado rápido'],
  },
  {
    id: 'intermedio',
    code: 'PLAN 02',
    name: 'Ilustrativo Arquitectónico',
    rateGtq: 750,
    speedM2PerArtistDay: 2.0,
    subtitle: 'Composición orgánica, atmósfera volumétrica y narrativa cultural (Estándar El Peñascal).',
    paintSystem: 'Polímero Acrílico + Modificador Artiumflow + Barniz UV',
    specs: [
      'Degradados y veladuras de profundidad',
      'Protección contra humedad tropical',
      'Certificación en catálogo ArtiumLabs',
    ],
  },
  {
    id: 'realista',
    code: 'PLAN 03',
    name: 'Figurativo de Galería',
    rateGtq: 1200,
    speedM2PerArtistDay: 1.2,
    subtitle: 'Anatomía precisa, retrato histórico, botánica/fauna detallada y luz dramática.',
    paintSystem: 'Pigmentos de Alta Permanencia + Artiumflow + Doble Capa Poliuretano UV',
    specs: [
      'Previsualización previa en Realidad Aumentada',
      'Ejecución por maestros figurativos',
      'Certificado Notarial COA incluido',
    ],
  },
  {
    id: 'hiperrealista',
    code: 'PLAN 04',
    name: 'Hiperrealismo Monumental',
    rateGtq: 2200,
    speedM2PerArtistDay: 0.68,
    subtitle: 'Grado museo de máxima complejidad, trampantojo arquitectónico y detalle microscópico.',
    paintSystem: 'Sistema Híbrido Acrílico/Alquídico Luminóleo + Blindaje Intemperie 10 Años',
    specs: [
      'Dirección presencial del Maestro Fundador',
      'Placa física con Chip NFC IDAR incrustado',
      'Garantía estructural y cromática extendida',
    ],
  },
];

const ZONES_CONFIG: Record<
  GuatemalaZone,
  {
    label: string;
    regionDetail: string;
    transportBaseGtq: number;
    requiresLodgingAndMeals: boolean;
  }
> = {
  local_coban: {
    label: 'Sede Local (Cobán / San Pedro Carchá / Chamelco / Sta. Cruz)',
    regionDetail: 'Movilización local incluida sin recargo de hospedaje.',
    transportBaseGtq: 0,
    requiresLodgingAndMeals: false,
  },
  alta_verapaz_regional: {
    label: 'Alta Verapaz Regional (Lanquín, Chisec, Tactic, Tamahú, Senahú)',
    regionDetail: 'Logística departamental de equipo, alimentación y estadía de cuadrilla.',
    transportBaseGtq: 450,
    requiresLodgingAndMeals: true,
  },
  corredor_central_gt: {
    label: 'Ciudad de Guatemala, Baja Verapaz, Izabal, El Progreso o Petén Sur',
    regionDetail: 'Transporte interdepartamental de materiales + viáticos integrales de cuadrilla.',
    transportBaseGtq: 950,
    requiresLodgingAndMeals: true,
  },
  nacional_extremo: {
    label: 'Antigua Guatemala, Occidente, Costa Sur o Petén Norte (Tikal/Flores)',
    regionDetail: 'Despliegue nacional completo de cuadrilla, bastidores y química.',
    transportBaseGtq: 1650,
    requiresLodgingAndMeals: true,
  },
};

const ENVIRONMENT_CONFIG: Record<
  WallEnvironment,
  {
    label: string;
    chemicalSystem: string;
    extraCostPerM2Gtq: number;
    extraPrepDays: number;
  }
> = {
  interior_estandar: {
    label: 'Muro Interior Liso (Clima Controlado)',
    chemicalSystem: 'Acrílico de Alta Densidad + Modificador Reológico Artiumflow',
    extraCostPerM2Gtq: 0,
    extraPrepDays: 0,
  },
  exterior_intemperie: {
    label: 'Fachada Exterior / Intemperie Húmeda o Sol Directo',
    chemicalSystem: 'Polímero Elastómero + Sellador Hidrófugo Anti-Hongos + Filtro UV',
    extraCostPerM2Gtq: 65,
    extraPrepDays: 1,
  },
  muro_rustico: {
    label: 'Superficie Rústica / Porosa (Requiere Fondeo e Imprimación)',
    chemicalSystem: 'Imprimante Alcalino + Base Niveladora + Acrílico Modificado + Barniz UV',
    extraCostPerM2Gtq: 95,
    extraPrepDays: 2,
  },
};

const INITIAL_RECENT_MURALS: RecentMuralProject[] = [
  {
    id: 'mural-penascal-01',
    title: 'Sinfonía del Bosque Nuboso en El Peñascal',
    clientOrPlace: 'Restaurante El Peñascal',
    location: 'Cobán, Alta Verapaz',
    areaM2: 40.04,
    tierLabel: 'Plan 02 • Ilustrativo Arquitectónico',
    completionDays: 7,
    crewSize: 3,
    year: '2025',
    summary:
      'Intervención pictórica auditada de 40.04 m² ejecutada con modificadores reológicos para resistir la condensación característica de Alta Verapaz.',
    imageUrl:
      'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1200&q=85',
    idarCode: 'JCCA-MU-2025-001',
  },
  {
    id: 'mural-juvepaz-02',
    title: 'Memoria y Futuro de la Juventud Verapacense',
    clientOrPlace: 'Proyecto Institucional JUVEPAZ',
    location: 'Cobán, Alta Verapaz',
    areaM2: 28.5,
    tierLabel: 'Plan 02 • Narrativa Institucional',
    completionDays: 5,
    crewSize: 3,
    year: '2025',
    summary:
      'Obra mural participativa y monumental con sellado intemperie UV, integrando iconografía contemporánea de la región.',
    imageUrl:
      'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1200&q=85',
    idarCode: 'JCCA-MU-2025-002',
  },
  {
    id: 'mural-tzalamtun-03',
    title: 'Guardianes del Territorio Biocultural Tzalamtún',
    clientOrPlace: 'Comunidad & Centro Tzalamtún',
    location: 'Alta Verapaz',
    areaM2: 34.0,
    tierLabel: 'Plan 03 • Figurativo de Galería',
    completionDays: 8,
    crewSize: 3,
    year: '2025',
    summary:
      'Homenaje plástico a la biodiversidad y cosmovisión Maya Q’eqchi’ con pigmentos de alta permanencia lumínica.',
    imageUrl:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1200&q=85',
    idarCode: 'JCCA-MU-2025-003',
  },
];

export default function MuralismoMonumentalB2BPage() {
  // Parámetros que elige el cliente (Simples y Claros)
  const [selectedTier, setSelectedTier] = useState<MuralTier>('intermedio');
  const [wallWidthM, setWallWidthM] = useState<number>(7.7);
  const [wallHeightM, setWallHeightM] = useState<number>(5.2);
  const [wallEnv, setWallEnv] = useState<WallEnvironment>('interior_estandar');
  const [projectZone, setProjectZone] = useState<GuatemalaZone>('local_coban');

  // Datos del Cliente para emitir la Hoja Formal PDF
  const [companyName, setCompanyName] = useState<string>('');
  const [contactName, setContactName] = useState<string>('');
  const [contactWhatsapp, setContactWhatsapp] = useState<string>('');
  const [companyNit, setCompanyNit] = useState<string>('CF');
  const [isSavingQuote, setIsSavingQuote] = useState<boolean>(false);
  const [previewSheetOpen, setPreviewSheetOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estado de Murales Recientes cargados automáticamente desde Supabase
  const [recentMurals, setRecentMurals] = useState<RecentMuralProject[]>(INITIAL_RECENT_MURALS);
  const [isSyncingMurals, setIsSyncingMurals] = useState<boolean>(false);

  // Carga automática de Murales Recientes desde Supabase (commissions y artworks)
  useEffect(() => {
    const fetchRecentMuralsFromSupabase = async () => {
      setIsSyncingMurals(true);
      try {
        const supabase = createClient();
        const { data: commissionsData } = await supabase
          .from('commissions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(6);

        if (commissionsData && commissionsData.length > 0) {
          const dynamicMurals: RecentMuralProject[] = commissionsData.map(
            (row: Record<string, unknown>, idx: number) => ({
              id: String(row.id ?? `supa-mural-${idx}`),
              title: String(row.title ?? row.project_name ?? 'Intervención Mural Certificada'),
              clientOrPlace: String(row.client_name ?? 'Cliente Corporativo B2B'),
              location: String(row.location ?? 'Guatemala'),
              areaM2: Number(row.area_m2 ?? 32),
              tierLabel: `Escala ${String(row.tier ?? 'Arquitectónica')}`,
              completionDays: Number(row.estimated_days ?? 6),
              crewSize: Number(row.crew_size ?? 3),
              year: '2026',
              summary: String(
                row.description ??
                  'Obra mural ejecutada y certificada bajo estándares técnicos de ArtiumLabs Studio.'
              ),
              imageUrl: String(
                row.image_url ??
                  'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1200&q=85'
              ),
              idarCode: String(row.idar_code ?? `JCCA-MU-2026-0${idx + 4}`),
            })
          );
          setRecentMurals([...dynamicMurals, ...INITIAL_RECENT_MURALS]);
        }
      } catch {
        // Conserva el portafolio auditado si aún no hay filas nuevas en commissions
      } finally {
        setIsSyncingMurals(false);
      }
    };

    void fetchRecentMuralsFromSupabase();
  }, []);

  // =========================================================================
  // MOTOR DE INGENIERÍA AUTOMÁTICA ARTIUMLABS (CUADRILLA, TIEMPO, PINTURA Y VIÁTICOS)
  // =========================================================================
  const engineeringCalc = useMemo(() => {
    const areaM2 = Number((wallWidthM * wallHeightM).toFixed(2));
    const tierSpec =
      MURAL_TIERS_CONFIG.find((t) => t.id === selectedTier) ?? MURAL_TIERS_CONFIG[1];
    const zoneSpec = ZONES_CONFIG[projectZone];
    const envSpec = ENVIRONMENT_CONFIG[wallEnv];

    // 1. Asignación automática de integrantes de cuadrilla según área
    let crewSize = 2;
    if (areaM2 > 90) {
      crewSize = 5;
    } else if (areaM2 > 48) {
      crewSize = 4;
    } else if (areaM2 > 16) {
      crewSize = 3; // Ej: El Peñascal 40.04 m² -> 3 artistas automáticamente
    }

    // 2. Cálculo automático de días hábiles estipulados de culminación
    const paintingDays = Math.ceil(areaM2 / (tierSpec.speedM2PerArtistDay * crewSize));
    const travelBufferDays = zoneSpec.requiresLodgingAndMeals ? 1 : 0;
    const totalEstimatedDays = Math.max(
      2,
      paintingDays + envSpec.extraPrepDays + travelBufferDays
    );

    // 3. Evaluación química de pintura, Artiumflow y sellador (en litros)
    const estimatedPaintLiters = Number(Math.max(2, areaM2 * 0.28).toFixed(1));
    const estimatedArtiumflowMl = Math.round(areaM2 * 35);

    // 4. Costo base de obra mural + preparación química por condición de superficie
    const baseMuralGtq = Math.round(areaM2 * MURAL_RATES_PER_M2[selectedTier]);
    const surfacePrepGtq = Math.round(areaM2 * envSpec.extraCostPerM2Gtq);

    // 5. Logística automática: Transporte + Alimentación y Estadía (Q145/día/integrante)
    const perDiemLodgingAndFoodGtq = zoneSpec.requiresLodgingAndMeals
      ? totalEstimatedDays * crewSize * 145
      : 0;
    const transportGtq = zoneSpec.transportBaseGtq;
    const totalLogisticsGtq = perDiemLodgingAndFoodGtq + transportGtq;

    // 6. Subtotal y Facturación Electrónica FEL (dividido entre 0.95 para cubrir 5% SAT)
    const netSubtotalGtq = baseMuralGtq + surfacePrepGtq + totalLogisticsGtq;
    const totalInvoiceFelGtq = Math.ceil(netSubtotalGtq / 0.95);
    const deposit50Gtq = Math.ceil(totalInvoiceFelGtq * 0.5);
    const finalBalance50Gtq = totalInvoiceFelGtq - deposit50Gtq;

    return {
      areaM2,
      tierSpec,
      zoneSpec,
      envSpec,
      crewSize,
      totalEstimatedDays,
      estimatedPaintLiters,
      estimatedArtiumflowMl,
      baseMuralGtq,
      surfacePrepGtq,
      totalLogisticsGtq,
      totalInvoiceFelGtq,
      deposit50Gtq,
      finalBalance50Gtq,
    };
  }, [wallWidthM, wallHeightM, selectedTier, projectZone, wallEnv]);

  const quoteReferenceCode = useMemo(() => {
    const areaInt = Math.round(engineeringCalc.areaM2);
    return `ARTM-B2B-2026-${selectedTier.slice(0, 3).toUpperCase()}-${areaInt}M2`;
  }, [engineeringCalc.areaM2, selectedTier]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  const handleGenerateFormalPdf = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!contactName.trim() || !contactWhatsapp.trim()) {
      showToast('Por favor ingresa tu nombre y WhatsApp corporativo.');
      return;
    }

    if (!GUATEMALA_NIT_REGEX.test(companyNit.trim())) {
      showToast('Ingresa un NIT válido para Guatemala (ej. 1234567-8 o CF).');
      return;
    }

    setIsSavingQuote(true);
    try {
      await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: `${contactName.trim()} (${companyName.trim() || 'Proyecto Mural B2B'})`,
          whatsapp: contactWhatsapp.trim(),
          email: '',
          client_profile: 'empresa_b2b',
          source_module: 'cotizador_murales_ingenieria',
          estimated_value_gtq: engineeringCalc.totalInvoiceFelGtq,
          payload_summary: {
            quote_ref: quoteReferenceCode,
            area_m2: engineeringCalc.areaM2,
            tier: engineeringCalc.tierSpec.name,
            zone: engineeringCalc.zoneSpec.label,
            environment: engineeringCalc.envSpec.label,
            assigned_crew: engineeringCalc.crewSize,
            stipulated_days: engineeringCalc.totalEstimatedDays,
            nit_fel: companyNit.trim(),
            total_fel_gtq: engineeringCalc.totalInvoiceFelGtq,
          },
        }),
      });
    } catch {
      // Continúa para no bloquear la descarga del PDF del cliente
    } finally {
      // Primero apagamos el estado de carga para que el PDF jamás imprima "Generando..."
      setIsSavingQuote(false);
    }

    // Esperamos 250ms a que React actualice el DOM limpio y disparamos la Hoja Oficial A4/Carta
    window.setTimeout(() => {
      window.print();
    }, 250);
  };

  const qrProposalUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `https://www.artiumlabs.lat/servicios/murales?ref=${quoteReferenceCode}`
  )}`;

  return (
    <>
      {/* =====================================================================
          1. INTERFAZ WEB INTERACTIVA (OCULTA AL IMPRIMIR CON print:hidden)
      ====================================================================== */}
      <div className="print:hidden min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
        <div className="pointer-events-none fixed -top-40 right-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
        <div className="pointer-events-none fixed bottom-0 left-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

        {toastMessage && (
          <div className="fixed top-24 right-6 z-50 max-w-sm gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
            <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
            <p className="text-xs font-medium text-white">{toastMessage}</p>
          </div>
        )}

        <AdaptiveNavbar />

        <main className="relative z-10 pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-16">
          {/* Encabezado Exclusivo de Muralismo Monumental */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
                <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                  INGENIERÍA PICTÓRICA MONUMENTAL • ALTA VERAPAZ & TODA GUATEMALA
                </span>
              </div>
              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
                Arquitectura{' '}
                <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                  Mural B2B.
                </span>
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setPreviewSheetOpen(true)}
              className="px-5 py-3 rounded-full text-xs font-mono-tech bg-white/5 border border-white/15 hover:border-[#FFD000] text-white flex items-center gap-2 self-start lg:self-auto"
            >
              <Eye className="w-4 h-4 text-[#FFD000]" />
              <span>Previsualizar Hoja Membretada PDF</span>
            </button>
          </div>

          {/* =================================================================
              COTIZADOR PARAMÉTRICO EN PROPORCIÓN ÁUREA (7 COLS / 5 COLS)
          ================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* 61.8% (7 Columnas): Los 4 Pasos de Selección del Cliente */}
            <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-8">
              {/* PASO 1: Escala Plástica */}
              <div className="space-y-4">
                <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#FFD000] block">
                  01 • SELECCIONA EL NIVEL DE COMPLEJIDAD PLÁSTICA
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {MURAL_TIERS_CONFIG.map((tier) => {
                    const active = selectedTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedTier(tier.id)}
                        className={`text-left p-5 rounded-2xl border transition-all space-y-2 ${
                          active
                            ? 'bg-gradient-to-br from-[#0055FF]/30 to-[#FF5500]/20 border-[#FFD000] shadow-xl'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tech text-[10px] text-[#00FF66]">
                            {tier.code}
                          </span>
                          <span className="font-mono-tech text-xs font-bold text-[#FFD000]">
                            Q {tier.rateGtq} / m²
                          </span>
                        </div>
                        <h3 className="font-serif-museum italic text-xl text-white">
                          {tier.name}
                        </h3>
                        <p className="text-xs text-zinc-300 font-light leading-relaxed">
                          {tier.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PASO 2: Dimensiones del Muro */}
              <div className="space-y-5 pt-6 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#00FF66] flex items-center gap-2">
                    <Ruler className="w-4 h-4" />
                    02 • DIMENSIONES DEL MURO A INTERVENIR
                  </span>
                  <span className="font-neo-display text-lg font-bold text-white">
                    {engineeringCalc.areaM2} m²
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-zinc-300">Ancho del Muro</span>
                      <span className="font-mono-tech text-[#FFD000]">{wallWidthM} metros</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={30}
                      step={0.1}
                      value={wallWidthM}
                      onChange={(e) => setWallWidthM(Number(e.target.value))}
                      className="w-full artium-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-zinc-300">Alto del Muro</span>
                      <span className="font-mono-tech text-[#FFD000]">{wallHeightM} metros</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={14}
                      step={0.1}
                      value={wallHeightM}
                      onChange={(e) => setWallHeightM(Number(e.target.value))}
                      className="w-full artium-slider"
                    />
                  </div>
                </div>
              </div>

              {/* PASO 3: Evaluación Química del Soporte / Exposición */}
              <div className="space-y-3 pt-6 border-t border-white/10">
                <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#0055FF] flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#FFD000]" />
                  03 • EXPOSICIÓN DEL MURO (EVALUACIÓN DE PINTURA Y QUÍMICA)
                </span>
                <div className="grid grid-cols-1 gap-2.5">
                  {(Object.keys(ENVIRONMENT_CONFIG) as WallEnvironment[]).map((envKey) => {
                    const env = ENVIRONMENT_CONFIG[envKey];
                    const active = wallEnv === envKey;
                    return (
                      <button
                        key={envKey}
                        type="button"
                        onClick={() => setWallEnv(envKey)}
                        className={`text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                          active
                            ? 'bg-[#0055FF]/20 border-[#0055FF] text-white'
                            : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-white">{env.label}</p>
                          <p className="font-mono-tech text-[10px] text-[#FFD000] mt-0.5">
                            Sistema: {env.chemicalSystem}
                          </p>
                        </div>
                        <span className="font-mono-tech text-[10px] text-[#00FF66] shrink-0">
                          {env.extraCostPerM2Gtq === 0
                            ? 'Incluido'
                            : `+Q${env.extraCostPerM2Gtq}/m²`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PASO 4: Ubicación Geográfica (Cálculo Automático de Viáticos y Transporte) */}
              <div className="space-y-3 pt-6 border-t border-white/10">
                <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#FF5500] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF5500]" />
                  04 • UBICACIÓN DEL PROYECTO (CÁLCULO AUTOMÁTICO DE TRANSPORTE Y VIÁTICOS)
                </span>
                <p className="text-xs text-zinc-400 font-light">
                  Selecciona dónde se ubica el inmueble; nuestro sistema calcula automáticamente el
                  transporte, alimentación y estadía según el tamaño de cuadrilla y los días de ejecución.
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {(Object.keys(ZONES_CONFIG) as GuatemalaZone[]).map((zoneKey) => {
                    const z = ZONES_CONFIG[zoneKey];
                    const active = projectZone === zoneKey;
                    return (
                      <button
                        key={zoneKey}
                        type="button"
                        onClick={() => setProjectZone(zoneKey)}
                        className={`text-left p-4 rounded-2xl border transition-all ${
                          active
                            ? 'bg-[#FF5500]/20 border-[#FFD000] text-white'
                            : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <p className="text-xs font-bold text-white">{z.label}</p>
                        <p className="text-[11px] text-zinc-300 font-light mt-0.5">
                          {z.regionDetail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 38.2% (5 Columnas): DICTAMEN TÉCNICO AUTOMÁTICO + EMISIÓN DE HOJA PDF */}
            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border-2 border-[#FFD000]/40 space-y-6 sticky top-24">
              <div className="border-b border-white/10 pb-4 space-y-1">
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                  DICTAMEN DE INGENIERÍA ARTIUMLABS • {quoteReferenceCode}
                </span>
                <h3 className="font-serif-museum italic text-3xl text-white">
                  Planificación & Presupuesto
                </h3>
              </div>

              {/* Tarjetas de Cálculo Automático de Cuadrilla, Tiempo y Química */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1">
                  <span className="font-mono-tech text-[10px] text-zinc-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#FFD000]" />
                    CUADRILLA ASIGNADA
                  </span>
                  <p className="font-neo-display text-lg font-bold text-white">
                    {engineeringCalc.crewSize} Artistas
                  </p>
                  <p className="text-[10px] text-zinc-400">Calculado por {engineeringCalc.areaM2} m²</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1">
                  <span className="font-mono-tech text-[10px] text-zinc-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#00FF66]" />
                    TIEMPO DE CULMINACIÓN
                  </span>
                  <p className="font-neo-display text-lg font-bold text-[#00FF66]">
                    {engineeringCalc.totalEstimatedDays} Días Hábiles
                  </p>
                  <p className="text-[10px] text-zinc-400">Ejecución + Sellado UV</p>
                </div>
              </div>

              {/* Desglose Técnico Transparente y Elegante */}
              <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-2.5 text-xs">
                <div className="flex justify-between text-zinc-300">
                  <span>Insumos Estimados:</span>
                  <span className="font-mono-tech text-white">
                    {engineeringCalc.estimatedPaintLiters}L Pintura +{' '}
                    {engineeringCalc.estimatedArtiumflowMl}ml Artiumflow
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Ejecución Plástica ({engineeringCalc.areaM2} m²):</span>
                  <span className="font-mono-tech text-white">
                    Q {engineeringCalc.baseMuralGtq.toLocaleString()}.00
                  </span>
                </div>
                {engineeringCalc.surfacePrepGtq > 0 && (
                  <div className="flex justify-between text-zinc-300">
                    <span>Química Intemperie / Imprimación:</span>
                    <span className="font-mono-tech text-white">
                      Q {engineeringCalc.surfacePrepGtq.toLocaleString()}.00
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-300">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-[#FFD000]" />
                    Transporte, Alimentación & Estadía:
                  </span>
                  <span className="font-mono-tech text-[#00FF66]">
                    {engineeringCalc.totalLogisticsGtq === 0
                      ? 'Sede Local (Q 0.00)'
                      : `Q ${engineeringCalc.totalLogisticsGtq.toLocaleString()}.00`}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Factura Electrónica FEL (SAT):</span>
                  <span className="font-mono-tech text-[#FFD000]">Incluida</span>
                </div>

                <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                  <span className="font-mono-tech text-[11px] uppercase text-zinc-400">
                    INVERSIÓN TOTAL LLAVE EN MANO
                  </span>
                  <span className="font-neo-display text-3xl font-extrabold text-[#FFD000]">
                    Q {engineeringCalc.totalInvoiceFelGtq.toLocaleString()}.00
                  </span>
                </div>

                <div className="pt-1 flex justify-between text-xs text-[#00FF66] font-mono-tech">
                  <span>Anticipo de apertura (50%):</span>
                  <span>Q {engineeringCalc.deposit50Gtq.toLocaleString()}.00</span>
                </div>
              </div>

              {/* Formulario de Emisión de Documento Formal PDF */}
              <form onSubmit={(e) => void handleGenerateFormalPdf(e)} className="space-y-3">
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Empresa, Hotel o Institución"
                  className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Nombre del representante *"
                    className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    type="tel"
                    required
                    value={contactWhatsapp}
                    onChange={(e) => setContactWhatsapp(e.target.value)}
                    placeholder="WhatsApp de contacto *"
                    className="rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                </div>

                <input
                  type="text"
                  value={companyNit}
                  onChange={(e) => setCompanyNit(e.target.value)}
                  placeholder="NIT para Factura FEL (ej. 1234567-8 o CF)"
                  className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                />

                <button
                  type="submit"
                  disabled={isSavingQuote}
                  className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Descargar Hoja de Cotización Formal (PDF)</span>
                </button>
              </form>
            </div>
          </div>

          {/* =================================================================
              APARTADO DE MURALES RECIENTES (SINCRONIZACIÓN AUTOMÁTICA SUPABASE)
          ================================================================== */}
          <section className="space-y-8 pt-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <div className="inline-flex items-center gap-2 text-[#00FF66] font-mono-tech text-[10px] uppercase tracking-widest mb-1">
                  <RefreshCw className={`w-3 h-3 ${isSyncingMurals ? 'animate-spin' : ''}`} />
                  <span>PORTAFOLIO SINCRONIZADO AUTOMÁTICAMENTE CON SUPABASE</span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-bold text-white">
                  Murales{' '}
                  <span className="font-serif-museum italic font-normal text-[#FFD000]">
                    Recientes
                  </span>
                </h2>
              </div>
              <span className="font-mono-tech text-xs text-zinc-400 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#FF5500]" /> Expedientes verificados por ArtiumLabs
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {recentMurals.map((mural) => (
                <div
                  key={mural.id}
                  className="gallery-card-glass rounded-[28px] overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative h-60 overflow-hidden">
                      <img
                        src={mural.imageUrl}
                        alt={mural.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent" />
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                        <span className="neo-dock px-3 py-1 rounded-full font-mono-tech text-[10px] text-[#00FF66]">
                          {mural.areaM2} m²
                        </span>
                        <span className="px-2.5 py-1 rounded-full font-mono-tech text-[10px] bg-black/75 text-[#FFD000] border border-[#FFD000]/30">
                          {mural.completionDays} días • {mural.crewSize} artistas
                        </span>
                      </div>
                    </div>

                    <div className="p-6 space-y-2.5">
                      <span className="font-mono-tech text-[10px] uppercase text-[#0055FF]">
                        {mural.clientOrPlace} • {mural.location}
                      </span>
                      <h3 className="font-serif-museum italic text-2xl text-white leading-snug">
                        “{mural.title}”
                      </h3>
                      <p className="text-xs text-zinc-300 font-light leading-relaxed">
                        {mural.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-5 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono-tech text-zinc-400">
                    <span>{mural.tierLabel}</span>
                    <span className="text-[#00FF66]">{mural.idarCode}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Modal Previsualizador de la Hoja Membretada en Pantalla */}
        {previewSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl">
            <div className="max-w-4xl w-full bg-white text-zinc-900 rounded-2xl p-8 max-h-[90vh] overflow-y-auto shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
                <span className="font-mono-tech text-xs text-zinc-500">
                  VISTA PREVIA DEL DOCUMENTO OFICIAL A4 / CARTA
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-full text-xs font-bold bg-[#05060A] text-[#FFD000] flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir / Guardar PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSheetOpen(false)}
                    className="p-2 rounded-full bg-zinc-100 text-zinc-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-xs text-zinc-600">
                Al presionar <strong>Imprimir / Guardar PDF</strong>, el navegador generará
                únicamente la hoja membretada estructurada que se muestra a continuación, sin fondos
                oscuros ni elementos de la página web.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          2. HOJA EJECUTIVA MEMBRETADA DE 1 SOLA PÁGINA (EXCLUSIVA PARA IMPRESIÓN PDF)
      ====================================================================== */}
      <div className="hidden print:block bg-white text-zinc-950 p-6 max-w-[210mm] mx-auto font-sans">
        {/* Membrete Superior ArtiumLabs Studio */}
        <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-5">
          <div>
            <p className="font-neo-display text-xl font-extrabold tracking-wider text-zinc-950">
              ARTIUMLABS STUDIO
            </p>
            <p className="font-serif-museum italic text-sm text-zinc-700">
              División de Arquitectura Pictórica, Muralismo Monumental & Química Aplicada
            </p>
            <p className="font-mono-tech text-[10px] text-zinc-600 mt-1">
              Sede Central: Cobán, Alta Verapaz, Guatemala • www.artiumlabs.lat
            </p>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 bg-zinc-900 text-white font-mono-tech text-[10px] font-bold">
              PROPUESTA TÉCNICA Y FINANCIERA B2B
            </span>
            <p className="font-mono-tech text-xs font-bold text-zinc-900 mt-1.5">
              EXPEDIENTE: {quoteReferenceCode}
            </p>
            <p className="font-mono-tech text-[10px] text-zinc-600">
              Fecha de Emisión: {new Date().toLocaleDateString('es-GT')}
            </p>
          </div>
        </div>

        {/* Datos del Cliente / Destinatario */}
        <div className="grid grid-cols-2 gap-4 my-5 p-4 rounded-xl border border-zinc-300 bg-zinc-50 text-xs">
          <div className="space-y-1">
            <p className="font-mono-tech text-[10px] text-zinc-500 uppercase">
              INSTITUCIÓN / EMPRESA COMITENTE
            </p>
            <p className="font-bold text-sm text-zinc-950">
              {companyName.trim() || 'Entidad / Proyecto Corporativo'}
            </p>
            <p className="text-zinc-700">
              Atención: <strong>{contactName.trim() || 'Dirección de Proyecto'}</strong>
            </p>
          </div>
          <div className="space-y-1 text-right">
            <p className="font-mono-tech text-[10px] text-zinc-500 uppercase">
              DATOS FISCALES & UBICACIÓN DE OBRA
            </p>
            <p className="text-zinc-800">
              NIT Facturación FEL: <strong>{companyNit.trim() || 'CF'}</strong>
            </p>
            <p className="text-zinc-800">
              WhatsApp: <strong>{contactWhatsapp.trim() || 'Registrado en Estudio'}</strong>
            </p>
            <p className="text-zinc-700 text-[11px]">{engineeringCalc.zoneSpec.label}</p>
          </div>
        </div>

        {/* Matriz de Ingeniería Pictórica Calculada por ArtiumLabs */}
        <div className="space-y-3 my-5">
          <h2 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1">
            1. Dictamen Técnico de Ingeniería Mural y Tiempos de Ejecución
          </h2>

          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-zinc-300">
              <span className="font-mono-tech text-[9px] text-zinc-500 block">
                DIMENSIONES Y ÁREA
              </span>
              <span className="font-bold text-sm text-zinc-950">
                {wallWidthM}m × {wallHeightM}m ({engineeringCalc.areaM2} m²)
              </span>
            </div>
            <div className="p-3 rounded-lg border border-zinc-300">
              <span className="font-mono-tech text-[9px] text-zinc-500 block">
                ESCALA PLÁSTICA ELEGIDA
              </span>
              <span className="font-bold text-sm text-zinc-950">
                {engineeringCalc.tierSpec.name}
              </span>
            </div>
            <div className="p-3 rounded-lg border border-zinc-300">
              <span className="font-mono-tech text-[9px] text-zinc-500 block">
                CUADRILLA ASIGNADA
              </span>
              <span className="font-bold text-sm text-zinc-950">
                {engineeringCalc.crewSize} Artistas Especialistas
              </span>
            </div>
            <div className="p-3 rounded-lg border border-zinc-300">
              <span className="font-mono-tech text-[9px] text-zinc-500 block">
                TIEMPO ESTIPULADO
              </span>
              <span className="font-bold text-sm text-zinc-950">
                {engineeringCalc.totalEstimatedDays} Días Hábiles
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-zinc-300 bg-zinc-50 text-xs space-y-1">
            <p>
              <strong>Sistema Químico y Materiales Evaluados:</strong>{' '}
              {engineeringCalc.envSpec.chemicalSystem} ({engineeringCalc.estimatedPaintLiters}{' '}
              litros de recubrimiento pigmentario + {engineeringCalc.estimatedArtiumflowMl} ml de
              modificador reológico Artiumflow y sellado protector UV).
            </p>
            <p>
              <strong>Condición de Muro Evaluada:</strong> {engineeringCalc.envSpec.label}.
            </p>
          </div>
        </div>

        {/* Tabla de Desglose Financiero con Factura FEL */}
        <div className="space-y-3 my-5">
          <h2 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1">
            2. Presupuesto Oficial Llave en Mano (Quetzales GTQ)
          </h2>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-zinc-900 text-left font-mono-tech text-[10px] text-zinc-600">
                <th className="py-2">RUBRO / CONCEPTO TÉCNICO</th>
                <th className="py-2">ESPECIFICACIÓN</th>
                <th className="py-2 text-right">IMPORTE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              <tr>
                <td className="py-2.5 font-semibold">
                  Diseño Curatorial y Ejecución Pictórica ({engineeringCalc.tierSpec.code})
                </td>
                <td className="py-2.5 text-zinc-600">
                  {engineeringCalc.areaM2} m² × Q {engineeringCalc.tierSpec.rateGtq}/m² (Mano de obra
                  de {engineeringCalc.crewSize} artistas y pintura base)
                </td>
                <td className="py-2.5 text-right font-mono-tech">
                  Q {engineeringCalc.baseMuralGtq.toLocaleString()}.00
                </td>
              </tr>

              <tr>
                <td className="py-2.5 font-semibold">
                  Preparación Química de Soporte y Blindaje UV
                </td>
                <td className="py-2.5 text-zinc-600">{engineeringCalc.envSpec.label}</td>
                <td className="py-2.5 text-right font-mono-tech">
                  Q {engineeringCalc.surfacePrepGtq.toLocaleString()}.00
                </td>
              </tr>

              <tr>
                <td className="py-2.5 font-semibold">
                  Logística de Transporte, Alimentación y Estadía
                </td>
                <td className="py-2.5 text-zinc-600">
                  {engineeringCalc.crewSize} artistas durante {engineeringCalc.totalEstimatedDays}{' '}
                  días ({engineeringCalc.zoneSpec.label})
                </td>
                <td className="py-2.5 text-right font-mono-tech">
                  Q {engineeringCalc.totalLogisticsGtq.toLocaleString()}.00
                </td>
              </tr>

              <tr>
                <td className="py-2.5 font-semibold">
                  Certificación IDAR y Facturación Electrónica en Línea (FEL SAT)
                </td>
                <td className="py-2.5 text-zinc-600">
                  Impuestos de ley incluidos conforme normativa tributaria vigente en Guatemala
                </td>
                <td className="py-2.5 text-right font-mono-tech">Incluido</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-zinc-900 bg-zinc-100 font-bold text-sm">
                <td className="py-3 px-2" colSpan={2}>
                  INVERSIÓN TOTAL FACTURADA (LLAVE EN MANO)
                </td>
                <td className="py-3 px-2 text-right font-mono-tech text-base">
                  Q {engineeringCalc.totalInvoiceFelGtq.toLocaleString()}.00
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Esquema de Pagos y Firma Oficial con QR */}
        <div className="grid grid-cols-12 gap-6 items-center pt-4 border-t border-zinc-300 text-xs">
          <div className="col-span-8 space-y-2">
            <p className="font-mono-tech text-[10px] font-bold uppercase text-zinc-700">
              CONDICIONES COMERCIALES Y CRONOGRAMA DE DESEMBOLSO:
            </p>
            <p className="text-zinc-700">
              • <strong>50% de Anticipo para Reserva de Agenda y Acopio Químico:</strong> Q{' '}
              {engineeringCalc.deposit50Gtq.toLocaleString()}.00
            </p>
            <p className="text-zinc-700">
              • <strong>50% Contra Entrega y Acta de Recepción Conformada:</strong> Q{' '}
              {engineeringCalc.finalBalance50Gtq.toLocaleString()}.00
            </p>
            <p className="text-[11px] text-zinc-500 pt-1">
              Validez de la oferta: 15 días calendario. Emitido por ArtiumLabs Studio, dirigido por
              Julio César Cú Alonzo • Cobán, Alta Verapaz.
            </p>
          </div>

          <div className="col-span-4 flex items-center justify-end gap-3">
            <img
              src={qrProposalUrl}
              alt="QR Verificación"
              className="w-20 h-20 border border-zinc-300 p-1 rounded"
            />
            <div className="text-[10px] font-mono-tech text-zinc-600">
              <p className="font-bold text-zinc-900">SELLO VERIFICADO</p>
              <p>IDAR B2B</p>
              <p>artiumlabs.lat</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
// src/app/enterprise/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import { createClient } from '@/utils/supabase/client';
import {
  Sparkles,
  Building2,
  Layers,
  CheckCircle2,
  ArrowUpRight,
  ShieldCheck,
  Send,
} from 'lucide-react';

interface EnterpriseTenantCard {
  slug: string;
  companyName: string;
  planTier: 'basic' | 'standard' | 'premium';
  monthlyFeeGtq: number;
  tagline: string;
  modules: string[];
  accentColor: string;
}

const DEFAULT_TENANTS: EnterpriseTenantCard[] = [
  {
    slug: 'go-working',
    companyName: 'GO-Working Cobán',
    planTier: 'premium',
    monthlyFeeGtq: 350,
    tagline: 'Reservas de espacios colaborativos, salas de juntas, POS de cafetería y CRM de miembros.',
    modules: ['Reserva de Escritorios en Vivo', 'POS Cafetería', 'Directorio Coworkers'],
    accentColor: 'text-[#00FF66]',
  },
  {
    slug: 'aureus',
    companyName: 'Aureus 360°',
    planTier: 'standard',
    monthlyFeeGtq: 250,
    tagline: 'Experiencia gastronómica interactiva 360°, comanda digital a mesa y analítica de ventas.',
    modules: ['Menú Interactivo 360°', 'Comanda QR a Cocina', 'Métricas en Tiempo Real'],
    accentColor: 'text-[#FFD000]',
  },
  {
    slug: 'adri',
    companyName: 'ADRI Alta Verapaz',
    planTier: 'standard',
    monthlyFeeGtq: 250,
    tagline: 'Articulación de desarrollo regional, directorio institucional y seguimiento de proyectos.',
    modules: ['Directorio Regional', 'Calendario de Eventos', 'Expedientes de Impacto'],
    accentColor: 'text-[#0055FF]',
  },
];

const SAAS_PLANS = [
  {
    tier: 'Plan Básico B2B',
    priceGtq: 150,
    period: '/ mes',
    description: 'Micrositio corporativo alojado en artiumlabs.lat/[tu-empresa] con catálogo y botón WhatsApp.',
    features: [
      'Alojamiento de alta velocidad en Vercel + Supabase',
      'Catálogo digital de hasta 30 productos o servicios',
      'Captura de prospectos conectada a tu WhatsApp',
    ],
  },
  {
    tier: 'Plan Estándar 360°',
    priceGtq: 250,
    period: '/ mes',
    description: 'Ideal para restaurantes, hoteles y asociaciones (Estándar Aureus 360° y ADRI).',
    features: [
      'Menú interactivo 360° o directorio dinámico',
      'Sistema de comandas / reservas en tiempo real',
      'Panel de métricas y soporte técnico en Cobán',
    ],
  },
  {
    tier: 'Plan Premium ERP',
    priceGtq: 350,
    period: '/ mes',
    description: 'Ecosistema operativo completo con reservas por hora, punto de venta y CRM (Estándar GO-Working).',
    features: [
      'Motor de reservas de salas/espacios en vivo',
      'Módulo POS, control de membresías y facturación FEL',
      'Base de datos unificada en Supabase con respaldo diario',
    ],
  },
];

export default function ArtiumEnterprisePage() {
  const [tenants, setTenants] = useState<EnterpriseTenantCard[]>(DEFAULT_TENANTS);
  const [businessName, setBusinessName] = useState<string>('');
  const [contactWhatsapp, setContactWhatsapp] = useState<string>('');
  const [selectedPlanGtq, setSelectedPlanGtq] = useState<number>(250);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadTenants = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('enterprise_tenants')
          .select('*')
          .eq('is_active', true);

        if (data && data.length > 0) {
          const merged = DEFAULT_TENANTS.map((def) => {
            const found = data.find(
              (r: Record<string, unknown>) => String(r.slug) === def.slug
            );
            return found
              ? {
                  ...def,
                  companyName: String(found.company_name ?? def.companyName),
                  monthlyFeeGtq: Number(found.monthly_fee_gtq ?? def.monthlyFeeGtq),
                }
              : def;
          });
          setTenants(merged);
        }
      } catch {
        // Conserva los 3 micrositios oficiales
      }
    };
    void loadTenants();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  const handleRequestEnterpriseDemo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!businessName.trim() || !contactWhatsapp.trim()) {
      showToast('Ingresa el nombre de tu comercio y WhatsApp.');
      return;
    }

    setIsSubmitting(true);
    try {
      await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: businessName.trim(),
          whatsapp: contactWhatsapp.trim(),
          email: '',
          client_profile: 'empresa_b2b',
          source_module: 'artium_enterprise_saas',
          estimated_value_gtq: selectedPlanGtq * 12,
          payload_summary: {
            monthly_plan_gtq: selectedPlanGtq,
            requested_slug: businessName.trim().toLowerCase().replace(/\s+/g, '-'),
          },
        }),
      });
      showToast(
        `¡Solicitud registrada para ${businessName}! Habilitaremos tu entorno de demostración.`
      );
      setBusinessName('');
      setContactWhatsapp('');
    } catch {
      showToast('Error al registrar solicitud.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-16">
        {/* Encabezado */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                DIVISIÓN DE INGENIERÍA DE SOFTWARE B2B • SUPABASE CLOUD
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Artium{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Enterprise.
              </span>
            </h1>
          </div>

          <Link
            href="/planes-y-privacidad"
            className="px-5 py-3 rounded-full text-xs font-mono-tech bg-white/5 border border-white/15 hover:border-[#FFD000] flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
            <span>Ver Las 30 Normas & Privacidad</span>
          </Link>
        </div>

        {/* ===================================================================
            ECOSISTEMAS B2B EN PRODUCCIÓN (/go-working, /aureus, /adri)
        ==================================================================== */}
        <section className="space-y-6">
          <div>
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
              PLATAFORMAS CORPORATIVAS ALOJADAS EN ARTIUMLABS.LAT/[EMPRESA]
            </span>
            <h2 className="font-serif-museum italic text-3xl text-white mt-1">
              Clientes B2B Activos en Alta Verapaz
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {tenants.map((t) => (
              <Link
                key={t.slug}
                href={`/${t.slug}`}
                className="gallery-card-glass rounded-[28px] p-7 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-white/[0.05] border border-white/15 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-[#FFD000]" />
                    </div>
                    <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#0055FF]/25 text-[#00FF66] uppercase">
                      /{t.slug} • Activo
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif-museum italic text-3xl text-white group-hover:text-[#FFD000] transition-colors">
                      {t.companyName}
                    </h3>
                    <p className="text-xs text-zinc-300 font-light leading-relaxed mt-2">
                      {t.tagline}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {t.modules.map((m) => (
                      <span
                        key={m}
                        className="px-2.5 py-1 rounded-lg font-mono-tech text-[10px] bg-black/50 text-zinc-300 border border-white/10"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs font-bold text-[#FFD000]">
                  <span>Abrir Micrositio en Vivo</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ===================================================================
            PLANES DE SUSCRIPCIÓN MENSUAL SAAS B2B (Q150 A Q350 / MES)
        ==================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 gap-5">
            {SAAS_PLANS.map((plan) => (
              <div
                key={plan.tier}
                onClick={() => setSelectedPlanGtq(plan.priceGtq)}
                className={`cursor-pointer p-6 rounded-3xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-6 ${
                  selectedPlanGtq === plan.priceGtq
                    ? 'gallery-glass border-[#FFD000]'
                    : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#0055FF]" />
                    <h3 className="text-lg font-bold text-white">{plan.tier}</h3>
                  </div>
                  <p className="text-xs text-zinc-300 font-light">{plan.description}</p>
                  <ul className="space-y-1 pt-1">
                    {plan.features.map((f) => (
                      <li key={f} className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00FF66] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="font-neo-display text-3xl font-extrabold text-[#FFD000] block">
                    Q {plan.priceGtq}
                  </span>
                  <span className="font-mono-tech text-xs text-zinc-400">{plan.period}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Formulario para activar nuevo Micrositio B2B */}
          <form
            onSubmit={(e) => void handleRequestEnterpriseDemo(e)}
            className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border-2 border-[#FFD000]/40 space-y-5"
          >
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
              IMPLEMENTACIÓN ÁGIL EN COBÁN Y TODA GUATEMALA
            </span>
            <h3 className="font-serif-museum italic text-3xl text-white">
              Activa el Sistema de tu Empresa
            </h3>
            <p className="text-xs text-zinc-300 font-light">
              Desplegamos tu propio portal interactivo bajo{' '}
              <code className="text-[#FFD000]">artiumlabs.lat/tu-marca</code> unificado en nuestra
              infraestructura de alta disponibilidad.
            </p>

            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Nombre de tu Comercio, Restaurante o Institución *"
              className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
            />

            <input
              type="tel"
              required
              value={contactWhatsapp}
              onChange={(e) => setContactWhatsapp(e.target.value)}
              placeholder="WhatsApp del Propietario o Gerente *"
              className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
            />

            <div className="p-4 rounded-2xl bg-black/60 border border-white/10 flex items-center justify-between text-xs">
              <span className="text-zinc-300">Suscripción Mensual Seleccionada:</span>
              <span className="font-neo-display text-lg font-bold text-[#FFD000]">
                Q {selectedPlanGtq}.00 / mes
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>
                {isSubmitting ? 'Registrando...' : 'Solicitar Despliegue de Mi Micrositio'}
              </span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
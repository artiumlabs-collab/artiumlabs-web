// src/app/boveda/page.tsx
'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Truck,
  QrCode,
  CreditCard,
  RefreshCw,
  Award,
  ArrowUpRight,
  CheckCircle2,
  Package,
  Lock,
  MapPin,
} from 'lucide-react';

interface VaultArtworkAsset {
  id: string;
  title: string;
  artistName: string;
  idarCode: string;
  techniqueLabel: string;
  acquisitionDate: string;
  acquisitionPriceGtq: number;
  currentAppraisalGtq: number;
  imageUrl: string;
  isListedForResale: boolean;
  resaleAskPriceGtq: number;
  royaltyPercent: number;
  awardsCount: number;
}

interface ShipmentRecord {
  id: string;
  trackingCode: string;
  carrier: string;
  itemTitle: string;
  destination: string;
  status: 'Embalaje de Museo en Cobán' | 'En Tránsito Nacional' | 'Entregado y Verificado';
  updatedAt: string;
}

const INITIAL_VAULT_ASSETS: VaultArtworkAsset[] = [
  {
    id: 'vault-01',
    title: 'Génesis de la Niebla en Alta Verapaz',
    artistName: 'Julio César Cú Alonzo',
    idarCode: 'JCCA-OL-2026-001',
    techniqueLabel: 'OL • Óleo con Luminóleo sobre Lino',
    acquisitionDate: 'Febrero 2026',
    acquisitionPriceGtq: 4200,
    currentAppraisalGtq: 5450,
    imageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80',
    isListedForResale: false,
    resaleAskPriceGtq: 5600,
    royaltyPercent: 5,
    awardsCount: 2,
  },
  {
    id: 'vault-02',
    title: 'Geometría del Telar Q’eqchi’ Contemporáneo',
    artistName: 'Colectivo Textil Tzalamtún',
    idarCode: 'CTZT-TE-2026-004',
    techniqueLabel: 'TE • Textil de Origen en Telar de Cintura',
    acquisitionDate: 'Marzo 2026',
    acquisitionPriceGtq: 2400,
    currentAppraisalGtq: 2950,
    imageUrl:
      'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=900&q=80',
    isListedForResale: true,
    resaleAskPriceGtq: 3100,
    royaltyPercent: 4,
    awardsCount: 1,
  },
];

const INITIAL_SHIPMENTS: ShipmentRecord[] = [
  {
    id: 'shp-01',
    trackingCode: 'FORZA-GT-884920',
    carrier: 'Forza Delivery Asegurado',
    itemTitle: 'Génesis de la Niebla en Alta Verapaz (Huacal Rígido)',
    destination: 'Zona 14, Ciudad de Guatemala',
    status: 'Entregado y Verificado',
    updatedAt: 'Hace 3 días',
  },
  {
    id: 'shp-02',
    trackingCode: 'BOXFUL-GT-519034',
    carrier: 'Boxful Logistics GT',
    itemTitle: 'Kit Maestro Luminóleo + Artiumflow + 3 Chips NFC',
    destination: 'Antigua Guatemala, Sacatepéquez',
    status: 'En Tránsito Nacional',
    updatedAt: 'Hoy, 09:40 AM',
  },
];

export default function CollectorVaultAndCheckoutPage() {
  const [assets, setAssets] = useState<VaultArtworkAsset[]>(INITIAL_VAULT_ASSETS);
  const [shipments, setShipments] = useState<ShipmentRecord[]>(INITIAL_SHIPMENTS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estado de Simulación / Ejecución de Pasarela Recurrente + Webhook Idempotente
  const [checkoutItemTitle, setCheckoutItemTitle] = useState<string>(
    'Transmutación Cobalto & Ámbar (JCCA-AC-2026-002)'
  );
  const [checkoutAmountGtq, setCheckoutAmountGtq] = useState<number>(3900);
  const [checkoutNit, setCheckoutNit] = useState<string>('8945123-K');
  const [checkoutDept, setCheckoutDept] = useState<string>('Ciudad de Guatemala');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cuik_qr'>('card');
  const [isSecondaryMarketPurchase, setIsSecondaryMarketPurchase] = useState<boolean>(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [lastWebhookReceipt, setLastWebhookReceipt] = useState<{
    checkoutId: string;
    tracking: string;
    payoutGtq: number;
    royaltyGtq: number;
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  // Totales patrimoniales y plusvalía acumulada
  const portfolioStats = useMemo(() => {
    const totalInvested = assets.reduce((acc, a) => acc + a.acquisitionPriceGtq, 0);
    const totalCurrentValue = assets.reduce((acc, a) => acc + a.currentAppraisalGtq, 0);
    const netGainGtq = totalCurrentValue - totalInvested;
    const gainPercent =
      totalInvested > 0 ? Number(((netGainGtq / totalInvested) * 100).toFixed(1)) : 0;

    return {
      totalInvested,
      totalCurrentValue,
      netGainGtq,
      gainPercent,
    };
  }, [assets]);

  // Activar / Desactivar una obra en el Mercado Secundario (Reventa con Droit de Suite)
  const handleToggleSecondaryMarket = (assetId: string) => {
    setAssets((prev) =>
      prev.map((item) => {
        if (item.id !== assetId) return item;
        const nextState = !item.isListedForResale;
        showToast(
          nextState
            ? `"${item.title}" publicada en la pestaña Mercado Secundario de /galeria (Regalía de autor ${item.royaltyPercent}% activa).`
            : `"${item.title}" retirada del Mercado Secundario; permanece en tu bóveda privada.`
        );
        return { ...item, isListedForResale: nextState };
      })
    );
  };

  const handleUpdateResalePrice = (assetId: string, newPrice: number) => {
    setAssets((prev) =>
      prev.map((item) =>
        item.id === assetId
          ? { ...item, resaleAskPriceGtq: Math.max(100, newPrice) }
          : item
      )
    );
  };

  // Ejecutar Checkout Recurrente + Disparar Webhook Idempotente en Vivo
  const handleExecuteRecurrentePayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsProcessingPayment(true);

    try {
      // 1. Crear sesión en /api/checkout/recurrente
      const checkoutRes = await fetch('/api/checkout/recurrente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemType: 'artwork',
          itemId: 'art-03',
          itemTitle: checkoutItemTitle,
          amountGtq: checkoutAmountGtq,
          buyerName: 'Coleccionista Bóveda ArtiumLabs',
          buyerWhatsapp: '55443322',
          buyerNit: checkoutNit.trim() || 'CF',
          shippingDepartment: checkoutDept,
          isSecondaryResale: isSecondaryMarketPurchase,
          idarCode: 'JCCA-AC-2026-002',
        }),
      });

      const checkoutData = (await checkoutRes.json()) as {
        ok: boolean;
        checkoutId?: string;
        checkoutUrl?: string;
        error?: string;
      };

      if (!checkoutRes.ok || !checkoutData.ok) {
        showToast(checkoutData.error ?? 'Error al crear la orden en Recurrente.');
        setIsProcessingPayment(false);
        return;
      }

      // Si hay URL externa de producción de Recurrente, redirigir
      if (checkoutData.checkoutUrl) {
        window.location.href = checkoutData.checkoutUrl;
        return;
      }

      const activeCheckoutId = checkoutData.checkoutId ?? `chk_artium_${Date.now()}`;

      // 2. Disparar el Webhook Idempotente (/api/webhooks/recurrente) para liquidar, transferir custodia IDAR y crear guía Forza/Boxful
      const webhookRes = await fetch('/api/webhooks/recurrente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: 'payment_intent.succeeded',
          checkout_id: activeCheckoutId,
          item_type: 'artwork',
          item_title: checkoutItemTitle,
          idar_code: 'JCCA-AC-2026-002',
          amount_gtq: checkoutAmountGtq,
          is_secondary_resale: isSecondaryMarketPurchase,
          buyer_name: 'Coleccionista Bóveda ArtiumLabs',
          buyer_nit: checkoutNit.trim() || 'CF',
          shipping_department: checkoutDept,
          requires_physical_shipping: true,
        }),
      });

      const webhookData = (await webhookRes.json()) as {
        ok: boolean;
        checkoutId: string;
        shipmentTracking: string;
        payoutScheduledGtq: number;
        droitDeSuiteRoyaltyGtq: number;
      };

      if (webhookData.ok) {
        setLastWebhookReceipt({
          checkoutId: webhookData.checkoutId,
          tracking: webhookData.shipmentTracking,
          payoutGtq: webhookData.payoutScheduledGtq,
          royaltyGtq: webhookData.droitDeSuiteRoyaltyGtq,
        });

        // Añadir la nueva guía a la lista de envíos activos
        setShipments((prev) => [
          {
            id: `shp-${Date.now()}`,
            trackingCode: webhookData.shipmentTracking,
            carrier: 'Forza Delivery / Boxful GT',
            itemTitle: checkoutItemTitle,
            destination: checkoutDept,
            status: 'Embalaje de Museo en Cobán',
            updatedAt: 'Ahora mismo',
          },
          ...prev,
        ]);

        showToast(
          `¡Pago confirmado! Titularidad IDAR transferida y guía ${webhookData.shipmentTracking} emitida.`
        );
      }
    } catch {
      showToast('Error de red al procesar la transacción.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      {/* Atmósfera 60-30-10 */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50 shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-14">
        {/* Encabezado Solemne de Bóveda Patrimonial */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0055FF]/15 border border-[#0055FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-zinc-200">
                CUSTODIA PATRIMONIAL • REVENTA SECUNDARIA & LOGÍSTICA ASEGURADA
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Mi Bóveda{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Patrimonial.
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/galeria"
              className="px-5 py-3 rounded-full text-xs font-mono-tech bg-white/5 border border-white/15 hover:border-[#FFD000] flex items-center gap-2"
            >
              <span>Adquirir Nueva Obra en Galería</span>
              <ArrowUpRight className="w-4 h-4 text-[#FFD000]" />
            </Link>
          </div>
        </div>

        {/* ===================================================================
            SECCIÓN 1: GRÁFICA DE PLUSVALÍA PATRIMONIAL Y VALOR DE COLECCIÓN
        ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* 5 Columnas: KPIs de Plusvalía */}
          <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 flex flex-col justify-between space-y-6 border border-[#FFD000]/30">
            <div className="space-y-2">
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                ÍNDICE DE VALORIZACIÓN ARTÍSTICA IDAR
              </span>
              <h2 className="font-serif-museum italic text-3xl text-white">
                Balance de tu Colección
              </h2>
              <p className="text-xs text-zinc-400 font-light">
                Cada vez que el autor suma nuevos premios o selecciones de bienal en su expediente
                IDAR, el avalúo certificado de tus obras en custodia se actualiza automáticamente.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-black/60 border border-white/10 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Valor de Adquisición Inicial:</span>
                <span className="font-mono-tech text-sm text-white">
                  Q {portfolioStats.totalInvested.toLocaleString()}.00
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-black/60 border border-[#FFD000]/40 flex items-center justify-between">
                <span className="text-xs font-bold text-white">Avalúo Curatorial Actual:</span>
                <span className="font-neo-display text-xl font-extrabold text-[#FFD000]">
                  Q {portfolioStats.totalCurrentValue.toLocaleString()}.00
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#00FF66]/10 border border-[#00FF66]/30 flex items-center justify-between">
                <span className="text-xs font-bold text-[#00FF66]">
                  Plusvalía Neta Acumulada:
                </span>
                <span className="font-mono-tech text-sm font-bold text-[#00FF66]">
                  +Q {portfolioStats.netGainGtq.toLocaleString()} (+{portfolioStats.gainPercent}%)
                </span>
              </div>
            </div>
          </div>

          {/* 7 Columnas: Curva SVG de Plusvalía Patrimonial */}
          <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-8 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono-tech text-[10px] uppercase text-[#FFD000]">
                  CURVA DE APRECIACIÓN PATRIMONIAL (2025 – 2026)
                </span>
                <h3 className="font-serif-museum italic text-2xl text-white">
                  Evolución del Valor Certificado en Bóveda
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#0055FF]/25 text-white border border-[#0055FF]">
                {assets.length} Obras Autenticadas
              </span>
            </div>

            <div className="relative h-56 w-full bg-black/50 rounded-2xl border border-white/10 p-4 flex items-end">
              <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="plusvaliaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00FF66" stopOpacity="0.4" />
                    <stop offset="60%" stopColor="#0055FF" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#05060A" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Líneas guía horizontales */}
                <line x1="0" y1="35" x2="600" y2="35" stroke="rgba(255,255,255,0.07)" />
                <line x1="0" y1="85" x2="600" y2="85" stroke="rgba(255,255,255,0.07)" />
                <line x1="0" y1="135" x2="600" y2="135" stroke="rgba(255,255,255,0.07)" />

                {/* Área bajo la curva */}
                <path
                  d="M 20 145 Q 140 130, 240 105 T 440 60 T 580 25 L 580 170 L 20 170 Z"
                  fill="url(#plusvaliaGrad)"
                />

                {/* Línea de crecimiento */}
                <path
                  d="M 20 145 Q 140 130, 240 105 T 440 60 T 580 25"
                  fill="none"
                  stroke="#00FF66"
                  strokeWidth="3.5"
                />

                {/* Nodos de eventos de plusvalía */}
                <circle cx="20" cy="145" r="5" fill="#FFD000" />
                <circle cx="240" cy="105" r="5" fill="#FFD000" />
                <circle cx="440" cy="60" r="5" fill="#FFD000" />
                <circle cx="580" cy="25" r="6" fill="#00FF66" />
              </svg>
            </div>

            <div className="grid grid-cols-4 text-[10px] font-mono-tech text-zinc-400 pt-1">
              <span>Adquisición Origen</span>
              <span className="text-center">1º Premio Salón</span>
              <span className="text-center">Catálogo Regional</span>
              <span className="text-right text-[#00FF66]">Avalúo Hoy (+{portfolioStats.gainPercent}%)</span>
            </div>
          </div>
        </div>

        {/* ===================================================================
            SECCIÓN 2: MIS OBRAS EN CUSTODIA + BOTÓN DE REVENTA EN MERCADO SECUNDARIO
        ==================================================================== */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                ACTIVOS FÍSICO-DIGITALES CON CHIP NFC
              </span>
              <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                Obras Bajo Tu Titularidad Criptográfica
              </h2>
            </div>
            <span className="font-mono-tech text-xs text-zinc-400">
              Regalía pasiva de autor (Droit de Suite): 2% a 5% en reventa secundaria
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="gallery-card-glass rounded-[32px] overflow-hidden border border-white/15 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={asset.imageUrl}
                      alt={asset.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent" />
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="neo-dock px-3 py-1 rounded-full font-mono-tech text-[10px] text-[#00FF66]">
                        {asset.idarCode}
                      </span>
                      {asset.isListedForResale && (
                        <span className="px-3 py-1 rounded-full font-mono-tech text-[10px] bg-[#FFD000] text-black font-bold">
                          EN MERCADO SECUNDARIO
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <span className="font-mono-tech text-[10px] text-[#0055FF] uppercase">
                        {asset.techniqueLabel} • Adquirida en {asset.acquisitionDate}
                      </span>
                      <h3 className="font-serif-museum italic text-2xl text-white mt-0.5">
                        “{asset.title}”
                      </h3>
                      <p className="text-xs text-zinc-400">Autor: {asset.artistName}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-black/50 border border-white/10 text-xs">
                      <div>
                        <span className="text-[10px] font-mono-tech text-zinc-400 block">
                          COMPRA INICIAL
                        </span>
                        <span className="font-mono-tech text-white">
                          Q {asset.acquisitionPriceGtq.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono-tech text-[#00FF66] block">
                          AVALÚO ACTUAL ({asset.awardsCount} PREMIOS)
                        </span>
                        <span className="font-mono-tech font-bold text-[#FFD000]">
                          Q {asset.currentAppraisalGtq.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Control de Precio de Reventa en Mercado Secundario */}
                    <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-300">Precio de Reventa Secundaria (GTQ):</span>
                        <span className="font-mono-tech text-[10px] text-[#FFD000]">
                          Regalía al autor: {asset.royaltyPercent}% (Q{' '}
                          {Math.round(asset.resaleAskPriceGtq * (asset.royaltyPercent / 100))})
                        </span>
                      </div>
                      <input
                        type="number"
                        step={100}
                        value={asset.resaleAskPriceGtq}
                        onChange={(e) =>
                          handleUpdateResalePrice(asset.id, Number(e.target.value))
                        }
                        className="w-full rounded-xl bg-black/70 border border-white/15 px-3 py-2 font-mono-tech text-xs text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/idar/${asset.idarCode}`}
                    className="px-4 py-2.5 rounded-full text-xs font-mono-tech bg-white/10 hover:bg-[#0055FF] text-white flex items-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#FFD000]" />
                    <span>Descargar COA PDF</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleToggleSecondaryMarket(asset.id)}
                    className={`px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                      asset.isListedForResale
                        ? 'bg-[#FF5500] text-black'
                        : 'bg-[#FFD000] text-black hover:bg-[#00FF66]'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {asset.isListedForResale
                        ? 'Retirar de Reventa'
                        : 'Listar en Mercado Secundario'}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ===================================================================
            SECCIÓN 3: PASARELA RECURRENTE GUATEMALA + RASTREO FORZA / BOXFUL
        ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-4">
          {/* 6 Columnas: Pasarela Recurrente (Tarjetas + QR Cuik) */}
          <form
            onSubmit={(e) => void handleExecuteRecurrentePayment(e)}
            className="lg:col-span-6 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6 border border-[#0055FF]/40"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#00FF66]">
                  PASARELA OFICIAL GUATEMALA • RECURRENTE API
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                  Liquidación & Custodia Instantánea
                </h2>
              </div>
              <CreditCard className="w-7 h-7 text-[#FFD000]" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`py-3 rounded-2xl text-xs font-bold border transition-all ${
                  paymentMethod === 'card'
                    ? 'bg-[#0055FF] text-white border-white/30'
                    : 'bg-white/5 text-zinc-400 border-white/10'
                }`}
              >
                Tarjeta Visa / Mastercard
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('cuik_qr')}
                className={`py-3 rounded-2xl text-xs font-bold border transition-all ${
                  paymentMethod === 'cuik_qr'
                    ? 'bg-[#FFD000] text-black border-[#FFD000]'
                    : 'bg-white/5 text-zinc-400 border-white/10'
                }`}
              >
                Transferencia QR Cuik GT
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                  Obra o Kit a Liquidar
                </label>
                <input
                  type="text"
                  value={checkoutItemTitle}
                  onChange={(e) => setCheckoutItemTitle(e.target.value)}
                  className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    Importe Total (GTQ)
                  </label>
                  <input
                    type="number"
                    value={checkoutAmountGtq}
                    onChange={(e) => setCheckoutAmountGtq(Number(e.target.value))}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                    NIT para Factura FEL
                  </label>
                  <input
                    type="text"
                    value={checkoutNit}
                    onChange={(e) => setCheckoutNit(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] uppercase text-zinc-400 mb-1">
                  Departamento de Entrega (Forza Delivery / Boxful)
                </label>
                <input
                  type="text"
                  value={checkoutDept}
                  onChange={(e) => setCheckoutDept(e.target.value)}
                  className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <span className="text-xs text-zinc-300">
                  ¿Es una compra de Reventa en Mercado Secundario? (Activa 5% Droit de Suite)
                </span>
                <input
                  type="checkbox"
                  checked={isSecondaryMarketPurchase}
                  onChange={(e) => setIsSecondaryMarketPurchase(e.target.checked)}
                  className="w-4 h-4 accent-[#FFD000]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isProcessingPayment}
              className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>
                {isProcessingPayment
                  ? 'Procesando Webhook & Guía Forza...'
                  : `Confirmar Pago Q ${checkoutAmountGtq.toLocaleString()}.00`}
              </span>
            </button>

            {lastWebhookReceipt && (
              <div className="p-4 rounded-2xl bg-[#00FF66]/10 border border-[#00FF66]/40 space-y-1 text-xs">
                <p className="font-mono-tech text-[#00FF66] font-bold">
                  ✓ WEBHOOK IDEMPOTENTE EJECUTADO ({lastWebhookReceipt.checkoutId})
                </p>
                <p className="text-zinc-200">
                  • Liquidación programada: Q {lastWebhookReceipt.payoutGtq.toLocaleString()}.00
                </p>
                {lastWebhookReceipt.royaltyGtq > 0 && (
                  <p className="text-[#FFD000]">
                    • Regalía Droit de Suite al Autor Original: Q {lastWebhookReceipt.royaltyGtq}.00
                  </p>
                )}
                <p className="font-mono-tech text-white">
                  • Guía Logística Emitida: {lastWebhookReceipt.tracking}
                </p>
              </div>
            )}
          </form>

          {/* 6 Columnas: Rastreador Logístico Nacional (Forza Delivery / Boxful API) */}
          <div className="lg:col-span-6 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                  LOGÍSTICA NACIONAL • FORZA DELIVERY & BOXFUL API
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                  Rastreo de Envíos Asegurados
                </h2>
              </div>
              <Truck className="w-7 h-7 text-[#00FF66]" />
            </div>

            <div className="space-y-4">
              {shipments.map((shp) => (
                <div
                  key={shp.id}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs font-bold text-[#FFD000]">
                      {shp.trackingCode}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full font-mono-tech text-[10px] font-bold ${
                        shp.status === 'Entregado y Verificado'
                          ? 'bg-[#00FF66]/20 text-[#00FF66]'
                          : 'bg-[#0055FF]/30 text-white'
                      }`}
                    >
                      {shp.status}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-white flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#FF5500]" />
                    {shp.itemTitle}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0055FF]" />
                      {shp.destination} ({shp.carrier})
                    </span>
                    <span className="font-mono-tech">{shp.updatedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
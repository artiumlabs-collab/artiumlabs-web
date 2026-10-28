// src/app/taller/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import { createClient } from '@/utils/supabase/client';
import {
  FlaskConical,
  ShoppingBag,
  Sparkles,
  Fingerprint,
  Package,
  Truck,
  Plus,
  Minus,
  X,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Layers,
} from 'lucide-react';

type ProductCategory = 'all' | 'bundles' | 'quimica' | 'nfc' | 'mobiliario';

interface TallerProduct {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'all'>;
  priceGtq: number;
  compareAtPriceGtq?: number;
  badge: string;
  volumeOrSpec: string;
  description: string;
  imageUrl: string;
  inStock: boolean;
  isFlagshipBundle?: boolean;
}

interface CartItem {
  product: TallerProduct;
  quantity: number;
}

const SEED_TALLER_PRODUCTS: TallerProduct[] = [
  {
    id: 'bundle-maestro-01',
    name: 'Kit Maestro Alquímico + 3 Chips NFC IDAR',
    subtitle: 'Luminóleo 250ml + Artiumflow 250ml + 3 Transpondedores NFC Codificados',
    category: 'bundles',
    priceGtq: 340,
    compareAtPriceGtq: 410,
    badge: 'ALTO RENDIMIENTO • AHORRA Q70',
    volumeOrSpec: 'Pack Completo de Taller',
    description:
      'El paquete insignia de ArtiumLabs Studio. Equipa tu estudio con nuestros dos medios químicos de autor y certifica tus próximas 3 obras en la bóveda IDAR.',
    imageUrl:
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1000&q=85',
    inStock: true,
    isFlagshipBundle: true,
  },
  {
    id: 'quim-luminoleo-250',
    name: 'Luminóleo • Medio Alquídico Óptico para Óleo',
    subtitle: 'Acelerador de secado (+40%) y veladura cristalina sin amarilleo',
    category: 'quimica',
    priceGtq: 145,
    badge: 'FÓRMULA PROPIA COBÁN',
    volumeOrSpec: 'Frasco Ámbar 250 ml',
    description:
      'Formulado en nuestro laboratorio para otorgar fluidez de veladura, nivelación óptica de barniz y resistencia a la humedad tropical.',
    imageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80',
    inStock: true,
  },
  {
    id: 'quim-artiumflow-250',
    name: 'Artiumflow • Modificador Reológico para Acrílico',
    subtitle: 'Fluidez extrema, eliminación de marca de pincel y retardo controlado',
    category: 'quimica',
    priceGtq: 135,
    badge: 'REOLOGÍA ACRÍLICA',
    volumeOrSpec: 'Frasco Dosificador 250 ml',
    description:
      'Reduce la tensión superficial del polímero acrílico sin sacrificar la saturación del pigmento. Ideal para obra de gran formato y muralismo interior.',
    imageUrl:
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=900&q=80',
    inStock: true,
  },
  {
    id: 'nfc-pack-coa-100',
    name: 'Pack Certificación Notarial IDAR Completa',
    subtitle: 'Chip NFC Encriptado + Perfil Permanente /idar/[code] + COA en PDF',
    category: 'nfc',
    priceGtq: 100,
    badge: 'GRADO COLECCIONISTA',
    volumeOrSpec: '1 Obra Certificada Llave en Mano',
    description:
      'Incluye el transpondedor NFC listo para adherir al reverso del bastidor, alta vitalicia en la bóveda criptográfica IDAR y emisión de Certificado de Autenticidad con QR.',
    imageUrl:
      'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=80',
    inStock: true,
  },
  {
    id: 'nfc-chip-suelto-20',
    name: 'Chip Biométrico NFC Codificado (Unidad)',
    subtitle: 'Transpondedor NTAG con protección anti-clonación para bastidor o escultura',
    category: 'nfc',
    priceGtq: 20,
    badge: 'INSUMO PHYGITAL',
    volumeOrSpec: '1 Etiqueta NFC Industrial',
    description:
      'Diseñado para artistas acreditados en Creator Studio que desean vincular sus obras físicas con su catálogo digital en tiempo real.',
    imageUrl:
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=900&q=80',
    inStock: true,
  },
  {
    id: 'nfc-update-10',
    name: 'Actualización Notarial de Ficha Técnica IDAR',
    subtitle: 'Adición de exposiciones, restauración o cambio de ubicación en custodia',
    category: 'nfc',
    priceGtq: 10,
    badge: 'MANTENIMIENTO COA',
    volumeOrSpec: 'Actualización de Registro',
    description:
      'Actualiza los metadatos verificados de una obra ya inscrita sin alterar su huella criptográfica histórica.',
    imageUrl:
      'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80',
    inStock: true,
  },
  {
    id: 'mob-caballete-h-01',
    name: 'Caballete de Estudio en Madera de Pino Tratado',
    subtitle: 'Estructura en H de alta estabilidad para bastidores de hasta 180 cm',
    category: 'mobiliario',
    priceGtq: 890,
    badge: 'CARPINTERÍA DE AUTOR',
    volumeOrSpec: 'Altura regulable 165–230 cm',
    description:
      'Fabricado artesanalmente en Alta Verapaz con herrajes de bronce y sellado resistente a solventes y aceites.',
    imageUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80',
    inStock: true,
  },
];

export default function ElTallerStorePage() {
  const [products, setProducts] = useState<TallerProduct[]>(SEED_TALLER_PRODUCTS);
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false);

  // Datos de despacho nacional (Forza Delivery / Boxful)
  const [buyerName, setBuyerName] = useState<string>('');
  const [buyerWhatsapp, setBuyerWhatsapp] = useState<string>('');
  const [buyerDepartment, setBuyerDepartment] = useState<string>('Alta Verapaz (Cobán / Carchá)');
  const [buyerNit, setBuyerNit] = useState<string>('CF');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.from('products').select('*').limit(20);
        if (data && data.length > 0) {
          const mapped: TallerProduct[] = data.map(
            (row: Record<string, unknown>, index: number) => ({
              id: String(row.id ?? `prod-${index}`),
              name: String(row.name ?? 'Insumo ArtiumLabs'),
              subtitle: String(row.subtitle ?? 'Formulación de Estudio'),
              category: 'quimica',
              priceGtq: Number(row.price_gtq ?? row.price ?? 145),
              badge: 'STOCK EN TALLER',
              volumeOrSpec: 'Presentación Oficial',
              description: String(
                row.description ?? 'Producto elaborado bajo estándares de ArtiumLabs Studio.'
              ),
              imageUrl: String(
                row.image_url ??
                  'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=80'
              ),
              inStock: true,
            })
          );
          setProducts([...SEED_TALLER_PRODUCTS, ...mapped]);
        }
      } catch {
        // Usa el catálogo semilla curado si la tabla aún está vacía
      }
    };
    void fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') return products;
    return products.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  const flagshipBundle = useMemo(
    () => products.find((p) => p.isFlagshipBundle) ?? products[0],
    [products]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4200);
  };

  const addToCart = (product: TallerProduct) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`Agregado al pedido: ${product.name}`);
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const subtotalGtq = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.priceGtq * item.quantity, 0),
    [cart]
  );

  const shippingGtq = useMemo(() => {
    if (cart.length === 0) return 0;
    return buyerDepartment.includes('Alta Verapaz') ? 25 : 40;
  }, [cart.length, buyerDepartment]);

  const totalOrderGtq = subtotalGtq + shippingGtq;

  const handleCheckoutSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!buyerName.trim() || !buyerWhatsapp.trim()) {
      showToast('Completa tu nombre y WhatsApp para generar la guía de envío.');
      return;
    }

    setIsSubmittingOrder(true);
    try {
      const itemsSummary = cart
        .map((i) => `${i.quantity}x ${i.product.name} (Q${i.product.priceGtq})`)
        .join(', ');

      const response = await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: buyerName.trim(),
          whatsapp: buyerWhatsapp.trim(),
          email: '',
          client_profile: 'artista',
          source_module: 'taller_ecommerce_order',
          estimated_value_gtq: totalOrderGtq,
          payload_summary: {
            items: itemsSummary,
            department: buyerDepartment,
            nit_fel: buyerNit.trim() || 'CF',
            shipping_carrier: 'Forza Delivery / Boxful GT',
            total_gtq: totalOrderGtq,
          },
        }),
      });

      const resData = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !resData.ok) {
        showToast(resData.error ?? 'No se pudo procesar la orden.');
      } else {
        showToast(
          '¡Orden registrada! Generando enlace de pago Recurrente y guía Forza Delivery.'
        );
        setCart([]);
        setCartDrawerOpen(false);
      }
    } catch {
      showToast('Error de red al enviar el pedido.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      {/* Orbes 60-30-10 */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-10 -right-32 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-sm gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      {/* Botón Flotante del Carrito de Atelier */}
      <button
        type="button"
        onClick={() => setCartDrawerOpen(true)}
        className="fixed bottom-6 left-6 z-40 neo-dock px-5 py-3.5 rounded-full text-xs font-bold text-white border border-[#FFD000]/40 hover:border-[#FFD000] flex items-center gap-3 shadow-2xl"
      >
        <ShoppingBag className="w-4 h-4 text-[#FFD000]" />
        <span>Canasta del Taller ({cart.reduce((a, b) => a + b.quantity, 0)})</span>
        {subtotalGtq > 0 && (
          <span className="font-mono-tech text-[#00FF66]">Q {subtotalGtq}</span>
        )}
      </button>

      <main className="relative z-10 pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-14">
        {/* Encabezado Editorial */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-[#FF5500]/15 border border-[#FF5500]/40">
              <FlaskConical className="w-3.5 h-3.5 text-[#FFD000]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#FFD000]">
                ALQUIMIA QUÍMICA • BIOMETRÍA NFC • CARPINTERÍA DE ESTUDIO
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              El Taller{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Físico.
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/herramientas/mixelab"
              className="px-4 py-2.5 rounded-full text-xs font-mono-tech bg-white/5 border border-white/15 hover:border-[#0055FF] flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0055FF]" />
              <span>Calcular Dosis en Mixelab</span>
            </Link>
            <Link
              href="/servicios/murales"
              className="px-4 py-2.5 rounded-full text-xs font-mono-tech bg-[#0055FF]/20 border border-[#0055FF]/50 text-white hover:bg-[#0055FF]/35 flex items-center gap-2"
            >
              <Layers className="w-3.5 h-3.5 text-[#FFD000]" />
              <span>Ir a Cotizador de Murales B2B</span>
            </Link>
          </div>
        </div>

        {/* ===================================================================
            HERO PACK DE ALTO MARGEN EN PROPORCIÓN ÁUREA (7 COLS / 5 COLS)
        ==================================================================== */}
        {flagshipBundle && (
          <div className="gallery-glass rounded-[36px] overflow-hidden border border-[#FFD000]/35">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="inline-block px-3.5 py-1 rounded-full font-mono-tech text-[10px] bg-[#FFD000] text-black font-bold uppercase tracking-widest">
                    {flagshipBundle.badge}
                  </span>
                  <h2 className="font-serif-museum italic text-3xl sm:text-5xl text-white leading-tight">
                    {flagshipBundle.name}
                  </h2>
                  <p className="text-xs font-mono-tech text-[#00FF66] uppercase tracking-wider">
                    {flagshipBundle.subtitle}
                  </p>
                  <p className="text-sm sm:text-base text-zinc-300 font-light leading-relaxed">
                    {flagshipBundle.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="font-mono-tech text-[10px] text-zinc-400 block">
                      INVERSIÓN DE TALLER (ENVÍO FORZA / BOXFUL A TODA GUATEMALA)
                    </span>
                    <div className="flex items-baseline gap-3">
                      <span className="font-neo-display text-3xl font-extrabold text-[#FFD000]">
                        Q {flagshipBundle.priceGtq}.00
                      </span>
                      {flagshipBundle.compareAtPriceGtq && (
                        <span className="font-mono-tech text-xs text-zinc-500 line-through">
                          Q {flagshipBundle.compareAtPriceGtq}.00
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(flagshipBundle);
                      setCartDrawerOpen(true);
                    }}
                    className="artium-cta-flame px-8 py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2.5"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Adquirir Kit Maestro</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[320px]">
                <img
                  src={flagshipBundle.imageUrl}
                  alt={flagshipBundle.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent" />
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            FILTROS DE CATEGORÍA DE BIENES FÍSICOS
        ==================================================================== */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'Todo el Catálogo' },
                { id: 'bundles', label: 'Kits Maestros (Ahorro)' },
                { id: 'quimica', label: 'Química (Luminóleo & Artiumflow)' },
                { id: 'nfc', label: 'Certificación NFC IDAR (Q20 / Q100)' },
                { id: 'mobiliario', label: 'Caballetes & Mobiliario' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-5 py-2.5 rounded-full text-xs font-medium transition-all ${
                  activeCategory === cat.id
                    ? 'bg-[#0055FF] text-white font-bold shadow-lg shadow-[#0055FF]/30 border border-white/25'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white border border-white/10'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <span className="font-mono-tech text-[11px] text-zinc-400 flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#00FF66]" />
            Despacho desde Cobán vía Forza Delivery / Boxful
          </span>
        </div>

        {/* ===================================================================
            GRILLA DE PRODUCTOS DEL TALLER
        ==================================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="gallery-card-glass rounded-[28px] overflow-hidden flex flex-col justify-between group"
            >
              <div>
                <div className="relative h-60 overflow-hidden">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05060A] via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <span className="neo-dock px-3 py-1 rounded-full font-mono-tech text-[10px] text-[#FFD000]">
                      {product.badge}
                    </span>
                    <span className="px-2.5 py-1 rounded-full font-mono-tech text-[10px] bg-black/70 text-[#00FF66] border border-[#00FF66]/30">
                      {product.volumeOrSpec}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-2.5">
                  <h3 className="font-serif-museum italic text-2xl text-white leading-snug">
                    {product.name}
                  </h3>
                  <p className="text-xs font-mono-tech text-[#0055FF]">{product.subtitle}</p>
                  <p className="text-xs text-zinc-300 font-light leading-relaxed">
                    {product.description}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 border-t border-white/10 flex items-center justify-between">
                <div>
                  <span className="block font-mono-tech text-[9px] text-zinc-400 uppercase">
                    PRECIO OFICIAL (FEL INCLUIDA)
                  </span>
                  <span className="font-neo-display text-xl font-bold text-[#FFD000]">
                    Q {product.priceGtq}.00
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => addToCart(product)}
                  className="artium-cta-flame px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* =====================================================================
          DRAWER LATERAL DE CANASTA + DESPACHO FORZA / BOXFUL
      ====================================================================== */}
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-xl">
          <div className="max-w-md w-full gallery-glass h-full p-6 sm:p-8 flex flex-col justify-between overflow-y-auto border-l border-white/15">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <Package className="w-5 h-5 text-[#FFD000]" />
                  <h2 className="font-neo-display text-sm font-bold text-white">
                    CANASTA DEL TALLER
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  className="p-2 rounded-full bg-white/10 hover:bg-[#FF5500]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <FlaskConical className="w-10 h-10 text-zinc-600 mx-auto" />
                  <p className="text-sm text-zinc-400">
                    Tu canasta está vacía. Agrega Luminóleo, Artiumflow o chips NFC.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white">{item.product.name}</p>
                        <p className="font-mono-tech text-[11px] text-[#FFD000]">
                          Q {item.product.priceGtq} × {item.quantity} = Q{' '}
                          {item.product.priceGtq * item.quantity}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono-tech text-xs w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <form
                onSubmit={(e) => void handleCheckoutSubmit(e)}
                className="space-y-4 pt-6 border-t border-white/15"
              >
                <div className="space-y-2.5">
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Nombre completo para guía de envío *"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    type="tel"
                    required
                    value={buyerWhatsapp}
                    onChange={(e) => setBuyerWhatsapp(e.target.value)}
                    placeholder="WhatsApp de recepción (Guatemala) *"
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={buyerDepartment}
                      onChange={(e) => setBuyerDepartment(e.target.value)}
                      className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                    >
                      <option value="Alta Verapaz (Cobán / Carchá)">
                        Alta Verapaz (Q25 Envío)
                      </option>
                      <option value="Ciudad de Guatemala / Deptos">
                        Resto del País Forza (Q40)
                      </option>
                    </select>
                    <input
                      type="text"
                      value={buyerNit}
                      onChange={(e) => setBuyerNit(e.target.value)}
                      placeholder="NIT Factura FEL o CF"
                      className="rounded-xl bg-black/70 border border-white/15 px-3 py-2.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-white/10 space-y-1 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Subtotal Insumos:</span>
                    <span>Q {subtotalGtq}.00</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Logística Forza / Boxful:</span>
                    <span>Q {shippingGtq}.00</span>
                  </div>
                  <div className="flex justify-between font-neo-display text-sm font-bold text-[#FFD000] pt-1 border-t border-white/10">
                    <span>Total con Factura FEL:</span>
                    <span>Q {totalOrderGtq}.00</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingOrder}
                  className="artium-cta-flame w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {isSubmittingOrder
                      ? 'Generando Orden...'
                      : 'Confirmar Pedido & Solicitar Pago'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
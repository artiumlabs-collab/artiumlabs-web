// src/components/navigation/AdaptiveNavbar.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Gem,
  FlaskConical,
  Building2,
  Wrench,
  GraduationCap,
  Globe,
  ShieldCheck,
  Menu,
  X,
  Flame,
  Lock,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  href: string;
  blockCategory: string;
  badge?: string;
  iconName:
    | 'gem'
    | 'flask'
    | 'building'
    | 'wrench'
    | 'graduation'
    | 'globe'
    | 'shield'
    | 'lock';
}

const DEFAULT_NAV_ITEMS: NavItemConfig[] = [
  {
    label: 'Galería & IDAR',
    href: '/galeria',
    blockCategory: 'bloque_1_galeria',
    badge: 'NFC',
    iconName: 'gem',
  },
  {
    label: 'El Taller Químico',
    href: '/taller',
    blockCategory: 'bloque_2_taller',
    badge: 'Insumos',
    iconName: 'flask',
  },
  {
    label: 'Muralismo B2B',
    href: '/servicios/murales',
    blockCategory: 'bloque_2_murales',
    badge: 'Cotizador',
    iconName: 'building',
  },
  {
    label: 'Suite Herramientas',
    href: '/herramientas',
    blockCategory: 'bloque_3_saas',
    badge: 'Gratis',
    iconName: 'wrench',
  },
  {
    label: 'Academia RENAS',
    href: '/academia',
    blockCategory: 'bloque_4_academia',
    badge: 'Cobán / Online',
    iconName: 'graduation',
  },
  {
    label: 'Repositorio Q’eqchi’',
    href: '/repositorio',
    blockCategory: 'bloque_4_repositorio',
    iconName: 'globe',
  },
  {
    label: 'Enterprise B2B',
    href: '/enterprise',
    blockCategory: 'bloque_5_enterprise',
    iconName: 'shield',
  },
];

const STORAGE_KEY = 'artiumlabs_menu_freq_v1';

interface AdaptiveNavbarProps {
  onOpenDiscoveryModal?: () => void;
}

export default function AdaptiveNavbar({ onOpenDiscoveryModal }: AdaptiveNavbarProps) {
  const [navItems, setNavItems] = useState<NavItemConfig[]>(DEFAULT_NAV_ITEMS);
  const [clickCounts, setClickCounts] = useState<Record<string, number>>({});
  const [topRoute, setTopRoute] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, number>;
      setClickCounts(parsed);

      const sorted = [...DEFAULT_NAV_ITEMS].sort(
        (a, b) => (parsed[b.href] ?? 0) - (parsed[a.href] ?? 0)
      );
      setNavItems(sorted);

      const highest = sorted[0];
      if (highest && (parsed[highest.href] ?? 0) >= 2) {
        setTopRoute(highest.href);
      }
    } catch {
      // Ignorar si localStorage está bloqueado en modo incógnito
    }
  }, []);

  const registerNavigationClick = (item: NavItemConfig) => {
    try {
      const updated: Record<string, number> = {
        ...clickCounts,
        [item.href]: (clickCounts[item.href] ?? 0) + 1,
      };
      setClickCounts(updated);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Continuar navegación normal
    }

    // Enviar telemetría silenciosa a Supabase
    void fetch('/api/webhooks/n8n-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'telemetry',
        route_path: item.href,
        block_category: item.blockCategory,
        visitor_role: 'visitor',
      }),
    }).catch(() => undefined);
  };

  const renderIcon = (iconName: NavItemConfig['iconName']) => {
    switch (iconName) {
      case 'gem':
        return <Gem className="w-4 h-4 text-amber-400" />;
      case 'flask':
        return <FlaskConical className="w-4 h-4 text-emerald-400" />;
      case 'building':
        return <Building2 className="w-4 h-4 text-cyan-400" />;
      case 'wrench':
        return <Wrench className="w-4 h-4 text-purple-400" />;
      case 'graduation':
        return <GraduationCap className="w-4 h-4 text-amber-300" />;
      case 'globe':
        return <Globe className="w-4 h-4 text-teal-400" />;
      case 'shield':
        return <ShieldCheck className="w-4 h-4 text-indigo-400" />;
      case 'lock':
        return <Lock className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-zinc-950/85 border-b border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Marca Oficial ArtiumLabs */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 border border-amber-500/40 flex items-center justify-center group-hover:border-amber-400 transition-colors">
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-white text-base block leading-none">
              ARTIUM<span className="text-amber-400">LABS</span>
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block mt-0.5">
              Cobán • Phygital Studio
            </span>
          </div>
        </Link>

        {/* Navegación Escritorio Reordenada por Frecuencia de Uso */}
        <nav className="hidden xl:flex items-center gap-1">
          {navItems.map((item) => {
            const isTop = topRoute === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => registerNavigationClick(item)}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
                  isTop
                    ? 'bg-amber-500/15 text-amber-200 border border-amber-500/40'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-900'
                }`}
              >
                {renderIcon(item.iconName)}
                <span>{item.label}</span>
                {isTop ? (
                  <span className="ml-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 font-mono">
                    <Flame className="w-2.5 h-2.5" /> Top
                  </span>
                ) : item.badge ? (
                  <span className="ml-1 px-1.5 py-0.5 rounded-md text-[10px] bg-zinc-800 text-zinc-400 font-mono">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Botones de Acción Rápida y Paneles ERP */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <Link
            href="/studio"
            className="px-3 py-2 rounded-xl text-xs font-mono text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-700 bg-zinc-900/60 transition-colors"
          >
            Creator Studio
          </Link>
          {onOpenDiscoveryModal && (
            <button
              type="button"
              onClick={onOpenDiscoveryModal}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 hover:from-amber-400 hover:to-amber-300 transition-all shadow-lg shadow-amber-500/20"
            >
              INICIAR DESCUBRIMIENTO
            </button>
          )}
        </div>

        {/* Botón Menú Móvil */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="xl:hidden p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
          aria-label="Abrir menú de navegación"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Menú Desplegable Móvil / Tablet */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-zinc-800 bg-zinc-950 px-4 pt-3 pb-6 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 px-2">
            <span>MENÚ ADAPTATIVO (ORDENADO POR TU USO)</span>
            <span>SAT 5% • IDAR NFC</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  registerNavigationClick(item);
                  setMobileMenuOpen(false);
                }}
                className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 hover:border-amber-500/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  {renderIcon(item.iconName)}
                  <span className="text-xs font-medium text-zinc-200">{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </div>
          <div className="pt-2 flex flex-wrap gap-2">
            <Link
              href="/boveda"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2.5 rounded-xl text-xs font-mono border border-zinc-800 bg-zinc-900 text-zinc-300"
            >
              Mi Bóveda
            </Link>
            <Link
              href="/studio"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2.5 rounded-xl text-xs font-mono border border-zinc-800 bg-zinc-900 text-zinc-300"
            >
              Creator Studio
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2.5 rounded-xl text-xs font-mono border border-zinc-800 bg-zinc-900 text-amber-400"
            >
              Admin ERP
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
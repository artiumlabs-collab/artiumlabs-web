// src/components/navigation/AdaptiveNavbar.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Compass,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  href: string;
  blockCategory: string;
}

const DEFAULT_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Galería', href: '/galeria', blockCategory: 'bloque_1_galeria' },
  { label: 'Taller', href: '/taller', blockCategory: 'bloque_2_taller' },
  { label: 'Muralismo B2B', href: '/servicios/murales', blockCategory: 'bloque_2_murales' },
  { label: 'Suite SaaS', href: '/herramientas', blockCategory: 'bloque_3_saas' },
  { label: 'Academia', href: '/academia', blockCategory: 'bloque_4_academia' },
  { label: 'Repositorio', href: '/repositorio', blockCategory: 'bloque_4_repositorio' },
  { label: 'Enterprise', href: '/enterprise', blockCategory: 'bloque_5_enterprise' },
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
      // Modo incógnito seguro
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
      // Continuar navegación
    }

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

  return (
    <header className="fixed top-4 inset-x-0 z-40 px-4 sm:px-6 pointer-events-none">
      <div className="max-w-6xl mx-auto pointer-events-auto">
        <div className="spatial-dock rounded-full px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Identidad Espacial ArtiumLabs */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/15 flex items-center justify-center group-hover:border-amber-400/60 transition-all">
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold tracking-tight text-white text-sm">
                Artium<span className="text-amber-300 font-light">Labs</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.04] text-zinc-400 border border-white/[0.06]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                OS 4.0
              </span>
            </div>
          </Link>

          {/* Navegación Fluida Adaptativa (Sin Saturación) */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isTop = topRoute === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => registerNavigationClick(item)}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                    isTop
                      ? 'text-white bg-white/[0.08] border border-white/15'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isTop && (
                    <span
                      className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-amber-400 align-middle"
                      title="Tu módulo más visitado"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Acciones Derecha */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <Link
              href="/studio"
              className="px-3.5 py-1.5 rounded-full text-xs text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all"
            >
              Studio
            </Link>
            {onOpenDiscoveryModal && (
              <button
                type="button"
                onClick={onOpenDiscoveryModal}
                className="uiverse-cta px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explorar</span>
              </button>
            )}
          </div>

          {/* Botón Móvil */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-full bg-white/[0.05] border border-white/10 text-zinc-300 hover:text-white"
            aria-label="Menú"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Panel Espacial Móvil */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 luxury-glass rounded-3xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    registerNavigationClick(item);
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-xs text-zinc-200"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                </Link>
              ))}
            </div>
            <div className="pt-2 border-t border-white/[0.08] flex gap-2">
              <Link
                href="/boveda"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-full text-xs bg-white/[0.04] text-zinc-300"
              >
                Bóveda
              </Link>
              <Link
                href="/studio"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-full text-xs bg-white/[0.04] text-zinc-300"
              >
                Studio
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-full text-xs bg-amber-500/20 text-amber-300"
              >
                Admin
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
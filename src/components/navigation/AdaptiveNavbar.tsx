// src/components/navigation/AdaptiveNavbar.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Compass,
  Menu,
  X,
  ArrowUpRight,
  FlaskConical,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  href: string;
  blockCategory: string;
}

const DEFAULT_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Colección', href: '/galeria', blockCategory: 'bloque_1_galeria' },
  { label: 'Alquimia & Taller', href: '/taller', blockCategory: 'bloque_2_taller' },
  { label: 'Muralismo', href: '/servicios/murales', blockCategory: 'bloque_2_murales' },
  { label: 'Atelier Óptico', href: '/herramientas', blockCategory: 'bloque_3_saas' },
  { label: 'Academia', href: '/academia', blockCategory: 'bloque_4_academia' },
  { label: 'Archivo Maya', href: '/repositorio', blockCategory: 'bloque_4_repositorio' },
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
    <header className="fixed top-5 inset-x-0 z-40 px-4 sm:px-8 pointer-events-none">
      <div className="max-w-7xl mx-auto pointer-events-auto">
        <div className="neo-dock rounded-full px-5 sm:px-7 h-16 flex items-center justify-between gap-4">
          {/* Símbolo Neo Alquímico de ArtiumLabs */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#0055FF] via-[#05060A] to-[#FF5500] p-[1px] group-hover:scale-105 transition-transform">
              <div className="w-full h-full rounded-full bg-[#05060A] flex items-center justify-center">
                <FlaskConical className="w-4 h-4 text-[#FFD000] group-hover:rotate-12 transition-transform" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#00FF66] border-2 border-[#05060A]" />
            </div>
            <div>
              <span className="font-neo-display font-bold tracking-[0.14em] text-white text-sm block">
                ARTIUM<span className="text-[#FF5500]">LABS</span>
              </span>
              <span className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-zinc-400 block">
                STUDIO • COBÁN
              </span>
            </div>
          </Link>

          {/* Navegación Curatorial Adaptativa */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isTop = topRoute === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => registerNavigationClick(item)}
                  className={`relative px-4 py-2 rounded-full text-xs tracking-wide transition-all ${
                    isTop
                      ? 'text-white font-semibold bg-[#0055FF]/20 border border-[#0055FF]/50'
                      : 'text-zinc-300 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isTop && (
                    <span
                      className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-[#FFD000] align-middle"
                      title="Frecuencia prioritaria"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Acceso al Estudio y Descubrimiento */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <Link
              href="/studio"
              className="px-4 py-2 rounded-full text-xs font-medium text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-[#0055FF]/20 border border-white/10 hover:border-[#0055FF]/50 transition-all"
            >
              Creator Studio
            </Link>
            {onOpenDiscoveryModal && (
              <button
                type="button"
                onClick={onOpenDiscoveryModal}
                className="artium-cta-flame px-5 py-2 rounded-full text-xs font-bold tracking-wide flex items-center gap-2"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Descubrir</span>
              </button>
            )}
          </div>

          {/* Botón Móvil */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2.5 rounded-full bg-white/[0.06] border border-white/15 text-white"
            aria-label="Abrir navegación"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Menú Móvil Curatorial */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 gallery-glass rounded-3xl p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    registerNavigationClick(item);
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-between px-4 py-3 rounded-2xl bg-white/[0.04] hover:bg-[#0055FF]/20 border border-white/10 text-xs font-medium text-white"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#FFD000]" />
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-white/10 flex gap-2">
              <Link
                href="/boveda"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-full text-xs bg-white/[0.05] text-zinc-200"
              >
                Mi Bóveda
              </Link>
              <Link
                href="/studio"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-full text-xs bg-[#0055FF]/25 border border-[#0055FF]/40 text-white"
              >
                Creator Studio
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
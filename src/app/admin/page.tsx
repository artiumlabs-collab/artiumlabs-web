// src/app/admin/page.tsx
'use client';

import React, { useState, useMemo } from 'react';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import type { SpecialBadge } from '@/types/database';
import {
  ShieldCheck,
  Award,
  Calculator,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Eye,
  Users,
  Activity,
  Clock,
} from 'lucide-react';

type AdminModuleTab =
  | 'talento_medallas_kyc'
  | 'planilla_muralismo_q80'
  | 'artiumsuite_eventos'
  | 'auditoria_forense';

interface MemberAdminRow {
  id: string;
  fullName: string;
  code: string;
  role: string;
  cui: string;
  renasStatus: 'Vigente Verificado' | 'No Aplica (Solo Galería)' | 'Pendiente';
  strikes: 0 | 1 | 2 | 3;
  badges: SpecialBadge[];
  commissionRate: 10 | 15;
}

const INITIAL_MEMBERS: MemberAdminRow[] = [
  {
    id: 'm-1',
    fullName: 'Julio César Cú Alonzo',
    code: 'JCCA',
    role: 'Director & Maestro Fundador',
    cui: '2456891231601',
    renasStatus: 'Vigente Verificado',
    strikes: 0,
    badges: ['founder', 'artiumista', 'exclusive', 'official'],
    commissionRate: 10,
  },
  {
    id: 'm-2',
    fullName: 'Colectivo Textil Tzalamtún',
    code: 'CTZT',
    role: 'Maestras Artesanas',
    cui: '2984512361609',
    renasStatus: 'No Aplica (Solo Galería)',
    strikes: 0,
    badges: ['honorary', 'exclusive', 'official'],
    commissionRate: 10,
  },
  {
    id: 'm-3',
    fullName: 'Carlos M. • Aspirante Voluntario',
    code: 'CMAR',
    role: 'Artista en Evento Filtro 01',
    cui: '3124567891601',
    renasStatus: 'Pendiente',
    strikes: 1,
    badges: ['artiumista'],
    commissionRate: 15,
  },
];

export default function AdminPlatinumErpPage() {
  const [activeTab, setActiveTab] = useState<AdminModuleTab>('planilla_muralismo_q80');
  const [members, setMembers] = useState<MemberAdminRow[]>(INITIAL_MEMBERS);
  const [marketFrozen, setMarketFrozen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // =========================================================================
  // CALCULADORA DE PLANILLA DE CUADRILLA DE MURALISMO (Q 80.00 / HORA + TOPE 75%)
  // =========================================================================
  const [projectTitle, setProjectTitle] = useState<string>(
    'Restaurante El Peñascal (40.04 m² Auditado)'
  );
  const [totalLaborBudgetGtq, setTotalLaborBudgetGtq] = useState<number>(22000);
  const [crewHoursLogged, setCrewHoursLogged] = useState<
    { artist: string; role: string; hours: number }[]
  >([
    { artist: 'Julio César Cú Alonzo', role: 'Maestro Director', hours: 68 },
    { artist: 'Oficial Pictórico 01', role: 'Fondeo y Veladuras', hours: 62 },
    { artist: 'Oficial Pictórico 02', role: 'Detalle y Sellado UV', hours: 58 },
  ]);
  const [leftoverPaintLiters, setLeftoverPaintLiters] = useState<number>(3.5);

  // =========================================================================
  // ARTIUMSUITE EVENTOS (GANTT, COMISIONES Y VOTACIONES DEL NÚCLEO)
  // =========================================================================
  const [eventsList, setEventsList] = useState<
    { id: string; title: string; date: string; commissionLead: string; votesFor: number; progress: number }[]
  >([
    {
      id: 'ev-1',
      title: 'Exposición Colectiva & Cata Química Luminóleo Cobán',
      date: 'Noviembre 2026',
      commissionLead: 'Comisión de Curaduría & Montaje',
      votesFor: 9,
      progress: 85,
    },
    {
      id: 'ev-2',
      title: 'Jornada Gratuita de Muralismo Comunitario (Inventario RSE)',
      date: 'Diciembre 2026',
      commissionLead: 'Comisión de Logística & RSE (Material Sobrante)',
      votesFor: 12,
      progress: 60,
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  // Cálculo de Planilla a Q 80.00 / hora con Tope Estricto del 75%
  const payrollAudit = useMemo(() => {
    const hourlyRateGtq = 80; // Regla inamovible: Q 80.00 / hora
    const maxAllowedPayroll75Gtq = Math.floor(totalLaborBudgetGtq * 0.75);
    const totalHours = crewHoursLogged.reduce((acc, c) => acc + c.hours, 0);
    const totalPayrollGtq = totalHours * hourlyRateGtq;
    const isWithin75Cap = totalPayrollGtq <= maxAllowedPayroll75Gtq;
    const studioRetainedMarginGtq = totalLaborBudgetGtq - totalPayrollGtq;

    return {
      hourlyRateGtq,
      maxAllowedPayroll75Gtq,
      totalHours,
      totalPayrollGtq,
      isWithin75Cap,
      studioRetainedMarginGtq,
    };
  }, [totalLaborBudgetGtq, crewHoursLogged]);

  const toggleBadge = (memberId: string, badge: SpecialBadge) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const exists = m.badges.includes(badge);
        const updatedBadges = exists
          ? m.badges.filter((b) => b !== badge)
          : [...m.badges, badge];
        return { ...m, badges: updatedBadges };
      })
    );
    showToast(`Medalla "${badge.toUpperCase()}" actualizada en el perfil del creador.`);
  };

  const cycleStrikes = (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const nextStrike = ((m.strikes + 1) % 4) as 0 | 1 | 2 | 3;
        return { ...m, strikes: nextStrike };
      })
    );
    showToast('Registro disciplinario de las 30 Normas actualizado.');
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        {/* Encabezado Ejecutivo COO */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#FFD000]">
              ADMIN V2 PLATINUM ERP • DIRECCIÓN DE OPERACIONES ARTIUMLABS
            </span>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Consola{' '}
              <span className="font-serif-museum italic font-normal text-[#FF5500]">
                Maestra.
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'planilla_muralismo_q80', label: '01. Planilla Murales (Q80/h)' },
              { id: 'talento_medallas_kyc', label: '02. 5 Medallas, KYC & 3 Strikes' },
              { id: 'artiumsuite_eventos', label: '03. ArtiumSuite Eventos & Votos' },
              { id: 'auditoria_forense', label: '04. Auditoría Forense & Mercado' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as AdminModuleTab)}
                className={`px-4 py-2.5 rounded-full text-xs font-bold transition-all ${
                  activeTab === t.id
                    ? 'bg-[#FF5500] text-black shadow-lg shadow-[#FF5500]/30'
                    : 'bg-white/[0.04] text-zinc-300 hover:text-white border border-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ===================================================================
            MÓDULO 01: PLANILLA DE CUADRILLAS DE MURALISMO (Q 80/H + TOPE 75%)
        ==================================================================== */}
        {activeTab === 'planilla_muralismo_q80' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] text-[#00FF66]">
                    MATRIZ REAL EL PEÑASCAL • TARIFA OFICIAL Q 80.00 / HORA
                  </span>
                  <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                    Control de Horas de Cuadrilla
                  </h2>
                </div>
                <Calculator className="w-7 h-7 text-[#FFD000]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                    Proyecto Mural Auditado
                  </label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] text-zinc-400 mb-1">
                    Rubro Total de Mano de Obra Facturado (GTQ)
                  </label>
                  <input
                    type="number"
                    value={totalLaborBudgetGtq}
                    onChange={(e) => setTotalLaborBudgetGtq(Number(e.target.value))}
                    className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2.5 font-mono-tech text-xs text-[#FFD000]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {crewHoursLogged.map((member, index) => (
                  <div
                    key={member.artist}
                    className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-bold text-white">{member.artist}</p>
                      <p className="font-mono-tech text-[10px] text-zinc-400">{member.role}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">Horas:</span>
                        <input
                          type="number"
                          min={0}
                          value={member.hours}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value));
                            setCrewHoursLogged((prev) =>
                              prev.map((row, i) => (i === index ? { ...row, hours: val } : row))
                            );
                          }}
                          className="w-20 rounded-xl bg-black border border-white/20 px-2.5 py-1.5 font-mono-tech text-xs text-white text-center"
                        />
                      </div>
                      <span className="font-mono-tech text-xs font-bold text-[#00FF66]">
                        Q {(member.hours * 80).toLocaleString()}.00
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border-2 border-[#FFD000]/40 space-y-6">
              <h3 className="font-serif-museum italic text-3xl text-white">
                Auditoría del Tope del 75%
              </h3>

              <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-3 text-xs">
                <div className="flex justify-between text-zinc-300">
                  <span>Tope Máximo Permitido (75% Mano de Obra):</span>
                  <span className="font-mono-tech text-[#FFD000]">
                    Q {payrollAudit.maxAllowedPayroll75Gtq.toLocaleString()}.00
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Total Horas Registradas ({payrollAudit.totalHours}h × Q80):</span>
                  <span
                    className={`font-mono-tech font-bold ${
                      payrollAudit.isWithin75Cap ? 'text-[#00FF66]' : 'text-[#FF5500]'
                    }`}
                  >
                    Q {payrollAudit.totalPayrollGtq.toLocaleString()}.00
                  </span>
                </div>
                <div className="flex justify-between text-white font-bold pt-2 border-t border-white/15">
                  <span>Remanente Operativo para ArtiumLabs:</span>
                  <span className="font-mono-tech text-sm">
                    Q {payrollAudit.studioRetainedMarginGtq.toLocaleString()}.00
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0055FF]/15 border border-[#0055FF]/40 space-y-1 text-xs">
                <p className="font-bold text-white">
                  Inventario Sobrante para RSE / Eventos Gratuitos:
                </p>
                <p className="text-zinc-300">
                  {leftoverPaintLiters} litros de pintura y Artiumflow transferidos automáticamente
                  al fondo de talleres comunitarios.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MÓDULO 02: LAS 5 MEDALLAS, VERIFICACIÓN KYC/RENAS Y 3 STRIKES
        ==================================================================== */}
        {activeTab === 'talento_medallas_kyc' && (
          <div className="gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
            <h2 className="font-serif-museum italic text-3xl text-white">
              Gobernanza del Equipo, 5 Medallas Oficiales y 3 Strikes
            </h2>

            <div className="space-y-4">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-xs font-bold text-[#FFD000]">
                        {m.code}
                      </span>
                      <h3 className="text-base font-bold text-white">{m.fullName}</h3>
                      <span className="px-2.5 py-0.5 rounded-full font-mono-tech text-[10px] bg-[#00FF66]/15 text-[#00FF66]">
                        Comisión {m.commissionRate}%
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      CUI: {m.cui} • RENAS: <strong className="text-white">{m.renasStatus}</strong>
                    </p>
                  </div>

                  {/* Selector de las 5 Medallas */}
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ['founder', 'honorary', 'artiumista', 'exclusive', 'official'] as SpecialBadge[]
                    ).map((b) => {
                      const active = m.badges.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => toggleBadge(m.id, b)}
                          className={`px-3 py-1 rounded-full font-mono-tech text-[10px] uppercase border transition-all ${
                            active
                              ? 'bg-[#FFD000] text-black font-bold border-[#FFD000]'
                              : 'bg-white/5 text-zinc-500 border-white/10'
                          }`}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>

                  {/* Control de 3 Strikes y Visor KYC 60s */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => cycleStrikes(m.id)}
                      className={`px-3 py-1.5 rounded-full font-mono-tech text-[10px] font-bold ${
                        m.strikes === 0
                          ? 'bg-[#00FF66]/20 text-[#00FF66]'
                          : m.strikes === 3
                          ? 'bg-[#FF5500] text-black'
                          : 'bg-[#FFD000]/25 text-[#FFD000]'
                      }`}
                    >
                      Strikes: {m.strikes}/3
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `Signed URL de 60 segundos generada para inspeccionar DPI/RENAS de ${m.fullName}.`
                        )
                      }
                      className="px-3.5 py-1.5 rounded-full text-xs bg-[#0055FF] text-white flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver KYC (60s)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            MÓDULO 03: ARTIUMSUITE EVENTOS (GANTT, COMISIONES Y VOTACIONES)
        ==================================================================== */}
        {activeTab === 'artiumsuite_eventos' && (
          <div className="gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
            <h2 className="font-serif-museum italic text-3xl text-white">
              ArtiumSuite • Cronograma Gantt, Comisiones y Votaciones
            </h2>

            <div className="space-y-4">
              {eventsList.map((ev) => (
                <div
                  key={ev.id}
                  className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-mono-tech text-[10px] text-[#FFD000]">
                        {ev.date} • {ev.commissionLead}
                      </span>
                      <h3 className="text-lg font-bold text-white">{ev.title}</h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEventsList((prev) =>
                          prev.map((item) =>
                            item.id === ev.id
                              ? { ...item, votesFor: item.votesFor + 1 }
                              : item
                          )
                        );
                        showToast('Voto del consejo registrado en ArtiumSuite.');
                      }}
                      className="px-4 py-2 rounded-full text-xs font-bold bg-[#0055FF] text-white"
                    >
                      Votar a Favor ({ev.votesFor} votos)
                    </button>
                  </div>

                  {/* Barra de avance Gantt */}
                  <div className="w-full h-2.5 rounded-full bg-black overflow-hidden">
                    <div
                      style={{ width: `${ev.progress}%` }}
                      className="h-full bg-gradient-to-r from-[#0055FF] via-[#FF5500] to-[#00FF66]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            MÓDULO 04: AUDITORÍA FORENSE Y CONGELAMIENTO DE EMERGENCIA
        ==================================================================== */}
        {activeTab === 'auditoria_forense' && (
          <div className="gallery-glass rounded-[32px] p-6 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="font-mono-tech text-[10px] text-[#00FF66]">
                  REGISTRO INMUTABLE AUDIT_LOGS
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-1">
                  Auditoría Forense & Seguridad de Mercado
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMarketFrozen((prev) => !prev);
                  showToast(
                    !marketFrozen
                      ? 'MODO DE EMERGENCIA ACTIVADO: Transacciones pausadas temporalmente.'
                      : 'Mercado Secundario y Primario reactivados con normalidad.'
                  );
                }}
                className={`px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 ${
                  marketFrozen ? 'bg-[#00FF66] text-black' : 'bg-[#FF5500] text-black'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>
                  {marketFrozen ? 'Reactivar Mercado Global' : 'Pausar Mercado (Market Freeze)'}
                </span>
              </button>
            </div>

            <div className="space-y-2.5 font-mono-tech text-xs">
              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 flex justify-between">
                <span className="text-[#00FF66]">[TRIGGER IDAR]</span>
                <span className="text-zinc-300">
                  Generación automática de código JCCA-OL-2026-001 verificada
                </span>
                <span className="text-zinc-500">OK</span>
              </div>
              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 flex justify-between">
                <span className="text-[#FFD000]">[BUCKET KYC-DOCUMENTS]</span>
                <span className="text-zinc-300">
                  Política privada activa • Acceso exclusivo vía Signed URL 60s
                </span>
                <span className="text-zinc-500">BLINDADO</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
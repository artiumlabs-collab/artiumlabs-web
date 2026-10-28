// src/app/herramientas/canva-ai/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Send,
  ExternalLink,
  Copy,
  Key,
  Layers,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';

interface BridgeStatus {
  geminiKey1Configured: boolean;
  geminiKey2Configured: boolean;
  canvaClientIdConfigured: boolean;
  canvaClientSecretConfigured: boolean;
  canvaOAuthConnected: boolean;
}

export default function CanvaGeminiMcpBridgePage() {
  const [status, setStatus] = useState<BridgeStatus>({
    geminiKey1Configured: false,
    geminiKey2Configured: false,
    canvaClientIdConfigured: false,
    canvaClientSecretConfigured: false,
    canvaOAuthConnected: false,
  });
  const [callbackUrl, setCallbackUrl] = useState<string>(
    'https://artiumlabs-web.vercel.app/api/canva/callback'
  );
  const [prompt, setPrompt] = useState<string>(
    'Crea en Canva una presentación titulada "Dossier Curatorial ArtiumLabs 2026 — Génesis de la Niebla"'
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [usedKeySlot, setUsedKeySlot] = useState<string | null>(null);
  const [mcpToolTriggered, setMcpToolTriggered] = useState<string | null>(null);
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [createdDesign, setCreatedDesign] = useState<{
    id: string;
    title: string;
    editUrl: string;
  } | null>(null);
  const [designsList, setDesignsList] = useState<
    { id: string; title?: string; urls?: { edit_url?: string } }[]
  >([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCallbackUrl(`${window.location.origin}/api/canva/callback`);
    }

    const checkBridge = async () => {
      try {
        const res = await fetch('/api/canva/mcp-bridge');
        const data = (await res.json()) as { ok: boolean; status?: BridgeStatus };
        if (data.ok && data.status) {
          setStatus(data.status);
        }
      } catch {
        // Silencioso
      }
    };
    void checkBridge();
  }, []);

  const handleCopyRedirectUri = async () => {
    try {
      await navigator.clipboard.writeText(callbackUrl);
      showToast('URL de redirección copiada. Pégala en Canva Developers -> Redirect URLs.');
    } catch {
      showToast(callbackUrl);
    }
  };

  const handleRunBridgeCommand = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsRunning(true);
    setCreatedDesign(null);
    setDesignsList([]);

    try {
      const res = await fetch('/api/canva/mcp-bridge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        usedKeySlot?: string;
        mcpToolTriggered?: string | null;
        assistantReply?: string;
        canvaDesign?: { id: string; title: string; editUrl: string };
        designsList?: { id: string; title?: string; urls?: { edit_url?: string } }[];
      };

      if (!res.ok || !data.ok) {
        showToast(data.error ?? 'Error al ejecutar el puente Gemini + Canva.');
      } else {
        setUsedKeySlot(data.usedKeySlot ?? null);
        setMcpToolTriggered(data.mcpToolTriggered ?? null);
        setAssistantReply(data.assistantReply ?? null);
        if (data.canvaDesign) setCreatedDesign(data.canvaDesign);
        if (data.designsList) setDesignsList(data.designsList);
      }
    } catch {
      showToast('Error de red al conectar con el puente.');
    } finally {
      setIsRunning(false);
    }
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
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="space-y-2">
            <Link
              href="/herramientas"
              className="inline-flex items-center gap-2 text-xs font-mono-tech text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al Atelier de Herramientas</span>
            </Link>
            <h1 className="text-3xl sm:text-5xl font-bold text-white">
              Puente{' '}
              <span className="font-serif-museum italic font-normal text-[#FFD000]">
                Google AI Studio (Gemini) ◄──► Canva MCP
              </span>
            </h1>
          </div>

          <a
            href="/api/canva/auth"
            className="artium-cta-flame px-6 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
          >
            <Key className="w-4 h-4" />
            <span>
              {status.canvaOAuthConnected
                ? '✓ Cuenta de Canva Conectada (Reconectar)'
                : '1. Conectar y Autorizar Mi Cuenta de Canva'}
            </span>
          </a>
        </div>

        {/* Estado de las 4 Claves en Vercel + URL de Redirección */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-5 border border-[#0055FF]/40">
            <h2 className="font-serif-museum italic text-2xl text-white">
              Diagnóstico de tus 4 Claves en Vercel
            </h2>

            <div className="space-y-2.5 text-xs">
              {[
                {
                  label: '1. GEMINI_API_KEY (Principal)',
                  ok: status.geminiKey1Configured,
                },
                {
                  label: '2. GEMINI_API_KEY_2 (Respaldo Failover)',
                  ok: status.geminiKey2Configured,
                },
                {
                  label: '3. CANVA_CLIENT_ID',
                  ok: status.canvaClientIdConfigured,
                },
                {
                  label: '4. CANVA_CLIENT_SECRET',
                  ok: status.canvaClientSecretConfigured,
                },
                {
                  label: '5. Sesión OAuth 2.0 PKCE de Canva',
                  ok: status.canvaOAuthConnected,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3.5 rounded-2xl bg-black/60 border border-white/10 flex items-center justify-between"
                >
                  <span className="font-mono-tech text-zinc-200">{item.label}</span>
                  {item.ok ? (
                    <span className="font-mono-tech text-[10px] text-[#00FF66] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> ACTIVA
                    </span>
                  ) : (
                    <span className="font-mono-tech text-[10px] text-[#FFD000] flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> PENDIENTE
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Caja para copiar el Redirect URI exacto para Canva Developers */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/15 space-y-2">
              <span className="font-mono-tech text-[10px] text-[#FFD000] block">
                PEGA ESTA DIRECCIÓN EN CANVA DEVELOPERS (REDIRECT URL):
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={callbackUrl}
                  className="flex-1 rounded-xl bg-black px-3 py-2 font-mono-tech text-[11px] text-[#00FF66] border border-white/10"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyRedirectUri()}
                  className="p-2.5 rounded-xl bg-[#0055FF] text-white hover:bg-[#FF5500]"
                  title="Copiar URL"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Consola de Orquestación Gemini + Canva MCP */}
          <div className="lg:col-span-7 gallery-glass rounded-[32px] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono-tech text-[10px] text-[#00FF66]">
                  ORQUESTADOR DE HERRAMIENTAS MCP (FUNCTION CALLING)
                </span>
                <h2 className="font-serif-museum italic text-3xl text-white mt-0.5">
                  Comandar Canva con Gemini AI
                </h2>
              </div>
              <Sparkles className="w-6 h-6 text-[#FFD000]" />
            </div>

            {/* Botones de órdenes rápidas */}
            <div className="flex flex-wrap gap-2">
              {[
                'Crea en Canva una presentación titulada "Catálogo ArtiumLabs 2026"',
                'Crea en Canva un documento llamado "Propuesta Muralismo B2B Cobán"',
                'Busca y lista todos mis diseños recientes en Canva',
                'Verifica qué cuenta de Canva tengo conectada',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="px-3.5 py-1.5 rounded-full text-[11px] bg-white/[0.05] hover:bg-[#0055FF]/30 border border-white/10 text-zinc-200"
                >
                  {sample}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleRunBridgeCommand(e)} className="space-y-4">
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Escribe qué quieres que Gemini haga en tu cuenta de Canva..."
                className="w-full rounded-2xl bg-black/70 border border-white/15 p-4 text-xs text-white"
              />

              <button
                type="submit"
                disabled={isRunning}
                className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                {isRunning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Gemini ejecutando herramienta MCP en Canva...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Ejecutar Orden en el Puente Gemini ➔ Canva</span>
                  </>
                )}
              </button>
            </form>

            {/* Respuesta del Puente */}
            {assistantReply && (
              <div className="p-5 rounded-2xl bg-black/70 border border-[#FFD000]/40 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 font-mono-tech text-[10px]">
                  <span className="text-[#00FF66]">LLAVE USADA: {usedKeySlot}</span>
                  {mcpToolTriggered && (
                    <span className="px-2.5 py-0.5 rounded bg-[#0055FF]/30 text-[#FFD000]">
                      MCP TOOL: {mcpToolTriggered}
                    </span>
                  )}
                </div>

                <p className="text-sm text-white leading-relaxed">{assistantReply}</p>

                {createdDesign && (
                  <div className="pt-2">
                    <a
                      href={createdDesign.editUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00FF66] text-black font-bold text-xs"
                    >
                      <Layers className="w-4 h-4" />
                      <span>Abrir “{createdDesign.title}” directamente en Canva</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {designsList.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {designsList.map((d) => (
                      <div
                        key={d.id}
                        className="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between"
                      >
                        <span className="text-white font-medium">
                          {d.title ?? `Diseño (${d.id})`}
                        </span>
                        {d.urls?.edit_url && (
                          <a
                            href={d.urls.edit_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono-tech text-[11px] text-[#FFD000] flex items-center gap-1 hover:underline"
                          >
                            <span>Editar en Canva</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
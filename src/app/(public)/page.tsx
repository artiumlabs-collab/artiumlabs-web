import { ThemeToggle } from "@/components/layout/ThemeToggle";

const TOKEN_SWATCHES = [
  {
    name: "background",
    token: "--background",
    utility: "bg-background",
    role: "60% Dominante",
    swatchClass: "bg-background border border-subtle",
  },
  {
    name: "surface",
    token: "--surface",
    utility: "bg-surface",
    role: "60% Superficie",
    swatchClass: "bg-surface border border-subtle",
  },
  {
    name: "border / subtle",
    token: "--border",
    utility: "border-subtle",
    role: "60% Borde óptico",
    swatchClass: "bg-surface border-2 border-subtle",
  },
  {
    name: "foreground",
    token: "--foreground",
    utility: "text-foreground",
    role: "60% Texto principal",
    swatchClass: "bg-foreground border border-subtle",
  },
  {
    name: "electric",
    token: "--electric",
    utility: "bg-electric / text-electric",
    role: "30% Atmósfera",
    swatchClass: "bg-electric",
  },
  {
    name: "flame",
    token: "--flame",
    utility: "bg-flame / text-flame",
    role: "10% Acento CTA",
    swatchClass: "bg-flame",
  },
  {
    name: "solar",
    token: "--solar",
    utility: "text-solar / border-solar",
    role: "10% Acento curatorial",
    swatchClass: "bg-solar",
  },
  {
    name: "solar-fill",
    token: "--solar-fill",
    utility: "bg-solar-fill",
    role: "10% Relleno (texto oscuro)",
    swatchClass: "bg-solar-fill",
  },
  {
    name: "nfc",
    token: "--nfc",
    utility: "text-nfc / bg-nfc",
    role: "10% Telemetría IDAR",
    swatchClass: "bg-nfc",
  },
  {
    name: "nfc-led",
    token: "--nfc-led",
    utility: "bg-nfc-led",
    role: "LED activo (borde oscuro)",
    swatchClass: "bg-nfc-led border-2 border-foreground",
  },
] as const;

export default function DesignTokensVerificationPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Orbes ambientales difusos (.orb-float) */}
      <div
        aria-hidden="true"
        className="orb-float pointer-events-none fixed -top-36 -left-24 z-0 h-96 w-96 rounded-full bg-electric/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="orb-float pointer-events-none fixed top-1/3 -right-32 z-0 h-80 w-80 rounded-full bg-flame/15 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Encabezado + ThemeToggle */}
        <header className="gallery-glass flex flex-col gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p className="font-mono-tech text-xs tracking-widest text-nfc uppercase">
              ArtiumLabs v3.1 · Oleada 0 · Verificación Temporal
            </p>
            <h1 className="font-serif-museum text-3xl font-semibold tracking-tight sm:text-4xl">
              Sistema de Diseño: Museo + Laboratorio
            </h1>
            <p className="max-w-2xl text-sm text-foreground/80">
              Validación de doble tema Obsidian Gallery / Porcelain Lab sin
              FOUC, tetrada tipográfica, cristal curatorial, animaciones Mixelab
              y motor de impresión Carta vertical.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-subtle bg-surface px-3 py-1.5 font-mono-tech text-xs">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-foreground bg-nfc-led"
              />
              IDAR LIVE
            </span>
            <ThemeToggle />
          </div>
        </header>

        {/* 1. Swatches de tokens */}
        <section aria-labelledby="section-tokens" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="section-tokens"
              className="font-neo-display text-lg font-bold tracking-wide uppercase"
            >
              1. Tokens Semánticos (60-30-10)
            </h2>
            <span className="font-mono-tech text-xs text-foreground/70">
              globals.css → @theme inline
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {TOKEN_SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="flex flex-col gap-2.5 rounded-xl border border-subtle bg-surface p-3"
              >
                <div
                  className={`h-14 w-full rounded-lg ${swatch.swatchClass}`}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-mono-tech text-xs font-bold text-foreground">
                    {swatch.name}
                  </p>
                  <p className="font-mono-tech text-[11px] text-foreground/70">
                    {swatch.token}
                  </p>
                  <p className="text-[11px] text-foreground/70">
                    {swatch.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Tetrada tipográfica */}
        <section aria-labelledby="section-typography" className="space-y-4">
          <h2
            id="section-typography"
            className="font-neo-display text-lg font-bold tracking-wide uppercase"
          >
            2. Sistema Tipográfico
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-subtle bg-surface p-5 space-y-2">
              <p className="font-mono-tech text-xs text-electric">
                font-sans · Manrope (300–700)
              </p>
              <p className="font-sans text-xl font-semibold">
                Legibilidad técnica en interfaces y fichas de obra.
              </p>
              <p className="font-sans text-sm font-light text-foreground/80">
                Peso 300 ligero · Peso 400 regular · Peso 700 negrita para
                acciones directas y precios transparentes.
              </p>
            </article>

            <article className="rounded-2xl border border-subtle bg-surface p-5 space-y-2">
              <p className="font-mono-tech text-xs text-solar">
                font-serif-museum · Playfair Display (400/600/700, italic)
              </p>
              <p className="font-serif-museum text-2xl font-semibold">
                Nocturno de Alta Verapaz
              </p>
              <p className="font-serif-museum text-base italic text-foreground/85">
                &ldquo;Cada pieza conserva la huella mineral de su taller y su
                cadena de custodia verificable.&rdquo;
              </p>
            </article>

            <article className="rounded-2xl border border-subtle bg-surface p-5 space-y-2">
              <p className="font-mono-tech text-xs text-flame">
                font-neo-display · Orbitron (500/700/800)
              </p>
              <p className="font-neo-display text-xl font-extrabold tracking-wider uppercase">
                PROTOCOLO IDAR 3.1
              </p>
              <p className="font-neo-display text-sm font-medium tracking-wide text-foreground/80">
                CERTIFICACIÓN PHYGITAL · 10% CRÉDITOS ARTIUM
              </p>
            </article>

            <article className="rounded-2xl border border-subtle bg-surface p-5 space-y-2">
              <p className="font-mono-tech text-xs text-nfc">
                font-mono-tech · Space Mono (400/700)
              </p>
              <p className="font-mono-tech text-lg font-bold">
                AR-2026-0101 · Q 1,450.00
              </p>
              <p className="font-mono-tech text-xs text-foreground/80">
                SHA-256 · 80 × 120 × 4 cm · 15 CRÉDITOS ARTIUM · NFC NTAG
              </p>
            </article>
          </div>
        </section>

        {/* 3. Cristal, Dock, CTA y Slider */}
        <section aria-labelledby="section-surfaces" className="space-y-4">
          <h2
            id="section-surfaces"
            className="font-neo-display text-lg font-bold tracking-wide uppercase"
          >
            3. Superficies, Dock, CTA y Controles
          </h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* .gallery-glass */}
            <div className="gallery-glass flex flex-col justify-between gap-4 rounded-2xl p-6">
              <div className="space-y-1.5">
                <span className="font-mono-tech text-xs text-electric">
                  .gallery-glass
                </span>
                <h3 className="font-serif-museum text-xl font-semibold">
                  Panel flotante curatorial
                </h3>
                <p className="text-sm text-foreground/80">
                  Desenfoque de 16px, borde superior iluminado y profundidad
                  óptica calibrada para Obsidian y Porcelain.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="artium-cta-flame cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric"
                >
                  Solicitar adquisición (.artium-cta-flame)
                </button>
              </div>
            </div>

            {/* .gallery-card-glass */}
            <div className="gallery-card-glass flex flex-col justify-between gap-4 rounded-2xl p-6">
              <div className="space-y-1.5">
                <span className="font-mono-tech text-xs text-flame">
                  .gallery-card-glass
                </span>
                <h3 className="font-serif-museum text-xl font-semibold">
                  Tarjeta con elevación en hover
                </h3>
                <p className="text-sm text-foreground/80">
                  Elevación suave de 4px con resplandor naranja/solar al pasar
                  el cursor y degradado de superficie adaptable.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="artium-precision-slider"
                  className="flex items-center justify-between font-mono-tech text-xs text-foreground/80"
                >
                  <span>Deslizador de precisión (.artium-slider)</span>
                  <span>65%</span>
                </label>
                <input
                  id="artium-precision-slider"
                  type="range"
                  min={0}
                  max={100}
                  defaultValue={65}
                  className="artium-slider w-full"
                />
              </div>
            </div>
          </div>

          {/* .neo-dock */}
          <div className="flex justify-center pt-2">
            <nav
              aria-label="Muestra de cápsula neo-dock"
              className="neo-dock inline-flex flex-wrap items-center justify-center gap-3 rounded-full px-5 py-2.5"
            >
              <span className="font-mono-tech text-xs text-nfc">.neo-dock</span>
              <span className="text-xs text-foreground/75">Arte</span>
              <span className="text-xs text-foreground/75">Artesanías</span>
              <span className="text-xs text-foreground/75">Productos</span>
              <span className="text-xs text-foreground/75">Academy</span>
              <ThemeToggle />
            </nav>
          </div>
        </section>

        {/* 4. Animaciones Mixelab */}
        <section aria-labelledby="section-mixelab" className="space-y-4">
          <h2
            id="section-mixelab"
            className="font-neo-display text-lg font-bold tracking-wide uppercase"
          >
            4. Animaciones Mixelab (.wave-motion y .bubble-1…4)
          </h2>

          <div className="gallery-glass flex flex-col items-center gap-6 rounded-2xl p-6 sm:flex-row">
            <div className="relative h-36 w-36 shrink-0 overflow-hidden rounded-2xl border border-subtle bg-background">
              <svg
                viewBox="0 0 144 144"
                className="h-full w-full"
                role="img"
                aria-label="Muestra animada de onda líquida y burbujas Mixelab"
              >
                <g className="wave-motion text-electric">
                  <path
                    d="M0 84 Q 36 72, 72 84 T 144 84 T 216 84 L 216 144 L 0 144 Z"
                    fill="currentColor"
                    fillOpacity="0.45"
                  />
                </g>
                <circle
                  cx="36"
                  cy="112"
                  r="5"
                  className="bubble-1 text-solar-fill"
                  fill="currentColor"
                />
                <circle
                  cx="68"
                  cy="118"
                  r="4"
                  className="bubble-2 text-flame"
                  fill="currentColor"
                />
                <circle
                  cx="96"
                  cy="114"
                  r="6"
                  className="bubble-3 text-nfc"
                  fill="currentColor"
                />
                <circle
                  cx="116"
                  cy="120"
                  r="3.5"
                  className="bubble-4 text-solar-fill"
                  fill="currentColor"
                />
              </svg>
            </div>

            <div className="space-y-2 text-sm text-foreground/85">
              <p className="font-mono-tech text-xs text-solar">
                @keyframes liquidWave · @keyframes bubbleRise
              </p>
              <p>
                Respeta automáticamente{" "}
                <code className="font-mono-tech text-xs">
                  prefers-reduced-motion: reduce
                </code>{" "}
                desactivando ondas, burbujas, orbes y transiciones decorativas.
              </p>
              <p className="text-xs text-foreground/70">
                En vista previa de impresión (@media print), la página se adapta
                a Carta vertical con fondo blanco puro, tinta oscura y sin ruido
                ni sombras.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

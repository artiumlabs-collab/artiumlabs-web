import Image from "next/image";
import { ECOSYSTEM_PILLARS, HOME_HERO_MEDIA } from "./home-pillars";

const HERO_IMAGE_SIZES =
  "(max-width: 768px) 100vw, (max-width: 1280px) 92vw, 1152px";

export function HeroCover() {
  return (
    <section
      id="inicio"
      aria-labelledby="home-hero-title"
      className="home-snap-section flex min-h-[82svh] flex-col justify-center py-4 sm:min-h-[86svh] sm:py-6"
    >
      <div className="home-cover-stage group relative flex min-h-[78svh] flex-col justify-between overflow-hidden rounded-[2rem] p-4 sm:min-h-[82svh] sm:p-7 lg:p-10">
        {/* Fotografía protagonista LCP (única imagen con priority en la portada) */}
        <Image
          src={HOME_HERO_MEDIA.src}
          alt={HOME_HERO_MEDIA.alt}
          fill
          priority
          sizes={HERO_IMAGE_SIZES}
          className="home-cover-media object-cover object-center"
        />

        {/* Velo atmosférico calibrado por tema (Obsidian / Porcelain) */}
        <div
          aria-hidden="true"
          className="home-hero-scrim pointer-events-none absolute inset-0"
        />

        {/* Franja superior de telemetría curatorial */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          <span className="gallery-glass home-floating-panel inline-flex items-center gap-2 rounded-full px-3.5 py-2 font-mono-tech text-[11px] tracking-widest text-nfc-text uppercase sm:text-xs">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full border border-foreground bg-nfc-led"
            />
            Cobán · Alta Verapaz · Guatemala
          </span>

          <span className="gallery-glass home-floating-panel inline-flex items-center gap-2 rounded-full px-3.5 py-2 font-mono-tech text-[11px] tracking-wider text-foreground/90 uppercase sm:text-xs">
            <span>Museo + Laboratorio</span>
            <span
              aria-hidden="true"
              className="hidden text-foreground/45 sm:inline"
            >
              /
            </span>
            <span className="hidden sm:inline">
              {HOME_HERO_MEDIA.coordinates}
            </span>
          </span>
        </div>

        {/* Composición editorial flotante en equilibrio simétrico */}
        <div className="relative z-10 mt-10 grid gap-5 lg:mt-16 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:gap-7">
          <div className="gallery-glass home-floating-panel rounded-3xl p-6 sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-4">
              <p className="font-nasalization text-sm tracking-[0.26em] text-foreground uppercase">
                Artiumlabs
              </p>
              <span className="font-mono-tech text-[11px] tracking-widest text-flame-text uppercase">
                Portada Curatorial · v3.1
              </span>
            </div>

            <h1
              id="home-hero-title"
              className="mt-5 font-serif-museum text-3xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]"
            >
              Arte, oficio y laboratorio tecnológico en un mismo ecosistema.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-foreground/85 sm:text-base lg:text-lg">
              Espacio híbrido creativo-tecnológico dedicado al arte phygital, la
              formación especializada y el desarrollo de experiencias para
              instituciones y coleccionistas.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#pilar-arte"
                className="artium-cta-flame inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none"
              >
                <span>Recorrer los cuatro pilares</span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                >
                  <path
                    d="M10 4v12m0 0-4.5-4.5M10 16l4.5-4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <a
                href="#principios"
                className="lab-instrument-btn inline-flex min-h-11 items-center justify-center rounded-full px-5 py-3 font-mono-tech text-xs tracking-wider text-foreground uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              >
                Principios v3.1
              </a>
            </div>
          </div>

          {/* Índice flotante de los 4 pilares (navegación interna sin 404) */}
          <aside
            aria-label="Índice de pilares del ecosistema"
            className="gallery-glass home-floating-panel rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-subtle pb-3">
              <p className="whitespace-nowrap font-mono-tech text-[11px] tracking-widest text-nfc-text uppercase">
                01 — 04 · Pilares
              </p>
              <span className="whitespace-nowrap font-mono-tech text-[11px] tracking-wider text-foreground/75 uppercase">
                Ecosistema
              </span>
            </div>

            <ol className="mt-3 flex flex-col gap-1.5">
              {ECOSYSTEM_PILLARS.map((pillar) => (
                <li key={pillar.id}>
                  <a
                    href={`#${pillar.anchorId}`}
                    className="group/item flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-transparent px-3 py-2 transition-colors duration-200 hover:border-electric/45 hover:bg-surface/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                  >
                    <span className="flex min-w-0 items-baseline gap-3">
                      <span className="font-mono-tech text-xs tracking-widest text-flame-text">
                        {pillar.index}
                      </span>
                      <span className="truncate font-serif-museum text-base font-semibold text-foreground">
                        {pillar.title}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono-tech text-[11px] tracking-wider text-foreground/75 uppercase">
                      {pillar.tag}
                    </span>
                  </a>
                </li>
              ))}
            </ol>

            <p className="mt-3 border-t border-subtle pt-3 font-mono-tech text-[11px] leading-relaxed text-foreground/75">
              {HOME_HERO_MEDIA.caption}
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}

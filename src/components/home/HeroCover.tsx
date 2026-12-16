import Image from "next/image";
import { HOME_HERO_MEDIA } from "./home-pillars";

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
        {/* Fotografía protagonista LCP con respiración cinematográfica lenta */}
        <Image
          src={HOME_HERO_MEDIA.src}
          alt={HOME_HERO_MEDIA.alt}
          fill
          priority
          sizes={HERO_IMAGE_SIZES}
          className="home-hero-breathe object-cover object-center"
        />

        {/* Velo atmosférico ligero que deja respirar el 55–65% superior y derecho de la fotografía */}
        <div
          aria-hidden="true"
          className="home-hero-scrim pointer-events-none absolute inset-0"
        />

        {/* Franja superior sobria */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          <span className="home-telemetry-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] tracking-widest text-nfc-text uppercase sm:text-xs">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full border border-foreground bg-nfc-led"
            />
            Cobán · Alta Verapaz · Guatemala
          </span>

          <span className="home-telemetry-pill inline-flex items-center rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] tracking-wider text-foreground/90 uppercase sm:text-xs">
            Museo + Laboratorio
          </span>
        </div>

        {/* Bloque editorial compacto anclado abajo a la izquierda, liberando la fotografía */}
        <div className="relative z-10 mt-16 flex flex-col gap-4 sm:mt-24 lg:mt-32 lg:flex-row lg:items-end lg:justify-between">
          <div
            data-optical-card
            className="gallery-glass home-floating-panel home-optical-card w-full max-w-xl rounded-3xl p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3.5">
              <p className="font-nasalization text-sm tracking-[0.26em] text-foreground uppercase">
                Artiumlabs
              </p>
              <span className="font-mono-tech text-[11px] tracking-widest text-flame-text uppercase">
                Edición curatorial
              </span>
            </div>

            <h1
              id="home-hero-title"
              className="mt-4 font-serif-museum text-3xl leading-[1.06] font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.9rem]"
            >
              Arte, oficio y laboratorio tecnológico en un mismo ecosistema.
            </h1>

            <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-foreground/85 sm:text-base">
              Arte phygital, formación creativa y experiencias diseñadas desde
              Alta Verapaz para coleccionistas e instituciones.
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
                Manifiesto del estudio
              </a>
            </div>
          </div>

          <p className="home-telemetry-pill hidden self-end rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] tracking-wider text-foreground/85 uppercase lg:inline-flex">
            {HOME_HERO_MEDIA.coordinates}
          </p>
        </div>
      </div>
    </section>
  );
}

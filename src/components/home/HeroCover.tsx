import Image from "next/image";
import { HOME_HERO_MEDIA } from "./home-pillars";

const HERO_IMAGE_SIZES =
  "(max-width: 768px) 100vw, (max-width: 1280px) 92vw, 1152px";

export function HeroCover() {
  return (
    <section
      id="inicio"
      aria-labelledby="home-hero-title"
      className="home-snap-section pt-3 pb-6 sm:pt-4 sm:pb-8 lg:py-6"
    >
      <div className="relative grid grid-cols-1">
        {/* Escenario fotográfico protagonista (hero.webp de Alta Verapaz, LCP priority) */}
        <div className="home-cover-stage group relative col-start-1 row-start-1 aspect-[4/3] w-full overflow-hidden rounded-[1.75rem] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[72svh] lg:rounded-[2rem]">
          <Image
            src={HOME_HERO_MEDIA.src}
            alt={HOME_HERO_MEDIA.alt}
            fill
            priority
            sizes={HERO_IMAGE_SIZES}
            className="home-hero-breathe object-cover object-center"
          />

          <div
            aria-hidden="true"
            className="home-hero-scrim pointer-events-none absolute inset-0"
          />

          {/* Franja superior sobria sobre la fotografía */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-6 lg:p-10">
            <span className="home-telemetry-pill inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono-tech text-xs tracking-wide text-nfc-text uppercase sm:px-3.5 sm:py-1.5 sm:tracking-wider">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full border border-foreground bg-nfc-led"
              />
              Cobán · Alta Verapaz · Guatemala
            </span>

            <span className="home-telemetry-pill hidden items-center rounded-full px-3.5 py-1.5 font-mono-tech text-xs tracking-wider text-foreground/90 uppercase sm:inline-flex">
              Museo + Laboratorio
            </span>
          </div>

          <p className="home-telemetry-pill pointer-events-none absolute right-10 bottom-10 z-10 hidden rounded-full px-3.5 py-1.5 font-mono-tech text-xs tracking-wider text-foreground/90 uppercase lg:inline-flex">
            {HOME_HERO_MEDIA.coordinates}
          </p>
        </div>

        {/* Bloque editorial: debajo con solape corto en móvil (hero.webp visible arriba) y flotante en escritorio */}
        <div className="relative z-20 col-start-1 row-start-2 -mt-5 px-1 sm:-mt-7 sm:px-4 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:self-end lg:px-10 lg:pt-28 lg:pb-10">
          <div
            data-optical-card
            className="gallery-glass home-floating-panel home-optical-card w-full max-w-xl rounded-3xl p-5 sm:p-7 lg:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3">
              <p className="font-nasalization text-sm tracking-[0.26em] text-foreground uppercase">
                Artiumlabs
              </p>
              <span className="font-mono-tech text-xs tracking-wider text-flame-text uppercase">
                Estudio phygital
              </span>
            </div>

            <h1
              id="home-hero-title"
              className="mt-4 font-serif-museum text-2xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]"
            >
              Arte, oficio y laboratorio tecnológico en un mismo ecosistema.
            </h1>

            <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-foreground/85 sm:text-base">
              Desde Alta Verapaz preparamos un espacio de arte phygital,
              formación creativa y curaduría para coleccionistas e
              instituciones.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">
              <a
                href="#pilar-arte"
                className="artium-cta-flame inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none sm:px-6"
              >
                <span>Explorar las cuatro salas</span>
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
                Principios del estudio
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

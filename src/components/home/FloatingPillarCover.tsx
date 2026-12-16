import Image from "next/image";
import type { HomePillar } from "./home-pillars";

const PILLAR_IMAGE_SIZES =
  "(max-width: 768px) 100vw, (max-width: 1280px) 62vw, 720px";

interface FloatingPillarCoverProps {
  pillar: HomePillar;
  reverse?: boolean;
}

export function FloatingPillarCover({
  pillar,
  reverse = false,
}: FloatingPillarCoverProps) {
  const titleId = `pillar-title-${pillar.id}`;

  return (
    <section
      id={pillar.anchorId}
      aria-labelledby={titleId}
      className="home-snap-section flex min-h-[82svh] flex-col justify-center py-6 sm:min-h-[88svh] sm:py-10"
    >
      <article
        data-pillar={pillar.id}
        className="group relative grid grid-cols-1 items-center lg:grid-cols-12"
      >
        {/* Fotografía protagonista en gran formato (relación equilibrada sin recortes bruscos) */}
        <div
          className={[
            "home-cover-stage relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] sm:aspect-[16/11] lg:row-start-1 lg:aspect-[10/9]",
            reverse ? "lg:col-span-7 lg:col-start-6" : "lg:col-span-7 lg:col-start-1",
          ].join(" ")}
        >
          <Image
            src={pillar.image.src}
            alt={pillar.image.alt}
            fill
            sizes={PILLAR_IMAGE_SIZES}
            className={`home-cover-media object-cover ${pillar.image.objectPositionClass}`}
          />

          <div
            aria-hidden="true"
            className="home-photo-vignette pointer-events-none absolute inset-0"
          />

          {/* Placa museográfica flotante sobre la esquina superior de la fotografía */}
          <div
            className={[
              "pointer-events-none absolute top-4 z-10 flex items-center gap-2 sm:top-5",
              reverse ? "right-4 sm:right-5" : "left-4 sm:left-5",
            ].join(" ")}
          >
            <span className="gallery-glass home-floating-panel inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] tracking-widest text-foreground uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-flame"
              />
              {pillar.image.plateLabel}
            </span>
          </div>
        </div>

        {/* Panel editorial flotante (.gallery-glass + .gallery-card-glass) superpuesto al borde óptico */}
        <div
          className={[
            "gallery-glass gallery-card-glass home-floating-panel relative z-20 -mt-10 mx-2 flex flex-col justify-between gap-6 rounded-3xl p-6 sm:-mt-14 sm:mx-6 sm:p-8 lg:row-start-1 lg:mx-0 lg:mt-0 lg:p-10",
            reverse
              ? "lg:col-span-6 lg:col-start-1"
              : "lg:col-span-6 lg:col-start-7",
          ].join(" ")}
        >
          {/* Cabecera técnica: índice 01/04 + estado de montaje */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-4">
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-widest text-flame-text uppercase">
              <span>
                {pillar.index} / {pillar.total}
              </span>
              <span aria-hidden="true" className="text-foreground/40">
                ·
              </span>
              <span className="text-foreground/85">{pillar.tag}</span>
            </span>

            <span className="inline-flex items-center gap-2 rounded-full border border-subtle bg-surface/85 px-3 py-1 font-mono-tech text-[11px] tracking-wider text-nfc-text uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full border border-foreground bg-nfc-led"
              />
              {pillar.statusLabel}
            </span>
          </div>

          {/* Cuerpo editorial */}
          <div className="space-y-3.5">
            <h2
              id={titleId}
              className="font-serif-museum text-3xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]"
            >
              {pillar.title}
            </h2>

            <p className="font-mono-tech text-xs tracking-wide text-foreground/80 sm:text-[13px]">
              {pillar.subtitle}
            </p>

            <p className="text-sm leading-relaxed text-foreground/85 sm:text-base">
              {pillar.description}
            </p>

            <ul className="flex flex-wrap gap-2 pt-1">
              {pillar.highlights.map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-subtle bg-background/55 px-3 py-1 font-mono-tech text-[11px] tracking-wide text-foreground/85"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* CTAs siempre visibles, operables por teclado y sin rutas 404 */}
          <div className="space-y-3 border-t border-subtle pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={pillar.primaryCta.href}
                className="artium-cta-flame inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none"
              >
                <span>{pillar.primaryCta.label}</span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                >
                  <path
                    d="M4.5 10h11m0 0-4-4m4 4-4 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>

              <a
                href={pillar.secondaryCta.href}
                className="lab-instrument-btn inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2.5 font-mono-tech text-xs tracking-wider text-foreground uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              >
                {pillar.secondaryCta.label}
              </a>
            </div>

            <p className="font-mono-tech text-[11px] tracking-wide text-foreground/75">
              Artiumlabs · Registro curatorial {pillar.index} de {pillar.total}
            </p>
          </div>
        </div>
      </article>
    </section>
  );
}

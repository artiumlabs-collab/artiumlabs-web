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
      data-reveal-section
      aria-labelledby={titleId}
      className="home-snap-section flex min-h-[82svh] flex-col justify-center py-6 sm:min-h-[88svh] sm:py-10"
    >
      <article
        data-pillar={pillar.id}
        className="group relative grid grid-cols-1 items-center lg:grid-cols-12"
      >
        {/* Fotografía protagonista en gran formato */}
        <div
          data-reveal-layer="media"
          className={[
            "home-cover-stage relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] sm:aspect-[16/11] lg:row-start-1 lg:aspect-[10/9]",
            reverse
              ? "lg:col-span-7 lg:col-start-6"
              : "lg:col-span-7 lg:col-start-1",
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

          {/* Placa museográfica discreta */}
          <div
            className={[
              "pointer-events-none absolute top-4 z-10 flex items-center sm:top-5",
              reverse ? "right-4 sm:right-5" : "left-4 sm:left-5",
            ].join(" ")}
          >
            <span className="home-telemetry-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] tracking-widest text-foreground uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-flame"
              />
              {pillar.image.plateLabel}
            </span>
          </div>
        </div>

        {/* Tarjeta flotante editorial en cristal óptico calibrado */}
        <div
          data-reveal-layer="panel"
          data-optical-card
          className={[
            "gallery-glass gallery-card-glass home-floating-panel home-optical-card relative z-20 -mt-10 mx-2 flex flex-col gap-5 rounded-3xl p-6 sm:-mt-14 sm:mx-6 sm:p-8 lg:row-start-1 lg:mx-0 lg:mt-0 lg:p-9",
            reverse
              ? "lg:col-span-6 lg:col-start-1"
              : "lg:col-span-6 lg:col-start-7",
          ].join(" ")}
        >
          {/* Cabecera técnica ligera */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-subtle pb-4">
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-widest text-flame-text uppercase">
              <span>
                {pillar.index} / {pillar.total}
              </span>
              <span aria-hidden="true" className="text-foreground/40">
                ·
              </span>
              <span className="text-foreground/85">{pillar.tag}</span>
            </span>

            <span className="home-telemetry-pill inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono-tech text-[11px] tracking-wider text-nfc-text uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full border border-foreground bg-nfc-led"
              />
              {pillar.statusLabel}
            </span>
          </div>

          {/* Título protagonista y síntesis concisa */}
          <div className="space-y-3">
            <h2
              id={titleId}
              className="font-serif-museum text-3xl leading-[1.06] font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.85rem]"
            >
              {pillar.title}
            </h2>

            <p className="text-sm leading-relaxed text-foreground/85 sm:text-base">
              {pillar.description}
            </p>
          </div>

          {/* Máximo 2 datos técnicos limpios */}
          <dl className="grid grid-cols-1 gap-2 border-y border-subtle py-3.5 sm:grid-cols-2 sm:gap-4">
            {pillar.specs.map((spec, idx) => (
              <div key={spec} className="flex items-center gap-2.5">
                <dt className="sr-only">{`Especificación ${idx + 1}`}</dt>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-electric/80"
                />
                <dd className="font-mono-tech text-[11px] tracking-wide text-foreground/85">
                  {spec}
                </dd>
              </div>
            ))}
          </dl>

          {/* Control editorial tipo instrumento (reserva .artium-cta-flame solo para el Hero) */}
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <a
              href={pillar.nextAction.href}
              className="lab-instrument-btn inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full px-5 py-2.5 font-mono-tech text-xs tracking-wider text-foreground uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
            >
              <span>{pillar.nextAction.label}</span>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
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

            {pillar.secondaryAction ? (
              <a
                href={pillar.secondaryAction.href}
                className="inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2.5 font-mono-tech text-xs tracking-wider text-foreground/80 uppercase transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              >
                {pillar.secondaryAction.label}
              </a>
            ) : null}
          </div>
        </div>
      </article>
    </section>
  );
}

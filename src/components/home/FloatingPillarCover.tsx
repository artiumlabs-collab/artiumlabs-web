import Image from "next/image";
import type { HomePillar } from "./home-pillars";

const PILLAR_IMAGE_SIZES =
  "(max-width: 768px) 100vw, (max-width: 1280px) 62vw, 720px";

interface FloatingPillarCoverProps {
  pillar: HomePillar;
}

function RoomCanvas({
  pillar,
  className,
}: {
  pillar: HomePillar;
  className: string;
}) {
  return (
    <div
      data-reveal-layer="media"
      aria-hidden={pillar.image ? undefined : "true"}
      className={[
        "home-cover-stage home-room-canvas",
        `home-room-canvas--${pillar.id}`,
        "relative w-full overflow-hidden rounded-[1.75rem] lg:rounded-[2rem]",
        className,
      ].join(" ")}
    >
      {pillar.image ? (
        <>
          <Image
            src={pillar.image.src}
            alt={pillar.image.alt}
            fill
            sizes={PILLAR_IMAGE_SIZES}
            className={`home-cover-media object-cover ${pillar.image.objectPositionClass ?? "object-center"}`}
          />
          <div
            aria-hidden="true"
            className="home-photo-vignette pointer-events-none absolute inset-0"
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="home-room-architecture pointer-events-none absolute inset-0"
        />
      )}
    </div>
  );
}

function IdarCartela({
  pillar,
  titleId,
  className,
}: {
  pillar: HomePillar;
  titleId: string;
  className?: string;
}) {
  return (
    <div
      data-reveal-layer="panel"
      data-optical-card
      data-idar-cartela={pillar.id}
      className={[
        "gallery-glass home-floating-panel home-optical-card idar-cartela",
        `idar-cartela--${pillar.id}`,
        "relative z-20 flex flex-col gap-4 rounded-3xl p-5 sm:p-7 lg:p-8",
        className ?? "",
      ].join(" ")}
    >
      {/* Cabecera arquitectónica de Cartela de Museo IDAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-tech text-xs tracking-wider uppercase">
          <span className="font-bold text-flame-text">{pillar.roomCode}</span>
          <span aria-hidden="true" className="text-foreground/40">
            ·
          </span>
          <span className="text-foreground/80">{pillar.discipline}</span>
        </div>

        <span className="home-telemetry-pill inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono-tech text-xs tracking-wider text-nfc-text uppercase">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full border border-foreground bg-nfc-led"
          />
          {pillar.statusLabel}
        </span>
      </div>

      {/* Título y frase editorial concisa */}
      <div className="space-y-2.5">
        <h2
          id={titleId}
          className="font-serif-museum text-3xl leading-[1.06] font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem]"
        >
          {pillar.title}
        </h2>

        <p className="max-w-prose text-sm leading-relaxed text-foreground/85 sm:text-base">
          {pillar.description}
        </p>
      </div>
    </div>
  );
}

export function FloatingPillarCover({ pillar }: FloatingPillarCoverProps) {
  const titleId = `pillar-title-${pillar.id}`;

  return (
    <section
      id={pillar.anchorId}
      data-reveal-section
      aria-labelledby={titleId}
      className="home-snap-section scroll-mt-28 py-4 sm:py-6 lg:py-7"
    >
      {pillar.layoutVariant === "gallery-wide" ? (
        /* Sala 01 · Arte — Gran lienzo panorámico con Cartela IDAR anclada abajo a la derecha */
        <article
          data-pillar={pillar.id}
          data-layout={pillar.layoutVariant}
          className="group relative grid grid-cols-1 items-end gap-0 lg:grid-cols-12"
        >
          <RoomCanvas
            pillar={pillar}
            className="aspect-[16/9] sm:aspect-[2/1] lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:aspect-auto lg:min-h-[24rem]"
          />
          <IdarCartela
            pillar={pillar}
            titleId={titleId}
            className="-mt-6 mx-1 sm:-mt-8 sm:mx-4 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mt-0 lg:mb-6"
          />
        </article>
      ) : null}

      {pillar.layoutVariant === "architectural-split" ? (
        /* Sala 02 · Empresas — Monolito editorial a la izquierda junto a alzado arquitectónico limpio */
        <article
          data-pillar={pillar.id}
          data-layout={pillar.layoutVariant}
          className="group relative grid grid-cols-1 items-stretch gap-3.5 sm:gap-5 lg:grid-cols-12"
        >
          <IdarCartela
            pillar={pillar}
            titleId={titleId}
            className="order-2 justify-center lg:order-1 lg:col-span-5"
          />
          <RoomCanvas
            pillar={pillar}
            className="order-1 aspect-[16/9] sm:aspect-[21/10] lg:order-2 lg:col-span-7 lg:aspect-auto lg:min-h-[21rem]"
          />
        </article>
      ) : null}

      {pillar.layoutVariant === "lab-offset" ? (
        /* Sala 03 · Productos — Resonancia NFC desplazada con Cartela IDAR suspendida arriba a la derecha */
        <article
          data-pillar={pillar.id}
          data-layout={pillar.layoutVariant}
          className="group relative grid grid-cols-1 items-start gap-0 lg:grid-cols-12"
        >
          <RoomCanvas
            pillar={pillar}
            className="aspect-[16/9] sm:aspect-[2/1] lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:aspect-auto lg:min-h-[22rem]"
          />
          <IdarCartela
            pillar={pillar}
            titleId={titleId}
            className="-mt-6 mx-1 sm:-mt-8 sm:mx-4 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:mx-0 lg:mt-8"
          />
        </article>
      ) : null}

      {pillar.layoutVariant === "atelier-frame" ? (
        /* Sala 04 · Academy — Friso horizontal amplio de taller con Cartela IDAR en receso izquierdo */
        <article
          data-pillar={pillar.id}
          data-layout={pillar.layoutVariant}
          className="group relative grid grid-cols-1"
        >
          <RoomCanvas
            pillar={pillar}
            className="col-start-1 row-start-1 aspect-[16/9] sm:aspect-[21/9] lg:aspect-auto lg:min-h-[21rem]"
          />
          <div className="relative z-20 col-start-1 row-start-2 -mt-6 px-1 sm:-mt-8 sm:px-4 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:self-center lg:p-8">
            <IdarCartela
              pillar={pillar}
              titleId={titleId}
              className="lg:max-w-lg"
            />
          </div>
        </article>
      ) : null}
    </section>
  );
}

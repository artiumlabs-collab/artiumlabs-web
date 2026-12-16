import { FloatingPillarCover } from "@/components/home/FloatingPillarCover";
import { HeroCover } from "@/components/home/HeroCover";
import { HomeMotionStage } from "@/components/home/HomeMotionStage";
import {
  ECOSYSTEM_PILLARS,
  STUDIO_PRINCIPLES,
} from "@/components/home/home-pillars";

export default function HomePage() {
  return (
    <div className="relative overflow-x-clip">
      {/* Atmósfera ambiental viva en 3 capas calibradas (Obsidian y Porcelain) */}
      <div
        aria-hidden="true"
        className="home-orb-electric pointer-events-none fixed -top-36 -left-24 z-0 h-[28rem] w-[28rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        className="home-orb-flame pointer-events-none fixed top-1/3 -right-32 z-0 h-[24rem] w-[24rem] rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        className="home-orb-nfc pointer-events-none fixed bottom-8 left-1/4 z-0 h-[22rem] w-[22rem] rounded-full blur-3xl"
      />

      <HomeMotionStage>
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
          {/* Apertura monumental (LCP con fotografía propia hero.webp) */}
          <HeroCover />

          {/* Cuatro salas editoriales con Cartela de Museo IDAR y ritmo asimétrico */}
          <div
            id="pilares"
            data-slot="pillar-covers"
            className="mt-2 flex flex-col gap-3 sm:mt-4 sm:gap-5"
          >
            {ECOSYSTEM_PILLARS.map((pillar) => (
              <FloatingPillarCover key={pillar.id} pillar={pillar} />
            ))}
          </div>

          {/* Manifiesto y principios del estudio (redacción legal SAT/IDAR intacta) */}
          <section
            id="principios"
            aria-labelledby="section-principios-title"
            className="mt-8 scroll-mt-28 space-y-6 border-t border-subtle pt-10 sm:mt-12 sm:pt-14"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="font-mono-tech text-xs tracking-widest text-nfc-text uppercase">
                  Manifiesto del estudio
                </p>
                <h2
                  id="section-principios-title"
                  className="font-neo-display text-lg font-bold tracking-wide text-foreground uppercase sm:text-xl"
                >
                  Principios curatoriales y de trazabilidad
                </h2>
              </div>

              <a
                href="#inicio"
                className="lab-instrument-btn inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 font-mono-tech text-xs tracking-wider text-foreground uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              >
                Volver a la portada
              </a>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STUDIO_PRINCIPLES.map((item) => (
                <article
                  key={item.code}
                  data-optical-card
                  className="gallery-card-glass home-optical-card relative rounded-2xl p-5 sm:p-6"
                >
                  <p className="font-mono-tech text-xs tracking-widest text-flame-text uppercase">
                    {item.code}
                  </p>
                  <h3 className="mt-2 font-serif-museum text-xl font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </HomeMotionStage>
    </div>
  );
}

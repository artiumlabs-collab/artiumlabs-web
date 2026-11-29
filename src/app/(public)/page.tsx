const ECOSYSTEM_PILLARS = [
  {
    index: "01",
    id: "arte",
    title: "Arte",
    subtitle: "Galería curatorial, artesanías y trazabilidad IDAR",
    description:
      "Obras originales y piezas de oficio con ficha verificable, cadena de custodia y certificación física-digital mediante QR y chip NFC.",
    tag: "Phygital Art",
  },
  {
    index: "02",
    id: "empresas",
    title: "Empresas",
    subtitle: "Soluciones creativas y tecnología aplicada",
    description:
      "Proyectos curatoriales, instalaciones interactivas y experiencias digitales diseñadas para instituciones y organizaciones.",
    tag: "Enterprise",
  },
  {
    index: "03",
    id: "productos",
    title: "Productos",
    subtitle: "Kits NFC, ediciones propias y equipamiento",
    description:
      "Instrumentos de certificación física, objetos de estudio y ediciones propias de Artiumlabs con respaldo directo.",
    tag: "Estudio",
  },
  {
    index: "04",
    id: "academy",
    title: "Academy",
    subtitle: "Formación creativa y laboratorio experimental",
    description:
      "Cursos, talleres prácticos y herramientas creativas para artistas, artesanos y creadores contemporáneos.",
    tag: "EdTech",
  },
] as const;

const STUDIO_PRINCIPLES = [
  {
    code: "IDAR",
    title: "Autenticidad verificable",
    detail:
      "Certificación física-digital con código único y trazabilidad pública para cada obra registrada.",
  },
  {
    code: "60 · 30 · 10",
    title: "Curaduría Obsidian & Porcelain",
    detail:
      "Doble atmósfera calibrada a contraste WCAG AA para contemplar obra con precisión de laboratorio.",
  },
  {
    code: "SAT · GT",
    title: "Operación directa y transparente",
    detail:
      "Servicio de certificación IDAR y transferencia de titularidad sobre acuerdos directos entre partes.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="relative overflow-x-clip">
      {/* Orbes ambientales difusos (.orb-float) */}
      <div
        aria-hidden="true"
        className="orb-float pointer-events-none fixed -top-36 -left-24 z-0 h-96 w-96 rounded-full bg-electric/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="orb-float pointer-events-none fixed top-1/3 -right-32 z-0 h-80 w-80 rounded-full bg-flame/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-16 px-4 pt-8 pb-16 sm:gap-20 sm:px-6 sm:pt-12 sm:pb-24 lg:px-8">
        {/* Portada editorial base v3.1 */}
        <section
          id="inicio"
          aria-labelledby="home-hero-title"
          className="gallery-glass rounded-3xl p-6 sm:p-10 md:p-14"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-5">
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-widest text-nfc-text uppercase">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full border border-foreground bg-nfc-led"
              />
              Cobán · Alta Verapaz · Guatemala
            </span>
            <span className="font-mono-tech text-xs tracking-wider text-foreground/75 uppercase">
              Museo + Laboratorio
            </span>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div className="space-y-5">
              <p className="font-nasalization text-sm tracking-[0.26em] text-electric uppercase">
                Artiumlabs
              </p>
              <h1
                id="home-hero-title"
                className="font-serif-museum text-4xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
              >
                Arte, oficio y laboratorio tecnológico en un mismo ecosistema.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-foreground/80 sm:text-lg">
                Espacio híbrido creativo-tecnológico dedicado al arte phygital,
                la formación especializada y el desarrollo de experiencias para
                instituciones y coleccionistas.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#pilares"
                  className="artium-cta-flame inline-flex min-h-11 items-center justify-center rounded-full px-6 py-3 text-sm font-bold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none"
                >
                  Recorrer los cuatro pilares
                </a>
                <a
                  href="#principios"
                  className="lab-instrument-btn inline-flex min-h-11 items-center justify-center rounded-full px-5 py-3 font-mono-tech text-xs tracking-wider text-foreground uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                >
                  Arquitectura v3.1
                </a>
              </div>
            </div>

            <aside
              aria-label="Resumen institucional"
              className="rounded-2xl border border-subtle bg-surface/65 p-5"
            >
              <p className="font-mono-tech text-xs tracking-widest text-foreground/75 uppercase">
                Ecosistema activo
              </p>
              <p className="mt-2 font-serif-museum text-xl font-semibold text-foreground">
                Phygital Art, EdTech &amp; Enterprise
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                Base editorial preparada para las portadas curatoriales de
                colección, taller y laboratorio.
              </p>
            </aside>
          </div>
        </section>

        {/* Estructura preparada para Issue 3: portadas tipo tarjetas flotantes */}
        <section
          id="pilares"
          data-slot="pillar-covers"
          aria-labelledby="section-pilares-title"
          className="space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-subtle pb-4">
            <div className="space-y-1.5">
              <p className="font-mono-tech text-xs tracking-widest text-electric uppercase">
                01 — 04 · Pilares del ecosistema
              </p>
              <h2
                id="section-pilares-title"
                className="font-serif-museum text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
              >
                Cuatro puertas de entrada al estudio
              </h2>
            </div>
            <p className="font-mono-tech text-xs tracking-wider text-foreground/75 uppercase">
              Portadas curatoriales · Base v3.1
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {ECOSYSTEM_PILLARS.map((pillar) => (
              <article
                key={pillar.id}
                data-pillar={pillar.id}
                className="gallery-card-glass flex min-h-64 flex-col justify-between gap-6 rounded-3xl p-6 sm:p-8"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-tech text-xs tracking-widest text-electric uppercase">
                    {pillar.index} · {pillar.tag}
                  </span>
                  <span className="rounded-full border border-subtle bg-surface/75 px-3 py-1 font-mono-tech text-[11px] tracking-wider text-foreground/75 uppercase">
                    En montaje
                  </span>
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-serif-museum text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {pillar.title}
                  </h3>
                  <p className="font-mono-tech text-xs tracking-wide text-foreground/75">
                    {pillar.subtitle}
                  </p>
                  <p className="text-sm leading-relaxed text-foreground/80">
                    {pillar.description}
                  </p>
                </div>

                <div
                  aria-hidden="true"
                  className="h-px w-full bg-subtle"
                />
              </article>
            ))}
          </div>
        </section>

        {/* Principios del laboratorio */}
        <section
          id="principios"
          aria-labelledby="section-principios-title"
          className="space-y-6"
        >
          <div className="space-y-1.5">
            <p className="font-mono-tech text-xs tracking-widest text-nfc-text uppercase">
              Estándares de plataforma
            </p>
            <h2
              id="section-principios-title"
              className="font-neo-display text-lg font-bold tracking-wide text-foreground uppercase sm:text-xl"
            >
              Principios editoriales y de trazabilidad
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {STUDIO_PRINCIPLES.map((item) => (
              <article
                key={item.code}
                className="rounded-2xl border border-subtle bg-surface/80 p-5 sm:p-6"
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
    </div>
  );
}

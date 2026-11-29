import Link from "next/link";

const UPCOMING_SECTIONS = [
  "Comunidad",
  "Blog",
  "Planes y privacidad",
] as const;

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="colofon"
      aria-label="Colofón institucional"
      className="relative z-10 w-full px-4 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-12 lg:px-8 print:hidden"
    >
      <div className="mx-auto max-w-6xl border-t border-subtle pt-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <Link
              href="/"
              aria-label="Artiumlabs — Volver a la portada"
              className="group inline-flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-flame ring-2 ring-electric/35 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:transform-none"
              />
              <span className="font-nasalization text-base font-normal tracking-wider uppercase transition-colors duration-200 group-hover:text-electric motion-reduce:transition-none">
                Artiumlabs
              </span>
            </Link>

            <p className="font-serif-museum text-sm text-foreground/80">
              Ecosistema híbrido creativo-tecnológico · Phygital Art, EdTech
              &amp; Enterprise.
            </p>
            <p className="font-mono-tech text-xs tracking-wide text-foreground/75">
              Cobán, Alta Verapaz, Guatemala
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <nav
              aria-label="Enlaces del colofón"
              className="flex flex-wrap items-center gap-2"
            >
              <Link
                href="/"
                className="inline-flex min-h-11 items-center rounded-full border border-subtle bg-surface/65 px-4 py-2 font-mono-tech text-xs tracking-wider text-foreground/85 uppercase transition-colors duration-200 hover:border-electric/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              >
                Portada
              </Link>
              <a
                href="#top"
                className="inline-flex min-h-11 items-center rounded-full border border-subtle bg-surface/65 px-4 py-2 font-mono-tech text-xs tracking-wider text-foreground/85 uppercase transition-colors duration-200 hover:border-electric/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              >
                Volver arriba
              </a>
            </nav>

            <p className="font-mono-tech text-[11px] tracking-wide text-foreground/75">
              Próximamente: {UPCOMING_SECTIONS.join(" · ")}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-subtle bg-surface/55 px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="font-mono-tech text-[11px] tracking-widest text-nfc-text uppercase">
            Aviso institucional y transparencia
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-foreground/80">
            Artiumlabs factura exclusivamente productos y servicios propios,
            incluyendo el Servicio de certificación IDAR y transferencia de
            titularidad. Los Créditos Artium son saldo prepagado de consumo
            exclusivo dentro de artiumlabs.lat; no son transferibles entre
            usuarios ni reembolsables en efectivo, y no constituyen dinero
            electrónico ni saldo retirable.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-subtle pt-4 font-mono-tech text-xs text-foreground/75 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear}{" "}
            <span className="font-nasalization tracking-wider uppercase text-foreground">
              Artiumlabs
            </span>{" "}
            · Cobán, Alta Verapaz, Guatemala
          </p>
          <p className="tracking-wider">www.artiumlabs.lat</p>
        </div>
      </div>
    </footer>
  );
}

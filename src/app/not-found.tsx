import Link from "next/link";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      {/* Orbes ambientales difusos */}
      <div
        aria-hidden="true"
        className="orb-float pointer-events-none fixed -top-32 -left-24 z-0 h-80 w-80 rounded-full bg-electric/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="orb-float pointer-events-none fixed right-0 bottom-0 z-0 h-72 w-72 translate-x-1/3 translate-y-1/3 rounded-full bg-flame/15 blur-3xl"
      />

      {/* Cápsula curatorial superior con marca y control de tema */}
      <header className="relative z-20 w-full px-3 pt-3 sm:px-6 sm:pt-4 print:hidden">
        <div className="mx-auto max-w-4xl">
          <div className="neo-dock flex items-center justify-between gap-3 rounded-full px-4 py-2 sm:px-5 sm:py-2.5">
            <Link
              href="/"
              aria-label="Artiumlabs — Volver a la portada"
              className="group inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-full px-1.5 text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-flame ring-2 ring-electric/35 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:transform-none"
              />
              <span className="truncate font-nasalization text-base font-normal tracking-wider uppercase transition-colors duration-200 group-hover:text-electric motion-reduce:transition-none sm:text-lg">
                Artiumlabs
              </span>
            </Link>

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Sala curatorial 404 */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <section
          aria-labelledby="not-found-title"
          className="gallery-glass w-full rounded-3xl p-6 sm:p-10 md:p-12"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-5">
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-widest text-nfc uppercase">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full border border-foreground bg-nfc-led"
              />
              Error 404 · Ruta fuera de catálogo
            </span>
            <span className="font-mono-tech text-xs tracking-wider text-foreground/75 uppercase">
              Cobán · Alta Verapaz
            </span>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-[auto_1fr] md:items-start">
            <div className="flex flex-col items-start gap-2">
              <p
                aria-hidden="true"
                className="font-neo-display text-5xl leading-none font-extrabold tracking-tight text-electric sm:text-6xl"
              >
                404
              </p>
              <span className="font-nasalization text-xs tracking-[0.26em] text-foreground/75 uppercase">
                Artiumlabs
              </span>
            </div>

            <div className="space-y-4">
              <h1
                id="not-found-title"
                className="font-serif-museum text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-4xl"
              >
                Esta sala aún está en montaje curatorial.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-foreground/80 sm:text-base">
                La dirección solicitada no existe o corresponde a un módulo del
                ecosistema Artiumlabs que se habilitará en las próximas oleadas.
                Puedes regresar a la portada principal para continuar tu
                recorrido.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Link
                  href="/"
                  className="artium-cta-flame inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none"
                >
                  Volver a la portada
                </Link>

                <span className="inline-flex min-h-11 items-center rounded-full border border-subtle bg-surface/60 px-4 py-2 font-mono-tech text-xs text-foreground/80">
                  Destino verificado: /
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4 print:hidden">
      <div className="relative mx-auto max-w-6xl">
        <div className="relative flex items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-5 sm:py-2.5">
          {/* Capa de vidrio esmerilado hermana (evita anidar backdrop-filter sobre MobileMenu) */}
          <div
            aria-hidden="true"
            className="neo-dock pointer-events-none absolute inset-0 rounded-full"
          />

          <Link
            href="/"
            aria-label="ARTIUMLABS — Inicio"
            className="group relative z-10 inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-full px-1.5 text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
          >
            <span
              aria-hidden="true"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-background/80 shadow-inner transition-all duration-300 group-hover:border-electric/75 group-hover:shadow-[0_0_18px_-2px_var(--electric-glow)] motion-reduce:transition-none"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-electric/65 transition-all duration-300 group-hover:rotate-45 group-hover:text-electric motion-reduce:transition-none motion-reduce:transform-none"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.35}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="8.5" />
                <path
                  d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute h-2 w-2 rounded-full bg-flame ring-2 ring-flame/30 transition-transform duration-300 group-hover:scale-115 motion-reduce:transition-none motion-reduce:transform-none" />
            </span>
            <span
              aria-hidden="true"
              className="flex flex-col items-center justify-center gap-[3px] font-nasalization leading-none uppercase"
            >
              <span className="text-lg font-normal tracking-wider text-foreground transition-colors duration-200 group-hover:text-electric motion-reduce:transition-none sm:text-xl">
                ARTIUM
              </span>
              <span className="text-[10px] font-normal tracking-[0.34em] text-foreground/80 transition-colors duration-200 group-hover:text-flame-text motion-reduce:transition-none sm:text-[11px]">
                -LABS-
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navegación principal"
            className="relative z-10 hidden md:block"
          >
            <NavLinks />
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="relative z-10">
              <ThemeToggle />
            </div>
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}

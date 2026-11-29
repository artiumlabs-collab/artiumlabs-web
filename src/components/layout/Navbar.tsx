import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4 print:hidden">
      <div className="relative mx-auto max-w-6xl">
        <div className="relative flex items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-5 sm:py-2.5">
          {/* Capa de cristal esmerilado hermana (evita anidar backdrop-filter sobre MobileMenu) */}
          <div
            aria-hidden="true"
            className="neo-dock pointer-events-none absolute inset-0 rounded-full"
          />

          <Link
            href="/"
            className="group relative z-10 inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-full px-1.5 text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
          >
            <span
              aria-hidden="true"
              className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-background/85 shadow-inner transition-all duration-300 group-hover:border-electric/65 group-hover:shadow-[0_0_14px_-2px_var(--electric-glow)] motion-reduce:transition-none"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-electric/45 transition-colors duration-300 group-hover:border-electric motion-reduce:transition-none">
                <span className="h-2 w-2 rounded-full bg-flame ring-2 ring-flame/25 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:transform-none" />
              </span>
            </span>
            <span className="truncate font-neo-display text-[15px] font-semibold tracking-[0.14em] text-foreground transition-colors duration-200 group-hover:text-electric motion-reduce:transition-none sm:text-base">
              Artiumlabs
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

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { NAV_ITEMS } from "./nav-items";

function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileMenu() {
  const pathname = usePathname();
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const previousPathnameRef = useRef(pathname);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setIsOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  // Cierra el menú al cambiar de ruta.
  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      previousPathnameRef.current = pathname;
      setIsOpen(false);
    }
  }, [pathname]);

  // Cierra con tecla Escape y clic fuera del contenedor.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        containerRef.current &&
        !containerRef.current.contains(target)
      ) {
        const isInteractiveTarget =
          target instanceof Element &&
          Boolean(
            target.closest(
              'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          );
        closeMenu(!isInteractiveTarget);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen, closeMenu]);

  const handleToggle = () => {
    if (isOpen) {
      closeMenu(true);
    } else {
      setIsOpen(true);
    }
  };

  return (
    <div ref={containerRef} className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={
          isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"
        }
        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-subtle bg-surface text-foreground transition-colors hover:border-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
      >
        {isOpen ? (
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12" />
            <path d="M18 6L6 18" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h16" />
          </svg>
        )}
      </button>

      {isOpen ? (
        <div
          id={menuId}
          className="gallery-glass absolute inset-x-0 top-full z-50 mt-2.5 rounded-2xl p-2.5"
        >
          <nav aria-label="Navegación móvil">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item, index) => {
                const active = isActiveRoute(pathname, item.href);
                const indexLabel = String(index + 1).padStart(2, "0");

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setIsOpen(false)}
                      className={
                        active
                          ? "flex min-h-11 items-center justify-between rounded-xl border border-electric/45 bg-electric/12 px-3.5 py-3 text-sm font-medium text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                          : "flex min-h-11 items-center justify-between rounded-xl border border-transparent px-3.5 py-3 text-sm font-medium text-foreground/85 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                      }
                    >
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="font-mono-tech text-xs text-foreground/65"
                        >
                          {indexLabel}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-electric"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      ) : null}
    </div>
  );
}

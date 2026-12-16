"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { NAV_ITEMS } from "./nav-items";

function isActiveRoute(
  pathname: string,
  href: string,
  activeHash: string,
): boolean {
  if (href.startsWith("/#")) {
    return pathname === "/" && activeHash === href.slice(1);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function scrollToHomeAnchor(href: string) {
  if (!href.startsWith("/#")) return;
  const targetId = href.slice(2);
  const target = document.getElementById(targetId);
  if (target) {
    target.scrollIntoView();
  }
}

export function MobileMenu() {
  const pathname = usePathname();
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const previousPathnameRef = useRef(pathname);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setIsOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  // Sincroniza el hash activo y cierra el menú cuando cambia el ancla en /.
  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash);
      setIsOpen(false);
    };

    setActiveHash(window.location.hash);
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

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
        className="lab-instrument-btn relative z-10 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground transition-all duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none"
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
          className="gallery-glass mobile-menu-enter absolute inset-x-0 top-full z-50 mt-2.5 rounded-2xl p-3"
        >
          <div
            aria-hidden="true"
            className="mb-2 flex items-center justify-between border-b border-subtle px-2 pb-2 font-mono-tech text-xs tracking-widest text-foreground/75 uppercase"
          >
            <span>Navegación</span>
            <span>{String(NAV_ITEMS.length).padStart(2, "0")}</span>
          </div>
          <nav aria-label="Navegación móvil">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item, index) => {
                const active = isActiveRoute(pathname, item.href, activeHash);
                const indexLabel = String(index + 1).padStart(2, "0");

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "location" : undefined}
                      onClick={() => {
                        setIsOpen(false);
                        if (item.href.startsWith("/#")) {
                          setActiveHash(item.href.slice(1));
                          if (pathname === "/") {
                            scrollToHomeAnchor(item.href);
                          }
                        }
                      }}
                      className={
                        active
                          ? "nav-pill-active flex min-h-11 items-center justify-between rounded-xl border px-3.5 py-3 font-serif-museum text-base font-semibold tracking-wide text-foreground transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                          : "group flex min-h-11 items-center justify-between rounded-xl border border-transparent px-3.5 py-3 font-serif-museum text-base font-medium tracking-wide text-foreground/85 transition-all duration-200 hover:border-electric/30 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                      }
                    >
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={
                            active
                              ? "font-mono-tech text-xs text-flame-text"
                              : "font-mono-tech text-xs text-foreground/75 transition-colors duration-200 group-hover:text-flame-text motion-reduce:transition-none"
                          }
                        >
                          {indexLabel}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-flame ring-2 ring-electric/40"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-flame/0 transition-colors duration-200 group-hover:bg-flame/80 motion-reduce:transition-none"
                        />
                      )}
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

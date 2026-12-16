"use client";

import { useEffect, useRef, useState } from "react";
import { HOME_RAIL_ROOMS } from "./home-pillars";

interface HomeMotionStageProps {
  children: React.ReactNode;
}

export function HomeMotionStage({ children }: HomeMotionStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeRoomId, setActiveRoomId] = useState<string>("inicio");

  // 1. Entrada coreografiada por capas (IntersectionObserver, desactivada en reduced-motion)
  useEffect(() => {
    const root = stageRef.current;
    if (!root) return;

    const sections = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal-section]"),
    );
    if (sections.length === 0) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      for (const section of sections) {
        section.dataset.revealed = "true";
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = "true";
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -5% 0px" },
    );

    const foldLimit = window.innerHeight * 0.92;
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top < foldLimit) {
        section.dataset.revealed = "true";
      } else {
        section.dataset.revealReady = "true";
        observer.observe(section);
      }
    }

    return () => observer.disconnect();
  }, []);

  // 2. Riel lateral de salas: detectar sala activa en pantalla
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const targets = HOME_RAIL_ROOMS.map((room) =>
      document.getElementById(room.id),
    ).filter((el): el is HTMLElement => el !== null);

    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveRoomId(visible[0].target.id);
        }
      },
      { threshold: [0.25, 0.55], rootMargin: "-25% 0px -45% 0px" },
    );

    for (const target of targets) {
      observer.observe(target);
    }

    return () => observer.disconnect();
  }, []);

  // 3. Luz óptica reactiva al cursor solo en puntero fino (requestAnimationFrame)
  useEffect(() => {
    const root = stageRef.current;
    if (!root) return;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!finePointer || reducedMotion) return;

    let rafId = 0;
    let activeCard: HTMLElement | null = null;
    let latestEvent: PointerEvent | null = null;

    const applyOpticalCoords = () => {
      rafId = 0;
      const event = latestEvent;
      if (!event) return;

      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-optical-card]")
          : null;

      if (activeCard && activeCard !== target) {
        delete activeCard.dataset.opticalActive;
        activeCard = null;
      }

      if (!target) return;

      const rect = target.getBoundingClientRect();
      const x = Math.round(event.clientX - rect.left);
      const y = Math.round(event.clientY - rect.top);
      target.style.setProperty("--mouse-x", `${x}px`);
      target.style.setProperty("--mouse-y", `${y}px`);
      target.dataset.opticalActive = "true";
      activeCard = target;
    };

    const handlePointerMove = (event: PointerEvent) => {
      latestEvent = event;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(applyOpticalCoords);
      }
    };

    const handlePointerLeave = () => {
      latestEvent = null;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (activeCard) {
        delete activeCard.dataset.opticalActive;
        activeCard = null;
      }
    };

    root.addEventListener("pointermove", handlePointerMove, { passive: true });
    root.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      if (activeCard) {
        delete activeCard.dataset.opticalActive;
      }
    };
  }, []);

  return (
    <div ref={stageRef} className="relative">
      {children}

      {/* Riel lateral minimalista de salas (solo escritorio xl+) */}
      <nav
        aria-label="Recorrido por salas"
        className="gallery-glass home-floating-panel fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-full px-1 py-2 xl:flex print:hidden"
      >
        {HOME_RAIL_ROOMS.map((room) => {
          const isActive = activeRoomId === room.id;
          return (
            <a
              key={room.id}
              href={room.href}
              aria-label={`${room.code} · ${room.label}`}
              aria-current={isActive ? "location" : undefined}
              title={`${room.code} · ${room.label}`}
              className={
                isActive
                  ? "group relative flex h-9 w-9 flex-col items-center justify-center gap-1 rounded-full bg-surface/90 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                  : "group relative flex h-9 w-9 flex-col items-center justify-center gap-1 rounded-full transition-colors duration-200 hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              }
            >
              <span
                aria-hidden="true"
                className={
                  isActive
                    ? "h-2 w-2 rounded-full border border-foreground bg-nfc-led transition-transform duration-200 motion-reduce:transition-none"
                    : "h-1.5 w-1.5 rounded-full bg-foreground/35 transition-colors duration-200 group-hover:bg-foreground/75 motion-reduce:transition-none"
                }
              />
              <span
                aria-hidden="true"
                className={
                  isActive
                    ? "font-mono-tech text-[9px] leading-none tracking-wider text-nfc-text"
                    : "font-mono-tech text-[9px] leading-none tracking-wider text-foreground/65 group-hover:text-foreground"
                }
              >
                {room.code}
              </span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}

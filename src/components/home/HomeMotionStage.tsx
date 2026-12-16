"use client";

import { useEffect, useRef } from "react";

interface HomeMotionStageProps {
  children: React.ReactNode;
}

export function HomeMotionStage({ children }: HomeMotionStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);

  // 1. Entrada suave por capas (IntersectionObserver, desactivada en reduced-motion)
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

  // 2. Luz óptica reactiva al cursor solo en puntero fino (requestAnimationFrame)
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
    </div>
  );
}

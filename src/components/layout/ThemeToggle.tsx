"use client";

import { useEffect, useState } from "react";

type ArtiumTheme = "obsidian" | "porcelain";

const THEME_STORAGE_KEY = "artium-theme";
const THEME_CHANGE_EVENT = "artium-theme-change";

function readDocumentTheme(): ArtiumTheme {
  return document.documentElement.dataset.theme === "porcelain"
    ? "porcelain"
    : "obsidian";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ArtiumTheme | null>(null);

  useEffect(() => {
    const syncTheme = () => setTheme(readDocumentTheme());
    syncTheme();
    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
  }, []);

  const handleToggle = () => {
    const current = theme ?? readDocumentTheme();
    const next: ArtiumTheme = current === "porcelain" ? "obsidian" : "porcelain";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignorar errores de almacenamiento (modo privado o cuotas bloqueadas)
    }
    setTheme(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  const isPorcelain = theme === "porcelain";
  const label =
    theme === null
      ? "Tema"
      : isPorcelain
        ? "Porcelain"
        : "Obsidian";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Alternar tema visual"
      aria-pressed={isPorcelain}
      className="lab-instrument-btn group inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full px-2.5 font-mono-tech text-xs tracking-wider text-foreground transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none sm:px-3.5"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-electric/35 bg-background/90 shadow-inner transition-colors duration-200 group-hover:border-electric motion-reduce:transition-none"
      >
        <span
          className={
            isPorcelain
              ? "h-2.5 w-2.5 rounded-full bg-flame ring-2 ring-flame/30 transition-all duration-200 motion-reduce:transition-none"
              : "h-2.5 w-2.5 rounded-full bg-solar-fill ring-2 ring-flame/30 transition-all duration-200 motion-reduce:transition-none"
          }
        />
      </span>
      <span className="hidden text-foreground/90 transition-colors duration-200 group-hover:text-foreground motion-reduce:transition-none sm:inline">
        {label}
      </span>
    </button>
  );
}

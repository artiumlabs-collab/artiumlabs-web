"use client";

import { useEffect, useState } from "react";

type ArtiumTheme = "obsidian" | "porcelain";

const THEME_STORAGE_KEY = "artium-theme";

function readDocumentTheme(): ArtiumTheme {
  return document.documentElement.dataset.theme === "porcelain"
    ? "porcelain"
    : "obsidian";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ArtiumTheme | null>(null);

  useEffect(() => {
    setTheme(readDocumentTheme());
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
  };

  const isPorcelain = theme === "porcelain";
  const label =
    theme === null
      ? "Cambiar tema"
      : isPorcelain
        ? "Porcelain Lab"
        : "Obsidian Gallery";
  const ariaLabel =
    theme === null
      ? "Alternar tema visual entre Obsidian Gallery y Porcelain Lab"
      : isPorcelain
        ? "Cambiar a modo oscuro Obsidian Gallery"
        : "Cambiar a modo claro Porcelain Lab";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isPorcelain}
      aria-label={ariaLabel}
      className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-subtle bg-surface px-4 py-2 font-mono-tech text-xs tracking-wider text-foreground transition-colors hover:border-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric"
    >
      <span
        aria-hidden="true"
        className="inline-block h-2.5 w-2.5 rounded-full border border-foreground/40 bg-solar-fill"
      />
      <span>{label}</span>
    </button>
  );
}

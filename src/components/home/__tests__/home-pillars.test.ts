import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import {
  ECOSYSTEM_PILLARS,
  HOME_HERO_MEDIA,
  STUDIO_PRINCIPLES,
} from "../home-pillars";

const REPO_ROOT = resolve(
  fileURLToPath(new URL("../../../../", import.meta.url)),
);
const GLOBALS_CSS_PATH = resolve(REPO_ROOT, "src/app/globals.css");
const HOME_SOURCE_FILES = [
  "src/app/(public)/page.tsx",
  "src/components/home/home-pillars.ts",
  "src/components/home/HeroCover.tsx",
  "src/components/home/FloatingPillarCover.tsx",
  "src/components/home/HomeMotionStage.tsx",
] as const;

const MAX_WEBP_BYTES = 350 * 1024;
const FORBIDDEN_404_ROUTES = new Set([
  "/arte",
  "/empresas",
  "/productos",
  "/academy",
]);
const REMOVED_PLACEHOLDER_IMAGES = [
  "arte.webp",
  "empresas.webp",
  "productos.webp",
  "academy.webp",
] as const;
const FORBIDDEN_PUBLIC_JARGON = /Oleada|60\s*[·-]\s*30\s*[·-]\s*10|WCAG\s*AA|v3\.1/i;

function stripCodeComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

describe("home-pillars — autenticidad visual, cero 404, lenguaje curatorial y reglas CSS", () => {
  it("define las 4 salas con Cartela IDAR diferenciada, estado Próximamente y campo opcional image", () => {
    assert.equal(ECOSYSTEM_PILLARS.length, 4);
    assert.deepEqual(
      ECOSYSTEM_PILLARS.map((pillar) => `${pillar.index}:${pillar.id}`),
      ["01:arte", "02:empresas", "03:productos", "04:academy"],
    );

    const uniqueLayouts = new Set(
      ECOSYSTEM_PILLARS.map((pillar) => pillar.layoutVariant),
    );
    assert.equal(
      uniqueLayouts.size,
      4,
      "Cada sala debe tener una composición diferenciada sin repetir el mismo molde",
    );

    for (const pillar of ECOSYSTEM_PILLARS) {
      assert.equal(pillar.statusLabel, "Próximamente");
      assert.match(pillar.roomCode, /^IDAR · 0[1-4]$/);
      assert.equal(
        pillar.image,
        undefined,
        `La sala ${pillar.id} debe usar composición CSS hasta conectar fotografía propia real`,
      );
      assert.doesNotMatch(
        `${pillar.title} ${pillar.discipline} ${pillar.description} ${pillar.statusLabel}`,
        FORBIDDEN_PUBLIC_JARGON,
      );
    }
  });

  it("conserva únicamente hero.webp (< 350 KB) y confirma que ninguno de los 4 .webp eliminados existe", () => {
    assert.equal(HOME_HERO_MEDIA.src, "/images/home/hero.webp");

    const heroDiskPath = resolve(
      REPO_ROOT,
      "public",
      HOME_HERO_MEDIA.src.slice(1),
    );
    assert.ok(existsSync(heroDiskPath), `Falta hero.webp en ${heroDiskPath}`);

    const { size } = statSync(heroDiskPath);
    assert.ok(
      size > 0 && size <= MAX_WEBP_BYTES,
      `hero.webp pesa ${size} bytes (esperado <= ${MAX_WEBP_BYTES})`,
    );

    for (const removedFile of REMOVED_PLACEHOLDER_IMAGES) {
      const removedPath = resolve(REPO_ROOT, "public/images/home", removedFile);
      assert.equal(
        existsSync(removedPath),
        false,
        `La imagen ajena ${removedFile} debe permanecer eliminada`,
      );
    }
  });

  it("garantiza que NAV_ITEMS no apunte a rutas 404 y apunte a los anclas reales /#pilar-*", () => {
    assert.equal(NAV_ITEMS.length, 4);

    const validAnchors = new Set(
      ECOSYSTEM_PILLARS.map((pillar) => `/#${pillar.anchorId}`),
    );

    for (const item of NAV_ITEMS) {
      assert.equal(
        FORBIDDEN_404_ROUTES.has(item.href),
        false,
        `NAV_ITEMS "${item.label}" no debe apuntar a una ruta 404: ${item.href}`,
      );
      assert.ok(
        validAnchors.has(item.href),
        `NAV_ITEMS "${item.label}" debe apuntar a un ancla válida de portada: ${item.href}`,
      );
    }
  });

  it("elimina jerga interna (Oleada, 60 · 30 · 10, WCAG AA, v3.1) en textos visibles de la portada y conserva la redacción legal SAT/IDAR", () => {
    const principleText = STUDIO_PRINCIPLES.map(
      (item) => `${item.code} ${item.title} ${item.detail}`,
    ).join(" ");

    assert.doesNotMatch(principleText, FORBIDDEN_PUBLIC_JARGON);
    assert.match(
      principleText,
      /Servicio de certificación IDAR y transferencia de titularidad/,
    );

    for (const relPath of HOME_SOURCE_FILES) {
      const source = stripCodeComments(
        readFileSync(resolve(REPO_ROOT, relPath), "utf8"),
      );
      assert.doesNotMatch(
        source,
        FORBIDDEN_PUBLIC_JARGON,
        `Jerga interna detectada en ${relPath}`,
      );
      assert.doesNotMatch(
        source,
        /text-\[(?:[0-9]|1[01])px\]/,
        `Tamaño de texto menor a 12px detectado en ${relPath}`,
      );
      assert.doesNotMatch(
        source,
        /#[0-9a-fA-F]{3,8}\b/,
        `Color hexadecimal suelto detectado en ${relPath}`,
      );
      assert.doesNotMatch(
        source,
        /(?<![\w-])text-(?:solar|nfc|flame|electric)(?![\w-])/,
        `Token de texto sin calibre WCAG AA detectado en ${relPath}`,
      );
    }
  });

  it("configura scroll-snap-type: y proximity (nunca mandatory) y lo desactiva en prefers-reduced-motion", () => {
    const css = readFileSync(GLOBALS_CSS_PATH, "utf8");
    assert.match(css, /scroll-snap-type:\s*y\s+proximity\s*;/);
    assert.doesNotMatch(css, /scroll-snap-type:[^;]*mandatory/);
    assert.match(css, /scroll-padding-top:\s*[^;]+;/);
    assert.match(
      css,
      /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*scroll-snap-type:\s*none\s*;/,
    );
  });

  it("usa exclusivamente var(--glass-blur) en todas las declaraciones blur() de globals.css (AGENTS §4.3)", () => {
    const css = readFileSync(GLOBALS_CSS_PATH, "utf8");
    const blurMatches = [...css.matchAll(/blur\((var\([^)]+\)|[^)]+)\)/g)].map(
      (m) => m[1].trim(),
    );
    assert.ok(
      blurMatches.length > 0,
      "Debe haber usos de blur(var(--glass-blur))",
    );
    for (const arg of blurMatches) {
      assert.equal(
        arg,
        "var(--glass-blur)",
        `Valor blur() fuera de estándar detectado en globals.css: blur(${arg})`,
      );
    }
  });
});

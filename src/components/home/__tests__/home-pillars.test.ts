import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  ECOSYSTEM_PILLARS,
  HOME_HERO_MEDIA,
  HOME_RAIL_ROOMS,
  STUDIO_PRINCIPLES,
} from "../home-pillars";

const REPO_ROOT = resolve(
  fileURLToPath(new URL("../../../../", import.meta.url)),
);
const GLOBALS_CSS_PATH = resolve(REPO_ROOT, "src/app/globals.css");
const MAX_WEBP_BYTES = 350 * 1024;
const FORBIDDEN_404_ROUTES = ["/arte", "/empresas", "/productos", "/academy"];

describe("home-pillars — portadas flotantes, imágenes WebP y enlaces sin 404", () => {
  it("define los 4 pilares en orden curatorial 01–04 con textos alt editoriales y sin jerga v3.1", () => {
    assert.equal(ECOSYSTEM_PILLARS.length, 4);
    assert.deepEqual(
      ECOSYSTEM_PILLARS.map((pillar) => `${pillar.index}:${pillar.id}`),
      ["01:arte", "02:empresas", "03:productos", "04:academy"],
    );

    for (const pillar of ECOSYSTEM_PILLARS) {
      assert.ok(
        pillar.image.alt.length >= 40,
        `El alt editorial de ${pillar.id} debe ser descriptivo`,
      );
      assert.match(pillar.statusLabel, /En montaje/i);
      assert.equal(pillar.specs.length, 2);
      assert.doesNotMatch(
        `${pillar.title} ${pillar.description} ${pillar.statusLabel} ${pillar.nextAction.label}`,
        /v3\.1/i,
      );
    }

    assert.deepEqual(
      HOME_RAIL_ROOMS.map((room) => room.href),
      [
        "#inicio",
        "#pilar-arte",
        "#pilar-empresas",
        "#pilar-productos",
        "#pilar-academy",
      ],
    );
  });

  it("sirve todas las imágenes locales en formato .webp optimizado (< 350 KB) dentro de public/images/home", () => {
    const assets = [
      HOME_HERO_MEDIA.src,
      ...ECOSYSTEM_PILLARS.map((pillar) => pillar.image.src),
    ];

    for (const publicPath of assets) {
      assert.ok(
        publicPath.startsWith("/images/home/") && publicPath.endsWith(".webp"),
        `Ruta de imagen no optimizada o externa: ${publicPath}`,
      );

      const diskPath = resolve(REPO_ROOT, "public", publicPath.slice(1));
      assert.ok(
        existsSync(diskPath),
        `Falta archivo optimizado en disco: ${diskPath}`,
      );

      const { size } = statSync(diskPath);
      assert.ok(
        size > 0 && size <= MAX_WEBP_BYTES,
        `${publicPath} pesa ${size} bytes (esperado <= ${MAX_WEBP_BYTES})`,
      );
    }
  });

  it("evita enlaces a rutas 404 en montaje y usa anclas internas válidas dentro de /", () => {
    const validTargets = new Set([
      "#inicio",
      "#pilares",
      "#principios",
      ...ECOSYSTEM_PILLARS.map((pillar) => `#${pillar.anchorId}`),
    ]);

    for (const pillar of ECOSYSTEM_PILLARS) {
      const actions = [
        pillar.nextAction,
        ...(pillar.secondaryAction ? [pillar.secondaryAction] : []),
      ];

      for (const action of actions) {
        assert.ok(
          !FORBIDDEN_404_ROUTES.includes(action.href),
          `CTA "${action.label}" apunta a ruta 404 en Oleada 0: ${action.href}`,
        );
        assert.ok(
          validTargets.has(action.href),
          `CTA "${action.label}" apunta a un ancla inexistente: ${action.href}`,
        );
      }
    }
  });

  it("conserva intacta la redacción legal SAT/IDAR en los principios institucionales", () => {
    const satPrinciple = STUDIO_PRINCIPLES.find(
      (item) => item.code === "SAT · GT",
    );
    assert.ok(satPrinciple, "Debe conservar el principio SAT · GT");
    assert.match(
      satPrinciple.detail,
      /Servicio de certificación IDAR y transferencia de titularidad/,
    );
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
    assert.ok(blurMatches.length > 0, "Debe haber usos de blur(var(--glass-blur))");
    for (const arg of blurMatches) {
      assert.equal(
        arg,
        "var(--glass-blur)",
        `Valor blur() fuera de estándar detectado en globals.css: blur(${arg})`,
      );
    }
  });
});

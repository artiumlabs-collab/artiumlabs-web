import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const GLOBALS_CSS_PATH = fileURLToPath(
  new URL("../globals.css", import.meta.url),
);

const WCAG_AA_NORMAL_TEXT = 4.5;
const PORCELAIN_ACCENT_SAFETY_FLOOR = 4.8;
const WCAG_21_SRGB_THRESHOLD = 0.04045;

type CssBlockMap = Map<string, Map<string, string>>;

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function parseCustomProperties(blockBody: string): Map<string, string> {
  const declarations = new Map<string, string>();
  const propPattern = /(--[a-zA-Z0-9-_]+)\s*:\s*([^;]+);/g;

  for (const match of blockBody.matchAll(propPattern)) {
    const name = match[1]?.trim();
    const value = match[2]?.trim();
    if (name && value) {
      declarations.set(name, value);
    }
  }

  return declarations;
}

/**
 * Extrae bloques CSS de nivel superior (ignorando @media/@keyframes anidados)
 * para que reglas como `@media print` no sobrescriban `:root` ni los temas.
 */
function parseTopLevelBlocks(css: string): CssBlockMap {
  const cleaned = stripCssComments(css);
  const blocks: CssBlockMap = new Map();

  let index = 0;
  while (index < cleaned.length) {
    const openBrace = cleaned.indexOf("{", index);
    if (openBrace === -1) break;

    const headerChunk = cleaned.slice(index, openBrace);
    const lastSemicolon = headerChunk.lastIndexOf(";");
    const selector = (
      lastSemicolon === -1 ? headerChunk : headerChunk.slice(lastSemicolon + 1)
    )
      .replace(/\s+/g, " ")
      .trim();

    let depth = 1;
    let cursor = openBrace + 1;
    while (cursor < cleaned.length && depth > 0) {
      const char = cleaned[cursor];
      if (char === "{") depth += 1;
      else if (char === "}") depth -= 1;
      cursor += 1;
    }

    const body = cleaned.slice(openBrace + 1, cursor - 1);
    const isTrackedAtRule = selector === "@theme inline";
    const isOtherAtRule = selector.startsWith("@") && !isTrackedAtRule;

    if (!isOtherAtRule && selector.length > 0) {
      const props = parseCustomProperties(body);
      const existing = blocks.get(selector) ?? new Map<string, string>();
      for (const [key, value] of props) {
        existing.set(key, value);
      }
      blocks.set(selector, existing);
    }

    index = cursor;
  }

  return blocks;
}

function mergeTokenMaps(
  ...maps: Array<Map<string, string> | undefined>
): Map<string, string> {
  const merged = new Map<string, string>();
  for (const map of maps) {
    if (!map) continue;
    for (const [key, value] of map) {
      merged.set(key, value);
    }
  }
  return merged;
}

function resolveCssHex(
  tokenName: string,
  tokens: Map<string, string>,
  seen = new Set<string>(),
): string {
  assert.equal(
    seen.has(tokenName),
    false,
    `Referencia circular detectada al resolver ${tokenName}`,
  );
  seen.add(tokenName);

  const rawValue = tokens.get(tokenName);
  assert.ok(
    rawValue,
    `Token ${tokenName} no está definido en src/app/globals.css`,
  );

  const varMatch = /^var\(\s*(--[a-zA-Z0-9-_]+)\s*\)$/.exec(rawValue);
  if (varMatch?.[1]) {
    return resolveCssHex(varMatch[1], tokens, seen);
  }

  assert.match(
    rawValue,
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/,
    `El token ${tokenName} resolvió a "${rawValue}", se esperaba un color hexadecimal`,
  );

  if (rawValue.length === 4) {
    const [, r, g, b] = rawValue;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  return rawValue.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return [r, g, b];
}

function srgbChannelToLinear(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= WCAG_21_SRGB_THRESHOLD
    ? srgb / 12.92
    : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const rLin = srgbChannelToLinear(r);
  const gLin = srgbChannelToLinear(g);
  const bLin = srgbChannelToLinear(b);
  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("globals.css — contraste WCAG 2.1 AA para Porcelain y Obsidian", () => {
  const globalsCss = readFileSync(GLOBALS_CSS_PATH, "utf8");
  const blocks = parseTopLevelBlocks(globalsCss);

  const rootTokens = blocks.get(":root");
  const obsidianOverride = blocks.get(':root[data-theme="obsidian"]');
  const porcelainOverride = blocks.get(':root[data-theme="porcelain"]');
  const themeInline = blocks.get("@theme inline");

  const obsidianTokens = mergeTokenMaps(rootTokens, obsidianOverride);
  const porcelainTokens = mergeTokenMaps(rootTokens, porcelainOverride);

  it("expone --color-nfc-text y --color-flame-text en @theme inline manteniendo --nfc y --flame intactos", () => {
    assert.ok(themeInline, "Bloque @theme inline no encontrado en globals.css");
    assert.equal(themeInline.get("--color-nfc"), "var(--nfc)");
    assert.equal(themeInline.get("--color-nfc-text"), "var(--nfc-text)");
    assert.equal(themeInline.get("--color-flame"), "var(--flame)");
    assert.equal(themeInline.get("--color-flame-text"), "var(--flame-text)");
  });

  it("mantiene --nfc-text y --flame-text en Obsidian referenciando --nfc y --flame", () => {
    assert.ok(rootTokens, "Bloque :root no encontrado en globals.css");
    assert.ok(
      obsidianOverride,
      'Bloque :root[data-theme="obsidian"] no encontrado en globals.css',
    );

    assert.equal(rootTokens.get("--nfc-text"), "var(--nfc)");
    assert.equal(rootTokens.get("--flame-text"), "var(--flame)");
    assert.equal(obsidianOverride.get("--nfc-text"), "var(--nfc)");
    assert.equal(obsidianOverride.get("--flame-text"), "var(--flame)");
  });

  it("cumple WCAG 2.1 AA (>= 4.5:1) en todos los pares de texto de Porcelain sobre --background y --surface", () => {
    const background = resolveCssHex("--background", porcelainTokens);
    const surface = resolveCssHex("--surface", porcelainTokens);
    const foreground = resolveCssHex("--foreground", porcelainTokens);
    const electric = resolveCssHex("--electric", porcelainTokens);
    const nfcText = resolveCssHex("--nfc-text", porcelainTokens);
    const flameText = resolveCssHex("--flame-text", porcelainTokens);

    assert.equal(background, "#F7F7F5");
    assert.equal(surface, "#FFFFFF");

    const surfaces = [
      { name: "--background", hex: background },
      { name: "--surface", hex: surface },
    ] as const;

    const textTokens = [
      { name: "--foreground", hex: foreground, minRatio: WCAG_AA_NORMAL_TEXT },
      { name: "--electric", hex: electric, minRatio: WCAG_AA_NORMAL_TEXT },
      {
        name: "--nfc-text",
        hex: nfcText,
        minRatio: PORCELAIN_ACCENT_SAFETY_FLOOR,
      },
      {
        name: "--flame-text",
        hex: flameText,
        minRatio: PORCELAIN_ACCENT_SAFETY_FLOOR,
      },
    ] as const;

    for (const bg of surfaces) {
      for (const fg of textTokens) {
        const ratio = contrastRatio(fg.hex, bg.hex);
        assert.ok(
          ratio >= WCAG_AA_NORMAL_TEXT,
          `Porcelain ${fg.name} (${fg.hex}) sobre ${bg.name} (${bg.hex}) tiene contraste ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT}:1)`,
        );
        assert.ok(
          ratio >= fg.minRatio,
          `Porcelain ${fg.name} (${fg.hex}) sobre ${bg.name} (${bg.hex}) tiene contraste ${ratio.toFixed(2)}:1 (< ${fg.minRatio}:1)`,
        );
      }
    }
  });

  it("cumple WCAG 2.1 AA (>= 4.5:1) en los pares de texto de Obsidian sobre --background", () => {
    const background = resolveCssHex("--background", obsidianTokens);
    const foreground = resolveCssHex("--foreground", obsidianTokens);
    const nfcText = resolveCssHex("--nfc-text", obsidianTokens);
    const flameText = resolveCssHex("--flame-text", obsidianTokens);

    const textTokens = [
      { name: "--foreground", hex: foreground },
      { name: "--nfc-text", hex: nfcText },
      { name: "--flame-text", hex: flameText },
    ] as const;

    for (const fg of textTokens) {
      const ratio = contrastRatio(fg.hex, background);
      assert.ok(
        ratio >= WCAG_AA_NORMAL_TEXT,
        `Obsidian ${fg.name} (${fg.hex}) sobre --background (${background}) tiene contraste ${ratio.toFixed(2)}:1 (< ${WCAG_AA_NORMAL_TEXT}:1)`,
      );
    }
  });
});

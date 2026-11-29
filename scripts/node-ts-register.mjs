/**
 * Hook ligero de resolución ESM/TS para `node --test` (Node 22).
 *
 * Uso exclusivo en `npm test`: no se importa ni interviene en `next build`,
 * en los bundles de Next.js ni en el runtime de producción/Vercel.
 */

import { statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve as resolvePath } from "node:path";

const PROJECT_ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), "..");

function isExistingFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function resolveTsFile(candidatePath) {
  if (isExistingFile(candidatePath)) {
    return pathToFileURL(candidatePath).href;
  }
  for (const suffix of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const full = `${candidatePath}${suffix}`;
    if (isExistingFile(full)) {
      return pathToFileURL(full).href;
    }
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = resolvePath(PROJECT_ROOT, "src", specifier.slice(2));
      const resolvedUrl = resolveTsFile(target);
      if (resolvedUrl) {
        return { url: resolvedUrl, shortCircuit: true };
      }
    }

    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = dirname(fileURLToPath(context.parentURL));
      const target = resolvePath(parentDir, specifier);
      const resolvedUrl = resolveTsFile(target);
      if (resolvedUrl) {
        return { url: resolvedUrl, shortCircuit: true };
      }
    }

    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (
        !specifier.startsWith(".") &&
        !specifier.startsWith("/") &&
        !specifier.endsWith(".js") &&
        !specifier.endsWith(".mjs")
      ) {
        return nextResolve(`${specifier}.js`, context);
      }
      throw error;
    }
  },
});

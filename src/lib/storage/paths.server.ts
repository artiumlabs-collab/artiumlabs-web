import 'server-only';

import {
  isAllowedExtensionForBucket,
  isUuid,
  type InvoiceExtension,
} from "./paths";

/**
 * Builders de rutas exclusivos de servidor (`writeMode: "server-only"` en
 * `src/lib/storage/buckets.ts` y `supabase/migrations/0005_storage.sql`).
 *
 * Protegido con `import 'server-only'` para impedir que componentes cliente
 * generen o intenten escribir rutas reservadas al servidor (`coa-pdfs` y
 * `order-invoices`). Los buckets legados `artworks-media` y `awards` son de
 * solo lectura (`writable: false`) y no exponen builders de escritura.
 */

function assertServerUuid(value: string, fieldName: string): string {
  if (!isUuid(value)) {
    throw new Error(
      `"${fieldName}" debe ser un UUID válido; se recibió "${value}".`,
    );
  }
  return value.toLowerCase();
}

function generateServerUuid(): string {
  return globalThis.crypto.randomUUID().toLowerCase();
}

export interface BuildCoaPdfPathParams {
  readonly artworkId: string;
  readonly version: number;
}

/**
 * `coa-pdfs` (escritura exclusiva servidor): `{artworkId}/coa-v{version}.pdf`
 */
export function buildCoaPdfPath(params: BuildCoaPdfPathParams): string {
  const artworkId = assertServerUuid(params.artworkId, "artworkId");
  if (!Number.isInteger(params.version) || params.version < 1) {
    throw new Error(
      `"version" debe ser un entero positivo (>= 1); se recibió "${String(params.version)}".`,
    );
  }
  return `${artworkId}/coa-v${params.version}.pdf`;
}

export interface BuildOrderInvoicePathParams {
  readonly userId: string;
  readonly orderId?: string;
  readonly ext: InvoiceExtension;
}

/**
 * `order-invoices` (escritura exclusiva servidor): `{userId}/{orderId}.{ext}`
 * (si se omite `orderId`, genera un UUID único).
 */
export function buildOrderInvoicePath(
  params: BuildOrderInvoicePathParams,
): string {
  const userId = assertServerUuid(params.userId, "userId");
  const invoiceId =
    params.orderId !== undefined
      ? assertServerUuid(params.orderId, "orderId")
      : generateServerUuid();
  const cleanedExt = params.ext.trim().toLowerCase().replace(/^\./, "");
  if (!isAllowedExtensionForBucket("order-invoices", cleanedExt)) {
    throw new Error(
      `La extensión "${params.ext}" no está permitida para el bucket "order-invoices".`,
    );
  }
  return `${userId}/${invoiceId}.${cleanedExt}`;
}

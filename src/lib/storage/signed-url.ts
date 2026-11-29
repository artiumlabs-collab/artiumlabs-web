import 'server-only';

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  isPrivateStorageBucket,
  type PrivateStorageBucket,
} from "./buckets";
import { validateStoragePathForBucket } from "./paths";

/**
 * Contrato de emisión de Signed URLs para buckets privados (AGENTS §5.2).
 *
 * ARCHIVO PROTEGIDO (AGENTS §6): REQUIERE REVISIÓN HUMANA EXPLÍCITA ANTES DE MERGEAR.
 *
 * Reglas inviolables:
 * - TTL fijo y no ampliable de 60 segundos (`SIGNED_URL_TTL_SECONDS = 60`).
 * - Nunca guardar Signed URLs en columnas `*_url` de base de datos; almacenar
 *   únicamente la ruta relativa del objeto y firmar bajo demanda en servidor.
 * - Usar el cliente autenticado del usuario (`src/lib/supabase/server.ts`, RLS
 *   como única fuente de verdad) en todos los buckets privados con política
 *   `SELECT` para el rol llamante.
 * - Reservar `createAdminClient()` (`service_role`) exclusivamente para la
 *   excepción documentada en `PRIVATE_BUCKET_CLIENT_MAP` (`kyc-documents`),
 *   exigiendo verificación de autorización del llamante antes de invocarlo.
 */

export const SIGNED_URL_TTL_SECONDS = 60 as const;

export type SignedUrlClientKind = "user" | "admin";

/**
 * Mapa explícito `bucket privado -> cliente Supabase` (AGENTS §5.2).
 *
 * - `'user'`: cliente autenticado de `src/lib/supabase/server.ts` (RLS).
 * - `'admin'`: excepción documentada con `createAdminClient()` (`service_role`)
 *   exclusivamente para `kyc-documents` (buzón sin `SELECT` para el dueño).
 */
export const PRIVATE_BUCKET_CLIENT_MAP: Readonly<
  Record<PrivateStorageBucket, SignedUrlClientKind>
> = Object.freeze({
  "coa-pdfs": "user",
  "deal-attachments": "user",
  "transfer-proofs": "user",
  "order-invoices": "user",
  course_content: "user",
  "kyc-documents": "admin",
});

export interface ValidatedSignedUrlTarget {
  readonly bucket: PrivateStorageBucket;
  readonly path: string;
  readonly clientKind: SignedUrlClientKind;
  readonly expiresInSeconds: typeof SIGNED_URL_TTL_SECONDS;
}

/**
 * Valida que el bucket sea privado y que `path` sea una ruta relativa válida
 * (nunca una URL completa ni con `..`), resolviendo el cliente autorizado
 * según `PRIVATE_BUCKET_CLIENT_MAP` con TTL fijo de 60 segundos.
 */
export function resolveSignedUrlTarget(
  bucket: string,
  path: string,
): ValidatedSignedUrlTarget {
  if (!isPrivateStorageBucket(bucket)) {
    throw new Error(
      `Las Signed URLs solo se emiten para buckets privados; se recibió "${bucket}".`,
    );
  }

  const pathValidation = validateStoragePathForBucket(bucket, path);
  if (!pathValidation.ok) {
    throw new Error(
      `Ruta relativa inválida para el bucket privado "${bucket}": ${pathValidation.reason}`,
    );
  }

  return {
    bucket,
    path: pathValidation.path,
    clientKind: PRIVATE_BUCKET_CLIENT_MAP[bucket],
    expiresInSeconds: SIGNED_URL_TTL_SECONDS,
  };
}

export interface CreatePrivateSignedUrlParams {
  readonly bucket: PrivateStorageBucket;
  readonly path: string;
  readonly download?: string | boolean;
}

export interface PrivateSignedUrlResult {
  readonly signedUrl: string;
  readonly bucket: PrivateStorageBucket;
  readonly path: string;
  readonly clientKind: SignedUrlClientKind;
  readonly expiresInSeconds: typeof SIGNED_URL_TTL_SECONDS;
}

/**
 * Genera una Signed URL con TTL fijo e inmutable de 60 segundos para un objeto
 * almacenado en un bucket privado de Supabase Storage.
 *
 * **ADVERTENCIA DE AUTORIZACIÓN (`kyc-documents`):**
 * El bucket `kyc-documents` está mapeado a `'admin'` (`createAdminClient()`,
 * `service_role`, bypass de RLS) como excepción documentada porque los dueños
 * no tienen política `SELECT` en `storage.objects`. Antes de invocar esta
 * función para `kyc-documents`, el Route Handler o Server Action llamante
 * **DEBE verificar explícitamente** que el usuario autenticado posee rol
 * `admin` (o que se trata de un proceso interno autorizado del servidor).
 *
 * Para `coa-pdfs`, `deal-attachments`, `transfer-proofs`, `order-invoices` y
 * `course_content`, se utiliza el cliente autenticado de `server.ts` y RLS en
 * `storage.objects` actúa como única fuente de verdad.
 */
export async function createPrivateSignedUrl(
  params: CreatePrivateSignedUrlParams,
): Promise<PrivateSignedUrlResult> {
  const target = resolveSignedUrlTarget(params.bucket, params.path);

  const supabase =
    target.clientKind === "admin"
      ? createAdminClient()
      : await createClient();

  const options =
    params.download !== undefined ? { download: params.download } : undefined;

  const { data, error } = await supabase.storage
    .from(target.bucket)
    .createSignedUrl(target.path, SIGNED_URL_TTL_SECONDS, options);

  if (error || !data?.signedUrl) {
    throw new Error(
      `No se pudo generar la Signed URL para "${target.bucket}/${target.path}": ${error?.message ?? "respuesta vacía"}`,
    );
  }

  return {
    signedUrl: data.signedUrl,
    bucket: target.bucket,
    path: target.path,
    clientKind: target.clientKind,
    expiresInSeconds: SIGNED_URL_TTL_SECONDS,
  };
}

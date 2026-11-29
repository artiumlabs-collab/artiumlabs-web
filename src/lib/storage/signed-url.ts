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
 * - Nunca guardar Signed URLs en columnas `*_url` de base de datos ni escribirlas
 *   en logs; almacenar únicamente la ruta relativa del objeto y firmar bajo
 *   demanda en servidor.
 * - Usar el cliente autenticado del usuario (`src/lib/supabase/server.ts`, RLS
 *   como única fuente de verdad) en todos los buckets privados con política
 *   `SELECT` para el rol llamante.
 * - Reservar `createAdminClient()` (`service_role`) exclusivamente para la
 *   excepción documentada en `PRIVATE_BUCKET_CLIENT_MAP` (`kyc-documents`),
 *   verificando siempre identidad y rol `admin` en servidor vía `assertAdminCaller`
 *   antes de instanciar `service_role`.
 */

export const SIGNED_URL_TTL_SECONDS = 60 as const;

export type SignedUrlClientKind = "user" | "admin";

/**
 * Mapa explícito `bucket privado -> cliente Supabase` (AGENTS §5.2).
 *
 * - `'user'`: cliente autenticado de `src/lib/supabase/server.ts` (RLS).
 * - `'admin'`: excepción documentada con `createAdminClient()` (`service_role`)
 *   exclusivamente para `kyc-documents` (buzón sin `SELECT` para el dueño),
 *   protegida obligatoriamente por `assertAdminCaller()`.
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
  /**
   * Si es `true`, solicita `Content-Disposition: attachment` sin permitir
   * nombres de archivo arbitrarios controlados por el cliente.
   */
  readonly download?: boolean;
}

/**
 * Resultado de la emisión temporal de una Signed URL privada.
 *
 * @remarks
 * `signedUrl` es una credencial temporal de 60 segundos: **NUNCA** debe
 * persistirse en columnas `*_url` de base de datos, almacenarse en caché
 * compartida ni imprimirse en logs (`AGENTS.md §5.2`).
 */
export interface PrivateSignedUrlResult {
  readonly signedUrl: string;
  readonly bucket: PrivateStorageBucket;
  readonly path: string;
  readonly clientKind: SignedUrlClientKind;
  readonly expiresInSeconds: typeof SIGNED_URL_TTL_SECONDS;
}

interface SignedUrlStorageBucketApi {
  createSignedUrl(
    path: string,
    expiresIn: number,
    options?: { download?: boolean },
  ): Promise<{
    data: { signedUrl: string } | null;
    error: { message: string } | null;
  }>;
}

export interface SignedUrlAdminClient {
  storage: {
    from(id: string): SignedUrlStorageBucketApi;
  };
}

export interface SignedUrlUserClient extends SignedUrlAdminClient {
  auth: {
    getUser(): Promise<{
      data: { user: { id: string } | null };
      error: { message: string } | null;
    }>;
  };
  rpc(fn: "is_admin"): PromiseLike<{
    data: boolean | null;
    error: { message: string } | null;
  }>;
}

export interface SignedUrlDependencies {
  readonly getUserClient: () => Promise<SignedUrlUserClient>;
  readonly getAdminClient: () => SignedUrlAdminClient;
}

const DEFAULT_SIGNED_URL_DEPS: SignedUrlDependencies = {
  getUserClient: createClient,
  getAdminClient: createAdminClient,
};

/**
 * Guard obligatorio previo a instanciar `createAdminClient()` para `kyc-documents`.
 * Valida la sesión contra Supabase Auth con `auth.getUser()` (nunca `getSession()`)
 * y comprueba el rol `admin` mediante `public.is_admin()`.
 */
async function assertAdminCaller(
  getUserClient: () => Promise<SignedUrlUserClient>,
): Promise<void> {
  const supabase = await getUserClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("No autenticado.");
  }

  const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin");
  if (rpcError || isAdmin !== true) {
    throw new Error("No autorizado.");
  }
}

/**
 * @internal Helper con inyección de dependencias para pruebas unitarias
 * determinísticas en `node --test`. Mantiene intacto el guard `assertAdminCaller`
 * sin ningún flag de omisión.
 */
export async function _createPrivateSignedUrlWithDeps(
  params: CreatePrivateSignedUrlParams,
  deps: SignedUrlDependencies = DEFAULT_SIGNED_URL_DEPS,
): Promise<PrivateSignedUrlResult> {
  const target = resolveSignedUrlTarget(params.bucket, params.path);

  let supabase: SignedUrlAdminClient;
  if (target.clientKind === "admin") {
    await assertAdminCaller(deps.getUserClient);
    supabase = deps.getAdminClient();
  } else {
    supabase = await deps.getUserClient();
  }

  const options =
    params.download !== undefined ? { download: params.download } : undefined;

  const { data, error } = await supabase.storage
    .from(target.bucket)
    .createSignedUrl(target.path, SIGNED_URL_TTL_SECONDS, options);

  if (error || !data?.signedUrl) {
    console.error("[storage/signed-url] Error al generar Signed URL", {
      bucket: target.bucket,
      path: target.path,
      clientKind: target.clientKind,
      message: error?.message ?? "respuesta vacía",
    });
    throw new Error("No se pudo generar el enlace temporal del archivo.");
  }

  return {
    signedUrl: data.signedUrl,
    bucket: target.bucket,
    path: target.path,
    clientKind: target.clientKind,
    expiresInSeconds: SIGNED_URL_TTL_SECONDS,
  };
}

/**
 * Genera una Signed URL con TTL fijo e inmutable de 60 segundos para un objeto
 * almacenado en un bucket privado de Supabase Storage.
 *
 * - Para `kyc-documents` (`clientKind === 'admin'`), valida obligatoriamente
 *   al usuario autenticado (`auth.getUser()`) y su rol `admin` (`rpc('is_admin')`)
 *   antes de instanciar `createAdminClient()`.
 * - Para `coa-pdfs`, `deal-attachments`, `transfer-proofs`, `order-invoices` y
 *   `course_content`, usa el cliente autenticado de `server.ts` y RLS en
 *   `storage.objects` actúa como única fuente de verdad.
 */
export async function createPrivateSignedUrl(
  params: CreatePrivateSignedUrlParams,
): Promise<PrivateSignedUrlResult> {
  return _createPrivateSignedUrlWithDeps(params, DEFAULT_SIGNED_URL_DEPS);
}

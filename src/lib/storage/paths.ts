import {
  STORAGE_BUCKETS,
  type AllowedStorageMimeType,
  type StorageBucket,
} from "./buckets";

/**
 * Builders y validadores puros de rutas relativas de Supabase Storage
 * conforme al contrato de `AGENTS.md §5.2` y `supabase/migrations/0005_storage.sql`.
 */

const UUID_PATTERN_SOURCE =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

const UUID_REGEX = new RegExp(`^${UUID_PATTERN_SOURCE}$`, "i");
const LOWERCASE_UUID_REGEX = new RegExp(`^${UUID_PATTERN_SOURCE}$`);
const SAFE_SEGMENT_REGEX = /^[A-Za-z0-9._-]+$/;
const URI_SCHEME_REGEX = /^[a-z][a-z0-9+.-]*:/i;
const CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f]/;

export type AvatarExtension = "webp" | "jpg" | "jpeg" | "png";
export type ArtworkExtension = "webp" | "jpg" | "jpeg" | "png" | "avif";
export type DocumentImageOrPdfExtension = "jpg" | "jpeg" | "png" | "webp" | "pdf";
export type InvoiceExtension = "pdf" | "xml";
export type StorageFileExtension =
  | "webp"
  | "jpg"
  | "jpeg"
  | "png"
  | "avif"
  | "pdf"
  | "xml";

export type AvatarAssetKind = "avatar" | "cover";

export type KycDocumentType =
  | "dpi-front"
  | "dpi-back"
  | "selfie"
  | "signature"
  | "renas";

const KYC_DOCUMENT_TYPES: readonly KycDocumentType[] = [
  "dpi-front",
  "dpi-back",
  "selfie",
  "signature",
  "renas",
];

const MIME_TO_DEFAULT_EXTENSION: Readonly<
  Record<AllowedStorageMimeType, StorageFileExtension>
> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
  "application/pdf": "pdf",
  "application/xml": "xml",
  "text/xml": "xml",
};

const MIME_TO_ALLOWED_EXTENSIONS: Readonly<
  Record<AllowedStorageMimeType, readonly StorageFileExtension[]>
> = {
  "image/webp": ["webp"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/avif": ["avif"],
  "application/pdf": ["pdf"],
  "application/xml": ["xml"],
  "text/xml": ["xml"],
};

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function assertUuid(value: string, fieldName: string): string {
  if (!isUuid(value)) {
    throw new Error(`"${fieldName}" debe ser un UUID válido; se recibió "${value}".`);
  }
  return value.toLowerCase();
}

function generateUuid(): string {
  return globalThis.crypto.randomUUID().toLowerCase();
}

function normalizeAndValidateExtension(
  bucket: StorageBucket,
  ext: string,
): StorageFileExtension {
  const cleaned = ext.trim().toLowerCase().replace(/^\./, "");
  if (!isAllowedExtensionForBucket(bucket, cleaned)) {
    throw new Error(
      `La extensión "${ext}" no está permitida para el bucket "${bucket}".`,
    );
  }
  return cleaned as StorageFileExtension;
}

export function mimeTypeToExtension(
  mimeType: AllowedStorageMimeType,
): StorageFileExtension {
  return MIME_TO_DEFAULT_EXTENSION[mimeType];
}

export function getAllowedExtensionsForBucket(
  bucket: StorageBucket,
): readonly StorageFileExtension[] {
  const extensions = new Set<StorageFileExtension>();
  for (const mime of STORAGE_BUCKETS[bucket].allowedMimeTypes) {
    for (const ext of MIME_TO_ALLOWED_EXTENSIONS[mime]) {
      extensions.add(ext);
    }
  }
  return Array.from(extensions);
}

export function isAllowedExtensionForBucket(
  bucket: StorageBucket,
  ext: string,
): boolean {
  const cleaned = ext.trim().toLowerCase();
  if (!cleaned) {
    return false;
  }
  return getAllowedExtensionsForBucket(bucket).includes(
    cleaned as StorageFileExtension,
  );
}

// ============================================================================
// Builders por bucket (AGENTS §5.2)
// ============================================================================

export interface BuildAvatarPathParams {
  readonly userId: string;
  readonly kind: AvatarAssetKind;
  readonly ext: AvatarExtension;
  readonly fileId?: string;
}

/**
 * `avatars`: `{userId}/avatar-{uuid}.{ext}` o `{userId}/cover-{uuid}.{ext}`
 */
export function buildAvatarPath(params: BuildAvatarPathParams): string {
  const userId = assertUuid(params.userId, "userId");
  if (params.kind !== "avatar" && params.kind !== "cover") {
    throw new Error(
      `"kind" debe ser "avatar" o "cover"; se recibió "${String(params.kind)}".`,
    );
  }
  const fileId =
    params.fileId !== undefined
      ? assertUuid(params.fileId, "fileId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("avatars", params.ext);
  return `${userId}/${params.kind}-${fileId}.${ext}`;
}

export interface BuildArtworkPathParams {
  readonly userId: string;
  readonly ext: ArtworkExtension;
  readonly fileId?: string;
}

/**
 * `artworks`: `{userId}/{uuid}.{ext}`
 */
export function buildArtworkPath(params: BuildArtworkPathParams): string {
  const userId = assertUuid(params.userId, "userId");
  const fileId =
    params.fileId !== undefined
      ? assertUuid(params.fileId, "fileId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("artworks", params.ext);
  return `${userId}/${fileId}.${ext}`;
}

export interface BuildKycDocumentPathParams {
  readonly userId: string;
  readonly docType: KycDocumentType;
  readonly ext: DocumentImageOrPdfExtension;
  readonly fileId?: string;
}

/**
 * `kyc-documents`: `{userId}/{docType}-{uuid}.{ext}`
 * Genera siempre un UUID nuevo por defecto para no colisionar con `409`
 * al reenviar tras `rejected` (`upsert: false`).
 */
export function buildKycDocumentPath(params: BuildKycDocumentPathParams): string {
  const userId = assertUuid(params.userId, "userId");
  if (!KYC_DOCUMENT_TYPES.includes(params.docType)) {
    throw new Error(`Tipo de documento KYC inválido: "${String(params.docType)}".`);
  }
  const fileId =
    params.fileId !== undefined
      ? assertUuid(params.fileId, "fileId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("kyc-documents", params.ext);
  return `${userId}/${params.docType}-${fileId}.${ext}`;
}

export interface BuildCourseContentPathParams {
  readonly courseId: string;
  readonly ext: DocumentImageOrPdfExtension;
  readonly isPreview?: boolean;
  readonly fileId?: string;
}

/**
 * `course_content`: `{courseId}/{uuid}.{ext}` o `{courseId}/preview/{uuid}.{ext}`
 */
export function buildCourseContentPath(
  params: BuildCourseContentPathParams,
): string {
  const courseId = assertUuid(params.courseId, "courseId");
  const fileId =
    params.fileId !== undefined
      ? assertUuid(params.fileId, "fileId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("course_content", params.ext);
  return params.isPreview
    ? `${courseId}/preview/${fileId}.${ext}`
    : `${courseId}/${fileId}.${ext}`;
}

export interface BuildCoaPdfPathParams {
  readonly artworkId: string;
  readonly version: number;
}

/**
 * `coa-pdfs`: `{artworkId}/coa-v{version}.pdf`
 */
export function buildCoaPdfPath(params: BuildCoaPdfPathParams): string {
  const artworkId = assertUuid(params.artworkId, "artworkId");
  if (!Number.isInteger(params.version) || params.version < 1) {
    throw new Error(
      `"version" debe ser un entero positivo (>= 1); se recibió "${String(params.version)}".`,
    );
  }
  return `${artworkId}/coa-v${params.version}.pdf`;
}

export interface BuildDealAttachmentPathParams {
  readonly dealRoomId: string;
  readonly ext: DocumentImageOrPdfExtension;
  readonly fileId?: string;
}

/**
 * `deal-attachments`: `{dealRoomId}/{uuid}.{ext}`
 */
export function buildDealAttachmentPath(
  params: BuildDealAttachmentPathParams,
): string {
  const dealRoomId = assertUuid(params.dealRoomId, "dealRoomId");
  const fileId =
    params.fileId !== undefined
      ? assertUuid(params.fileId, "fileId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("deal-attachments", params.ext);
  return `${dealRoomId}/${fileId}.${ext}`;
}

export interface BuildTransferProofPathParams {
  readonly transferId: string;
  readonly ext: DocumentImageOrPdfExtension;
  readonly fileId?: string;
}

/**
 * `transfer-proofs`: `{transferId}/{uuid}.{ext}`
 */
export function buildTransferProofPath(
  params: BuildTransferProofPathParams,
): string {
  const transferId = assertUuid(params.transferId, "transferId");
  const fileId =
    params.fileId !== undefined
      ? assertUuid(params.fileId, "fileId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("transfer-proofs", params.ext);
  return `${transferId}/${fileId}.${ext}`;
}

export interface BuildOrderInvoicePathParams {
  readonly userId: string;
  readonly orderId?: string;
  readonly ext: InvoiceExtension;
}

/**
 * `order-invoices`: `{userId}/{orderId}.{ext}` (si se omite `orderId`, usa un UUID).
 */
export function buildOrderInvoicePath(
  params: BuildOrderInvoicePathParams,
): string {
  const userId = assertUuid(params.userId, "userId");
  const invoiceId =
    params.orderId !== undefined
      ? assertUuid(params.orderId, "orderId")
      : generateUuid();
  const ext = normalizeAndValidateExtension("order-invoices", params.ext);
  return `${userId}/${invoiceId}.${ext}`;
}

// ============================================================================
// Validadores de seguridad y formato por bucket
// ============================================================================

export type StoragePathErrorCode =
  | "EMPTY_PATH"
  | "INVALID_CHARACTERS"
  | "FULL_URL_NOT_ALLOWED"
  | "BACKSLASH_NOT_ALLOWED"
  | "ABSOLUTE_PATH_NOT_ALLOWED"
  | "PATH_TRAVERSAL"
  | "INVALID_BUCKET_PATH_FORMAT"
  | "DISALLOWED_EXTENSION";

export type StoragePathValidationResult =
  | { readonly ok: true; readonly path: string }
  | {
      readonly ok: false;
      readonly code: StoragePathErrorCode;
      readonly reason: string;
    };

/**
 * Valida que `path` sea una ruta relativa segura de Supabase Storage.
 * Rechaza URLs completas, rutas absolutas, backslashes, bytes nulos,
 * caracteres de control, query/fragment y path traversal (`..`).
 */
export function validateRelativeStoragePath(
  path: string,
): StoragePathValidationResult {
  if (typeof path !== "string" || path.trim().length === 0) {
    return {
      ok: false,
      code: "EMPTY_PATH",
      reason: "La ruta de Storage no puede estar vacía.",
    };
  }

  if (path !== path.trim()) {
    return {
      ok: false,
      code: "INVALID_CHARACTERS",
      reason: "La ruta de Storage no debe incluir espacios al inicio o al final.",
    };
  }

  if (CONTROL_CHARS_REGEX.test(path)) {
    return {
      ok: false,
      code: "INVALID_CHARACTERS",
      reason: "La ruta de Storage contiene bytes nulos o caracteres de control.",
    };
  }

  if (path.includes("\\")) {
    return {
      ok: false,
      code: "BACKSLASH_NOT_ALLOWED",
      reason: "La ruta de Storage no puede contener backslashes (\\).",
    };
  }

  if (
    URI_SCHEME_REGEX.test(path) ||
    path.startsWith("//") ||
    path.includes("://")
  ) {
    return {
      ok: false,
      code: "FULL_URL_NOT_ALLOWED",
      reason:
        "Las rutas de Storage deben ser relativas, nunca URLs completas ni Signed URLs.",
    };
  }

  if (path.startsWith("/")) {
    return {
      ok: false,
      code: "ABSOLUTE_PATH_NOT_ALLOWED",
      reason: "La ruta de Storage no puede iniciar con '/'.",
    };
  }

  if (path.includes("?") || path.includes("#") || path.includes("%")) {
    return {
      ok: false,
      code: "INVALID_CHARACTERS",
      reason:
        "La ruta de Storage no puede contener query strings, fragmentos ni secuencias codificadas (%).",
    };
  }

  if (path.endsWith("/")) {
    return {
      ok: false,
      code: "PATH_TRAVERSAL",
      reason: "La ruta de Storage no puede terminar con '/'.",
    };
  }

  const segments = path.split("/");
  for (const segment of segments) {
    if (segment.length === 0 || segment === "." || segment === ".." || segment.includes("..")) {
      return {
        ok: false,
        code: "PATH_TRAVERSAL",
        reason: "La ruta de Storage contiene segmentos inválidos o path traversal ('..').",
      };
    }

    if (!SAFE_SEGMENT_REGEX.test(segment)) {
      return {
        ok: false,
        code: "INVALID_CHARACTERS",
        reason: `El segmento "${segment}" contiene caracteres no permitidos en una ruta de Storage.`,
      };
    }
  }

  return { ok: true, path };
}

export function isSafeRelativeStoragePath(path: string): boolean {
  return validateRelativeStoragePath(path).ok;
}

const AVATAR_FILENAME_REGEX = new RegExp(
  `^(avatar|cover)-${UUID_PATTERN_SOURCE}\\.([a-z0-9]+)$`,
);
const UUID_FILENAME_REGEX = new RegExp(
  `^${UUID_PATTERN_SOURCE}\\.([a-z0-9]+)$`,
);
const KYC_FILENAME_REGEX = new RegExp(
  `^(?:${KYC_DOCUMENT_TYPES.join("|")})-${UUID_PATTERN_SOURCE}\\.([a-z0-9]+)$`,
);
const COA_FILENAME_REGEX = /^coa-v([1-9][0-9]*)\.pdf$/;

function extractFileExtension(filename: string): string | null {
  const dotIndex = filename.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === filename.length - 1) {
    return null;
  }
  return filename.slice(dotIndex + 1).toLowerCase();
}

/**
 * Valida que una ruta relativa cumpla las reglas de seguridad genéricas y la
 * convención exacta de carpetas, UUIDs y extensión del bucket indicado.
 */
export function validateStoragePathForBucket(
  bucket: StorageBucket,
  path: string,
): StoragePathValidationResult {
  const baseCheck = validateRelativeStoragePath(path);
  if (!baseCheck.ok) {
    return baseCheck;
  }

  const segments = path.split("/");

  switch (bucket) {
    case "avatars": {
      if (segments.length !== 2 || !LOWERCASE_UUID_REGEX.test(segments[0])) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'Las rutas de "avatars" deben seguir el formato "{userId}/avatar-{uuid}.{ext}" o "{userId}/cover-{uuid}.{ext}".',
        };
      }
      const match = AVATAR_FILENAME_REGEX.exec(segments[1]);
      if (!match) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'El nombre de archivo en "avatars" debe seguir "avatar-{uuid}.{ext}" o "cover-{uuid}.{ext}".',
        };
      }
      const ext = match[2];
      if (!isAllowedExtensionForBucket(bucket, ext)) {
        return {
          ok: false,
          code: "DISALLOWED_EXTENSION",
          reason: `La extensión ".${ext}" no está permitida en "${bucket}".`,
        };
      }
      return { ok: true, path };
    }

    case "artworks":
    case "deal-attachments":
    case "transfer-proofs":
    case "order-invoices": {
      if (segments.length !== 2 || !LOWERCASE_UUID_REGEX.test(segments[0])) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason: `Las rutas de "${bucket}" deben iniciar con un UUID en minúsculas y tener 2 segmentos.`,
        };
      }
      const match = UUID_FILENAME_REGEX.exec(segments[1]);
      if (!match) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason: `El nombre de archivo en "${bucket}" debe seguir el formato "{uuid}.{ext}".`,
        };
      }
      const ext = match[1];
      if (!isAllowedExtensionForBucket(bucket, ext)) {
        return {
          ok: false,
          code: "DISALLOWED_EXTENSION",
          reason: `La extensión ".${ext}" no está permitida en "${bucket}".`,
        };
      }
      return { ok: true, path };
    }

    case "kyc-documents": {
      if (segments.length !== 2 || !LOWERCASE_UUID_REGEX.test(segments[0])) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'Las rutas de "kyc-documents" deben seguir el formato "{userId}/{docType}-{uuid}.{ext}".',
        };
      }
      const match = KYC_FILENAME_REGEX.exec(segments[1]);
      if (!match) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'El nombre de archivo en "kyc-documents" debe seguir "{docType}-{uuid}.{ext}" con un docType válido.',
        };
      }
      const ext = match[1];
      if (!isAllowedExtensionForBucket(bucket, ext)) {
        return {
          ok: false,
          code: "DISALLOWED_EXTENSION",
          reason: `La extensión ".${ext}" no está permitida en "${bucket}".`,
        };
      }
      return { ok: true, path };
    }

    case "course_content": {
      const isRootFile = segments.length === 2;
      const isPreviewFile = segments.length === 3 && segments[1] === "preview";
      if (
        (!isRootFile && !isPreviewFile) ||
        !LOWERCASE_UUID_REGEX.test(segments[0])
      ) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'Las rutas de "course_content" deben seguir "{courseId}/{uuid}.{ext}" o "{courseId}/preview/{uuid}.{ext}".',
        };
      }
      const filename = segments[segments.length - 1];
      const match = UUID_FILENAME_REGEX.exec(filename);
      if (!match) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'El nombre de archivo en "course_content" debe seguir "{uuid}.{ext}".',
        };
      }
      const ext = match[1];
      if (!isAllowedExtensionForBucket(bucket, ext)) {
        return {
          ok: false,
          code: "DISALLOWED_EXTENSION",
          reason: `La extensión ".${ext}" no está permitida en "${bucket}".`,
        };
      }
      return { ok: true, path };
    }

    case "coa-pdfs": {
      if (segments.length !== 2 || !LOWERCASE_UUID_REGEX.test(segments[0])) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'Las rutas de "coa-pdfs" deben seguir el formato "{artworkId}/coa-v{version}.pdf".',
        };
      }
      if (!COA_FILENAME_REGEX.test(segments[1])) {
        return {
          ok: false,
          code: "INVALID_BUCKET_PATH_FORMAT",
          reason:
            'El nombre de archivo en "coa-pdfs" debe seguir exactamente "coa-v{version}.pdf".',
        };
      }
      return { ok: true, path };
    }

    case "artworks-media":
    case "awards": {
      const ext = extractFileExtension(segments[segments.length - 1]);
      if (!ext || !isAllowedExtensionForBucket(bucket, ext)) {
        return {
          ok: false,
          code: "DISALLOWED_EXTENSION",
          reason: `La extensión de "${path}" no corresponde a un tipo permitido en el bucket legado "${bucket}".`,
        };
      }
      return { ok: true, path };
    }
  }
}

export function isValidStoragePathForBucket(
  bucket: StorageBucket,
  path: string,
): boolean {
  return validateStoragePathForBucket(bucket, path).ok;
}

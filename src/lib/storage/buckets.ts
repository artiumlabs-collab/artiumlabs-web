/**
 * Espejo 1:1 de los 10 buckets de Supabase Storage definidos en
 * `supabase/migrations/0005_storage.sql`.
 *
 * REGLA (AGENTS §5.2): cualquier cambio en límites de tamaño o tipos MIME en
 * una migración SQL debe reflejarse en este archivo en el mismo PR.
 */

export type StorageWriteMode = "client" | "server-only";

export type AllowedStorageMimeType =
  | "image/webp"
  | "image/jpeg"
  | "image/png"
  | "image/avif"
  | "application/pdf"
  | "application/xml"
  | "text/xml";

export interface StorageBucketSpec {
  readonly public: boolean;
  readonly maxSizeBytes: number;
  readonly allowedMimeTypes: readonly AllowedStorageMimeType[];
  readonly writable: boolean;
  readonly upsertAllowed: boolean;
  readonly writeMode: StorageWriteMode;
}

export const STORAGE_BUCKETS = {
  avatars: {
    public: true,
    maxSizeBytes: 5_242_880, // 5 MB
    allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
    writable: true,
    upsertAllowed: true,
    writeMode: "client",
  },
  artworks: {
    public: true,
    maxSizeBytes: 8_388_608, // 8 MB
    allowedMimeTypes: ["image/webp", "image/jpeg", "image/png", "image/avif"],
    writable: true,
    upsertAllowed: true,
    writeMode: "client",
  },
  "artworks-media": {
    public: true,
    maxSizeBytes: 8_388_608, // 8 MB — legado solo lectura por URL pública
    allowedMimeTypes: ["image/webp", "image/jpeg", "image/png", "image/avif"],
    writable: false,
    upsertAllowed: false,
    writeMode: "server-only",
  },
  awards: {
    public: true,
    maxSizeBytes: 2_097_152, // 2 MB — legado solo lectura por URL pública
    allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
    writable: false,
    upsertAllowed: false,
    writeMode: "server-only",
  },
  "kyc-documents": {
    public: false,
    maxSizeBytes: 10_485_760, // 10 MB — buzón write-only; upsert prohibido (evita 409 tras rejected)
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ],
    writable: true,
    upsertAllowed: false,
    writeMode: "client",
  },
  course_content: {
    public: false,
    maxSizeBytes: 26_214_400, // 25 MB — sin video
    allowedMimeTypes: [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
    writable: true,
    upsertAllowed: true,
    writeMode: "client",
  },
  "coa-pdfs": {
    public: false,
    maxSizeBytes: 5_242_880, // 5 MB — solo PDF, escritura exclusiva servidor
    allowedMimeTypes: ["application/pdf"],
    writable: true,
    upsertAllowed: false,
    writeMode: "server-only",
  },
  "deal-attachments": {
    public: false,
    maxSizeBytes: 10_485_760, // 10 MB — sin UPDATE/DELETE cliente
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ],
    writable: true,
    upsertAllowed: false,
    writeMode: "client",
  },
  "transfer-proofs": {
    public: false,
    maxSizeBytes: 10_485_760, // 10 MB — sin UPDATE/DELETE cliente
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ],
    writable: true,
    upsertAllowed: false,
    writeMode: "client",
  },
  "order-invoices": {
    public: false,
    maxSizeBytes: 5_242_880, // 5 MB — PDF/XML FEL, escritura exclusiva servidor
    allowedMimeTypes: ["application/pdf", "application/xml", "text/xml"],
    writable: true,
    upsertAllowed: false,
    writeMode: "server-only",
  },
} as const satisfies Record<string, StorageBucketSpec>;

export type StorageBucket = keyof typeof STORAGE_BUCKETS;

export type PublicStorageBucket = {
  [K in StorageBucket]: (typeof STORAGE_BUCKETS)[K]["public"] extends true
    ? K
    : never;
}[StorageBucket];

export type PrivateStorageBucket = {
  [K in StorageBucket]: (typeof STORAGE_BUCKETS)[K]["public"] extends false
    ? K
    : never;
}[StorageBucket];

export type WritableStorageBucket = {
  [K in StorageBucket]: (typeof STORAGE_BUCKETS)[K]["writable"] extends true
    ? K
    : never;
}[StorageBucket];

export const ALL_STORAGE_BUCKETS: readonly StorageBucket[] = Object.freeze(
  Object.keys(STORAGE_BUCKETS) as StorageBucket[],
);

export const PUBLIC_STORAGE_BUCKETS: readonly PublicStorageBucket[] =
  Object.freeze(
    ALL_STORAGE_BUCKETS.filter(
      (bucket): bucket is PublicStorageBucket => STORAGE_BUCKETS[bucket].public,
    ),
  );

export const PRIVATE_STORAGE_BUCKETS: readonly PrivateStorageBucket[] =
  Object.freeze(
    ALL_STORAGE_BUCKETS.filter(
      (bucket): bucket is PrivateStorageBucket =>
        !STORAGE_BUCKETS[bucket].public,
    ),
  );

export function isStorageBucket(value: string): value is StorageBucket {
  return Object.prototype.hasOwnProperty.call(STORAGE_BUCKETS, value);
}

export function isPublicStorageBucket(
  value: string,
): value is PublicStorageBucket {
  return isStorageBucket(value) && STORAGE_BUCKETS[value].public;
}

export function isPrivateStorageBucket(
  value: string,
): value is PrivateStorageBucket {
  return isStorageBucket(value) && !STORAGE_BUCKETS[value].public;
}

export function getBucketConfig<B extends StorageBucket>(
  bucket: B,
): (typeof STORAGE_BUCKETS)[B] {
  return STORAGE_BUCKETS[bucket];
}

/**
 * Normaliza un tipo MIME descartando parámetros opcionales (p. ej. `; charset=utf-8`).
 */
export function normalizeMimeType(mimeType: string): string {
  const [essence = ""] = mimeType.split(";", 1);
  return essence.trim().toLowerCase();
}

export function isAllowedMimeType(
  bucket: StorageBucket,
  mimeType: string,
): boolean {
  const normalized = normalizeMimeType(mimeType);
  if (!normalized) {
    return false;
  }

  const allowed: readonly string[] = STORAGE_BUCKETS[bucket].allowedMimeTypes;
  return allowed.includes(normalized);
}

export function isWithinSizeLimit(
  bucket: StorageBucket,
  sizeBytes: number,
): boolean {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return false;
  }

  return sizeBytes <= STORAGE_BUCKETS[bucket].maxSizeBytes;
}

export interface FileMetadataInput {
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export type FileMetadataErrorCode =
  | "BUCKET_READ_ONLY"
  | "INVALID_FILE_SIZE"
  | "FILE_TOO_LARGE"
  | "DISALLOWED_MIME_TYPE";

export type FileMetadataValidationResult =
  | {
      readonly ok: true;
      readonly bucket: StorageBucket;
      readonly normalizedMimeType: AllowedStorageMimeType;
      readonly sizeBytes: number;
    }
  | {
      readonly ok: false;
      readonly code: FileMetadataErrorCode;
      readonly reason: string;
    };

/**
 * Valida metadatos de archivo contra el contrato del bucket en `0005_storage.sql`.
 * Para archivos privados o KYC debe complementarse con validación de magic bytes
 * en servidor (`src/lib/storage/magic-bytes.ts`).
 */
export function validateFileMetadata(
  bucket: StorageBucket,
  metadata: FileMetadataInput,
): FileMetadataValidationResult {
  const config = STORAGE_BUCKETS[bucket];

  if (!config.writable) {
    return {
      ok: false,
      code: "BUCKET_READ_ONLY",
      reason: `El bucket legado "${bucket}" es de solo lectura y no admite nuevas subidas.`,
    };
  }

  if (!Number.isFinite(metadata.sizeBytes) || metadata.sizeBytes <= 0) {
    return {
      ok: false,
      code: "INVALID_FILE_SIZE",
      reason: "El tamaño del archivo debe ser un número finito mayor a 0 bytes.",
    };
  }

  if (metadata.sizeBytes > config.maxSizeBytes) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      reason: `El archivo (${metadata.sizeBytes} bytes) excede el límite de ${config.maxSizeBytes} bytes para "${bucket}".`,
    };
  }

  const normalizedMimeType = normalizeMimeType(metadata.mimeType);
  if (!isAllowedMimeType(bucket, normalizedMimeType)) {
    return {
      ok: false,
      code: "DISALLOWED_MIME_TYPE",
      reason: `El tipo MIME "${metadata.mimeType}" no está permitido en el bucket "${bucket}".`,
    };
  }

  return {
    ok: true,
    bucket,
    normalizedMimeType: normalizedMimeType as AllowedStorageMimeType,
    sizeBytes: metadata.sizeBytes,
  };
}

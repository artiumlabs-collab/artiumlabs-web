import {
  isAllowedMimeType,
  normalizeMimeType,
  type AllowedStorageMimeType,
  type StorageBucket,
} from "./buckets";

/**
 * Validación pura de firmas binarias (*magic bytes*) para los tipos MIME
 * permitidos en `supabase/migrations/0005_storage.sql`.
 *
 * Rechaza explícitamente SVG (aunque esté renombrado o empiece con `<?xml`)
 * y cualquier discrepancia entre el MIME declarado y la firma binaria real.
 */

export type BinaryInput = Uint8Array | ArrayBuffer;

export type DetectedMagicMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif"
  | "application/pdf"
  | "application/xml";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-

const TEXT_INSPECTION_LIMIT_BYTES = 1024;
const AVIF_BOX_SCAN_LIMIT_BYTES = 128;

const SVG_TAG_REGEX = /<svg(?=[\s>/])/i;
const SVG_DOCTYPE_REGEX = /<!doctype\s+svg\b/i;
const SVG_XMLNS_REGEX =
  /xmlns(?::[a-z0-9_-]+)?\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i;
const XML_DECLARATION_REGEX = /^<\?xml(?=[\s?])/i;
const XML_ROOT_TAG_REGEX = /^<[A-Za-z_][A-Za-z0-9_.:-]*(?=[\s/>])/;
const DISALLOWED_HTML_IN_XML_REGEX =
  /<!doctype\s+html\b|<html(?=[\s>])|<script(?=[\s>])/i;

const utf8Decoder = new TextDecoder("utf-8", { fatal: false });

export function toUint8Array(input: BinaryInput): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

function matchesAt(
  bytes: Uint8Array,
  offset: number,
  expected: readonly number[],
): boolean {
  if (bytes.length < offset + expected.length) {
    return false;
  }
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[offset + i] !== expected[i]) {
      return false;
    }
  }
  return true;
}

function readAscii4(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3],
  );
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function isPng(bytes: Uint8Array): boolean {
  return matchesAt(bytes, 0, PNG_SIGNATURE);
}

function isJpeg(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes[3] >= 0xc0
  );
}

function isWebp(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    readAscii4(bytes, 0) === "RIFF" &&
    readAscii4(bytes, 8) === "WEBP"
  );
}

function isAvif(bytes: Uint8Array): boolean {
  if (bytes.length < 12) {
    return false;
  }

  if (readAscii4(bytes, 4) !== "ftyp") {
    return false;
  }

  const boxSize = readUint32BE(bytes, 0);
  if (boxSize !== 0 && boxSize < 12) {
    return false;
  }

  const majorBrand = readAscii4(bytes, 8);
  if (majorBrand === "avif" || majorBrand === "avis") {
    return true;
  }

  if (majorBrand !== "mif1" && majorBrand !== "msf1") {
    return false;
  }

  const effectiveLimit = Math.min(
    bytes.length,
    boxSize === 0 ? AVIF_BOX_SCAN_LIMIT_BYTES : boxSize,
    AVIF_BOX_SCAN_LIMIT_BYTES,
  );

  for (let offset = 16; offset + 4 <= effectiveLimit; offset += 4) {
    const brand = readAscii4(bytes, offset);
    if (brand === "avif" || brand === "avis") {
      return true;
    }
  }

  return false;
}

function isPdf(bytes: Uint8Array): boolean {
  return matchesAt(bytes, 0, PDF_SIGNATURE);
}

function decodeTextPrefix(bytes: Uint8Array): string | null {
  const limit = Math.min(bytes.length, TEXT_INSPECTION_LIMIT_BYTES);
  const slice = bytes.subarray(0, limit);

  for (let i = 0; i < slice.length; i += 1) {
    if (slice[i] === 0x00) {
      return null;
    }
  }

  // Elimina UTF-8 BOM si está presente.
  const start =
    slice.length >= 3 &&
    slice[0] === 0xef &&
    slice[1] === 0xbb &&
    slice[2] === 0xbf
      ? 3
      : 0;

  return utf8Decoder.decode(slice.subarray(start)).trimStart();
}

/**
 * Detecta si el payload contiene marcas de SVG (`<svg`, `<!DOCTYPE svg` o
 * namespace SVG). Siempre debe rechazarse, incluso si declara otro MIME.
 */
export function isSvgPayload(input: BinaryInput): boolean {
  const bytes = toUint8Array(input);
  if (bytes.length === 0) {
    return false;
  }

  if (isPng(bytes) || isJpeg(bytes) || isWebp(bytes) || isAvif(bytes) || isPdf(bytes)) {
    return false;
  }

  const prefix = decodeTextPrefix(bytes);
  if (!prefix) {
    return false;
  }

  return (
    SVG_TAG_REGEX.test(prefix) ||
    SVG_DOCTYPE_REGEX.test(prefix) ||
    SVG_XMLNS_REGEX.test(prefix)
  );
}

/**
 * Detecta si el payload comienza con una declaración XML (`<?xml ...`).
 */
export function startsWithXmlDeclaration(input: BinaryInput): boolean {
  const bytes = toUint8Array(input);
  if (bytes.length === 0) {
    return false;
  }

  const prefix = decodeTextPrefix(bytes);
  if (!prefix) {
    return false;
  }

  return XML_DECLARATION_REGEX.test(prefix);
}

function isSafeXml(bytes: Uint8Array): boolean {
  const prefix = decodeTextPrefix(bytes);
  if (!prefix) {
    return false;
  }

  if (
    SVG_TAG_REGEX.test(prefix) ||
    SVG_DOCTYPE_REGEX.test(prefix) ||
    SVG_XMLNS_REGEX.test(prefix) ||
    DISALLOWED_HTML_IN_XML_REGEX.test(prefix)
  ) {
    return false;
  }

  return XML_DECLARATION_REGEX.test(prefix) || XML_ROOT_TAG_REGEX.test(prefix);
}

/**
 * Identifica el tipo MIME real a partir de los *magic bytes* del buffer.
 * Devuelve `null` para formatos no permitidos (SVG, GIF, video, binarios desconocidos).
 */
export function detectMimeFromMagicBytes(
  input: BinaryInput,
): DetectedMagicMimeType | null {
  const bytes = toUint8Array(input);
  if (bytes.length === 0) {
    return null;
  }

  if (isPng(bytes)) {
    return "image/png";
  }

  if (isJpeg(bytes)) {
    return "image/jpeg";
  }

  if (isWebp(bytes)) {
    return "image/webp";
  }

  if (isAvif(bytes)) {
    return "image/avif";
  }

  if (isPdf(bytes)) {
    return "application/pdf";
  }

  if (isSafeXml(bytes)) {
    return "application/xml";
  }

  return null;
}

export type MagicBytesErrorCode =
  | "EMPTY_BUFFER"
  | "SVG_NOT_ALLOWED"
  | "XML_DECLARED_AS_IMAGE"
  | "DISALLOWED_BUCKET_MIME"
  | "UNSUPPORTED_SIGNATURE"
  | "MIME_MISMATCH";

export type MagicBytesVerificationResult =
  | {
      readonly ok: true;
      readonly declaredMimeType: AllowedStorageMimeType;
      readonly detectedMimeType: DetectedMagicMimeType;
    }
  | {
      readonly ok: false;
      readonly code: MagicBytesErrorCode;
      readonly reason: string;
      readonly detectedMimeType: DetectedMagicMimeType | null;
    };

function isCompatibleMime(
  declaredMime: string,
  detectedMime: DetectedMagicMimeType,
): boolean {
  if (declaredMime === "application/xml" || declaredMime === "text/xml") {
    return detectedMime === "application/xml";
  }
  return declaredMime === detectedMime;
}

/**
 * Verifica que los *magic bytes* del archivo coincidan con el tipo MIME
 * declarado y rechaza explícitamente SVG y XML disfrazados de imagen.
 */
export function verifyMagicBytes(
  input: BinaryInput,
  declaredMimeType: string,
): MagicBytesVerificationResult {
  const bytes = toUint8Array(input);
  if (bytes.length === 0) {
    return {
      ok: false,
      code: "EMPTY_BUFFER",
      reason: "El archivo está vacío (0 bytes).",
      detectedMimeType: null,
    };
  }

  const normalizedDeclared = normalizeMimeType(declaredMimeType);

  if (normalizedDeclared === "image/svg+xml" || isSvgPayload(bytes)) {
    return {
      ok: false,
      code: "SVG_NOT_ALLOWED",
      reason: "Los archivos SVG están prohibidos en ArtiumLabs Storage.",
      detectedMimeType: null,
    };
  }

  if (
    normalizedDeclared.startsWith("image/") &&
    startsWithXmlDeclaration(bytes)
  ) {
    return {
      ok: false,
      code: "XML_DECLARED_AS_IMAGE",
      reason:
        "Se rechazó un documento que inicia con '<?xml' declarado como imagen.",
      detectedMimeType: null,
    };
  }

  const detected = detectMimeFromMagicBytes(bytes);
  if (!detected) {
    return {
      ok: false,
      code: "UNSUPPORTED_SIGNATURE",
      reason:
        "La firma binaria del archivo no corresponde a ningún formato permitido.",
      detectedMimeType: null,
    };
  }

  if (!isCompatibleMime(normalizedDeclared, detected)) {
    return {
      ok: false,
      code: "MIME_MISMATCH",
      reason: `Discrepancia entre el MIME declarado ("${declaredMimeType}") y la firma binaria real ("${detected}").`,
      detectedMimeType: detected,
    };
  }

  return {
    ok: true,
    declaredMimeType: normalizedDeclared as AllowedStorageMimeType,
    detectedMimeType: detected,
  };
}

/**
 * Combina la verificación contra la lista blanca del bucket (`0005_storage.sql`)
 * con la inspección de *magic bytes* reales del archivo.
 */
export function verifyFileMagicBytesForBucket(
  bucket: StorageBucket,
  input: BinaryInput,
  declaredMimeType: string,
): MagicBytesVerificationResult {
  const normalizedDeclared = normalizeMimeType(declaredMimeType);

  if (normalizedDeclared === "image/svg+xml") {
    return {
      ok: false,
      code: "SVG_NOT_ALLOWED",
      reason: "Los archivos SVG están prohibidos en ArtiumLabs Storage.",
      detectedMimeType: null,
    };
  }

  if (!isAllowedMimeType(bucket, normalizedDeclared)) {
    return {
      ok: false,
      code: "DISALLOWED_BUCKET_MIME",
      reason: `El tipo MIME "${declaredMimeType}" no está permitido en el bucket "${bucket}".`,
      detectedMimeType: detectMimeFromMagicBytes(input),
    };
  }

  return verifyMagicBytes(input, normalizedDeclared);
}

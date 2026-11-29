import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ALL_STORAGE_BUCKETS,
  PRIVATE_STORAGE_BUCKETS,
  PUBLIC_STORAGE_BUCKETS,
  STORAGE_BUCKETS,
  getBucketConfig,
  isAllowedMimeType,
  isPrivateStorageBucket,
  isPublicStorageBucket,
  isStorageBucket,
  isWithinSizeLimit,
  validateFileMetadata,
  type StorageBucket,
} from "@/lib/storage/buckets";

const MB = 1024 * 1024;

describe("storage/buckets — espejo 1:1 de 0005_storage.sql", () => {
  it("define exactamente los 10 buckets (6 privados + 4 públicos)", () => {
    assert.equal(ALL_STORAGE_BUCKETS.length, 10);
    assert.equal(PRIVATE_STORAGE_BUCKETS.length, 6);
    assert.equal(PUBLIC_STORAGE_BUCKETS.length, 4);
    assert.equal(
      PRIVATE_STORAGE_BUCKETS.length + PUBLIC_STORAGE_BUCKETS.length,
      ALL_STORAGE_BUCKETS.length,
    );
    assert.deepEqual(
      [...PUBLIC_STORAGE_BUCKETS].sort(),
      ["artworks", "artworks-media", "avatars", "awards"].sort(),
    );
    assert.deepEqual(
      [...PRIVATE_STORAGE_BUCKETS].sort(),
      [
        "coa-pdfs",
        "course_content",
        "deal-attachments",
        "kyc-documents",
        "order-invoices",
        "transfer-proofs",
      ].sort(),
    );
  });

  it("espeja límites de tamaño y MIME exactos de 0005_storage.sql", () => {
    const expected: Record<
      StorageBucket,
      {
        public: boolean;
        maxSizeBytes: number;
        allowedMimeTypes: readonly string[];
        writable: boolean;
        upsertAllowed: boolean;
        writeMode: "client" | "server-only";
      }
    > = {
      avatars: {
        public: true,
        maxSizeBytes: 5 * MB,
        allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
        writable: true,
        upsertAllowed: true,
        writeMode: "client",
      },
      artworks: {
        public: true,
        maxSizeBytes: 8 * MB,
        allowedMimeTypes: ["image/webp", "image/jpeg", "image/png", "image/avif"],
        writable: true,
        upsertAllowed: true,
        writeMode: "client",
      },
      "artworks-media": {
        public: true,
        maxSizeBytes: 8 * MB,
        allowedMimeTypes: ["image/webp", "image/jpeg", "image/png", "image/avif"],
        writable: false,
        upsertAllowed: false,
        writeMode: "server-only",
      },
      awards: {
        public: true,
        maxSizeBytes: 2 * MB,
        allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
        writable: false,
        upsertAllowed: false,
        writeMode: "server-only",
      },
      "kyc-documents": {
        public: false,
        maxSizeBytes: 10 * MB,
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
        maxSizeBytes: 25 * MB,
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
        maxSizeBytes: 5 * MB,
        allowedMimeTypes: ["application/pdf"],
        writable: true,
        upsertAllowed: false,
        writeMode: "server-only",
      },
      "deal-attachments": {
        public: false,
        maxSizeBytes: 10 * MB,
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
        maxSizeBytes: 10 * MB,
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
        maxSizeBytes: 5 * MB,
        allowedMimeTypes: ["application/pdf", "application/xml", "text/xml"],
        writable: true,
        upsertAllowed: false,
        writeMode: "server-only",
      },
    };

    for (const bucket of ALL_STORAGE_BUCKETS) {
      const actual = getBucketConfig(bucket);
      assert.deepEqual(actual, expected[bucket], `Discrepancia en bucket ${bucket}`);
    }
  });

  it("prohíbe image/svg+xml, video/* e image/gif en todos los buckets", () => {
    const forbiddenMimes = [
      "image/svg+xml",
      "image/svg+xml; charset=utf-8",
      "video/mp4",
      "video/webm",
      "video/quicktime",
      "image/gif",
      "text/html",
      "application/javascript",
    ];

    for (const bucket of ALL_STORAGE_BUCKETS) {
      for (const mime of forbiddenMimes) {
        assert.equal(
          isAllowedMimeType(bucket, mime),
          false,
          `${bucket} no debería permitir ${mime}`,
        );
      }
    }
  });

  it("valida type guards de buckets", () => {
    assert.equal(isStorageBucket("avatars"), true);
    assert.equal(isStorageBucket("unknown-bucket"), false);
    assert.equal(isPublicStorageBucket("artworks"), true);
    assert.equal(isPublicStorageBucket("kyc-documents"), false);
    assert.equal(isPrivateStorageBucket("kyc-documents"), true);
    assert.equal(isPrivateStorageBucket("avatars"), false);
  });

  it("valida límites de tamaño en frontera y valores inválidos", () => {
    assert.equal(isWithinSizeLimit("avatars", 1), true);
    assert.equal(isWithinSizeLimit("avatars", 5 * MB), true);
    assert.equal(isWithinSizeLimit("avatars", 5 * MB + 1), false);
    assert.equal(isWithinSizeLimit("avatars", 0), false);
    assert.equal(isWithinSizeLimit("avatars", -100), false);
    assert.equal(isWithinSizeLimit("avatars", Number.NaN), false);
    assert.equal(isWithinSizeLimit("avatars", Number.POSITIVE_INFINITY), false);
  });

  it("validateFileMetadata rechaza buckets legados solo lectura y acepta archivos válidos", () => {
    const legacyMedia = validateFileMetadata("artworks-media", {
      mimeType: "image/webp",
      sizeBytes: 1024,
    });
    assert.equal(legacyMedia.ok, false);
    if (!legacyMedia.ok) {
      assert.equal(legacyMedia.code, "BUCKET_READ_ONLY");
    }

    const legacyAwards = validateFileMetadata("awards", {
      mimeType: "image/png",
      sizeBytes: 1024,
    });
    assert.equal(legacyAwards.ok, false);
    if (!legacyAwards.ok) {
      assert.equal(legacyAwards.code, "BUCKET_READ_ONLY");
    }

    const tooLarge = validateFileMetadata("coa-pdfs", {
      mimeType: "application/pdf",
      sizeBytes: STORAGE_BUCKETS["coa-pdfs"].maxSizeBytes + 1,
    });
    assert.equal(tooLarge.ok, false);
    if (!tooLarge.ok) {
      assert.equal(tooLarge.code, "FILE_TOO_LARGE");
    }

    const validXml = validateFileMetadata("order-invoices", {
      mimeType: "text/xml; charset=utf-8",
      sizeBytes: 2048,
    });
    assert.equal(validXml.ok, true);
    if (validXml.ok) {
      assert.equal(validXml.normalizedMimeType, "text/xml");
    }
  });
});

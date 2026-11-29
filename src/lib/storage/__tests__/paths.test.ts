import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import * as pathsModule from "@/lib/storage/paths";
import {
  buildArtworkPath,
  buildAvatarPath,
  buildCourseContentPath,
  buildDealAttachmentPath,
  buildKycDocumentPath,
  buildTransferProofPath,
  isSafeRelativeStoragePath,
  isValidStoragePathForBucket,
  validateRelativeStoragePath,
  validateStoragePathForBucket,
} from "@/lib/storage/paths";
import * as serverPathsModule from "@/lib/storage/paths.server";
import {
  buildCoaPdfPath,
  buildOrderInvoicePath,
} from "@/lib/storage/paths.server";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const ARTWORK_ID = "22222222-2222-4222-8222-222222222222";
const COURSE_ID = "33333333-3333-4333-8333-333333333333";
const DEAL_ROOM_ID = "44444444-4444-4444-8444-444444444444";
const TRANSFER_ID = "55555555-5555-4555-8555-555555555555";
const ORDER_ID = "66666666-6666-4666-8666-666666666666";

describe("storage/paths y paths.server — separación cliente/servidor y legados (AGENTS §5.2)", () => {
  it("declara import 'server-only'; en la primera línea de paths.server.ts", () => {
    const filePath = resolve(process.cwd(), "src/lib/storage/paths.server.ts");
    const firstLine = readFileSync(filePath, "utf-8").split("\n", 1)[0]?.trim();
    assert.equal(firstLine, "import 'server-only';");
  });

  it("no expone builders de escritura para legados ni buckets server-only en paths.ts", () => {
    const exportedPathsKeys = Object.keys(pathsModule);
    assert.equal(exportedPathsKeys.includes("buildCoaPdfPath"), false);
    assert.equal(exportedPathsKeys.includes("buildOrderInvoicePath"), false);
    assert.equal(exportedPathsKeys.includes("buildArtworksMediaPath"), false);
    assert.equal(exportedPathsKeys.includes("buildAwardPath"), false);
    assert.equal(exportedPathsKeys.includes("buildAwardsPath"), false);

    const exportedServerKeys = Object.keys(serverPathsModule).sort();
    assert.deepEqual(exportedServerKeys, [
      "buildCoaPdfPath",
      "buildOrderInvoicePath",
    ]);
  });

  it("genera rutas válidas para todos los buckets escribibles (cliente y servidor)", () => {
    const avatarPath = buildAvatarPath({
      userId: USER_ID.toUpperCase(),
      kind: "avatar",
      ext: "webp",
    });
    assert.equal(isValidStoragePathForBucket("avatars", avatarPath), true);
    assert.match(avatarPath, new RegExp(`^${USER_ID}/avatar-[0-9a-f-]+\\.webp$`));

    const coverPath = buildAvatarPath({
      userId: USER_ID,
      kind: "cover",
      ext: "jpg",
    });
    assert.equal(isValidStoragePathForBucket("avatars", coverPath), true);
    assert.match(coverPath, new RegExp(`^${USER_ID}/cover-[0-9a-f-]+\\.jpg$`));

    const artworkPath = buildArtworkPath({ userId: USER_ID, ext: "avif" });
    assert.equal(isValidStoragePathForBucket("artworks", artworkPath), true);

    const coursePath = buildCourseContentPath({
      courseId: COURSE_ID,
      ext: "pdf",
    });
    assert.equal(isValidStoragePathForBucket("course_content", coursePath), true);

    const previewPath = buildCourseContentPath({
      courseId: COURSE_ID,
      ext: "png",
      isPreview: true,
    });
    assert.equal(isValidStoragePathForBucket("course_content", previewPath), true);
    assert.match(previewPath, new RegExp(`^${COURSE_ID}/preview/[0-9a-f-]+\\.png$`));

    const coaPath = buildCoaPdfPath({ artworkId: ARTWORK_ID, version: 2 });
    assert.equal(coaPath, `${ARTWORK_ID}/coa-v2.pdf`);
    assert.equal(isValidStoragePathForBucket("coa-pdfs", coaPath), true);

    const dealPath = buildDealAttachmentPath({
      dealRoomId: DEAL_ROOM_ID,
      ext: "pdf",
    });
    assert.equal(isValidStoragePathForBucket("deal-attachments", dealPath), true);

    const transferPath = buildTransferProofPath({
      transferId: TRANSFER_ID,
      ext: "jpeg",
    });
    assert.equal(isValidStoragePathForBucket("transfer-proofs", transferPath), true);

    const invoicePath = buildOrderInvoicePath({
      userId: USER_ID,
      orderId: ORDER_ID,
      ext: "xml",
    });
    assert.equal(invoicePath, `${USER_ID}/${ORDER_ID}.xml`);
    assert.equal(isValidStoragePathForBucket("order-invoices", invoicePath), true);

    const invoiceUuidPath = buildOrderInvoicePath({
      userId: USER_ID,
      ext: "pdf",
    });
    assert.equal(
      isValidStoragePathForBucket("order-invoices", invoiceUuidPath),
      true,
    );
  });

  it("genera rutas KYC únicas con UUID para evitar colisión 409 con upsert: false", () => {
    const first = buildKycDocumentPath({
      userId: USER_ID,
      docType: "dpi-front",
      ext: "jpg",
    });
    const second = buildKycDocumentPath({
      userId: USER_ID,
      docType: "dpi-front",
      ext: "jpg",
    });

    assert.notEqual(first, second);
    assert.equal(isValidStoragePathForBucket("kyc-documents", first), true);
    assert.equal(isValidStoragePathForBucket("kyc-documents", second), true);
  });

  it("rechaza IDs no-UUID y versiones COA inválidas en los builders", () => {
    assert.throws(() =>
      buildAvatarPath({ userId: "not-a-uuid", kind: "avatar", ext: "png" }),
    );
    assert.throws(() =>
      buildKycDocumentPath({
        userId: "../admin",
        docType: "dpi-front",
        ext: "pdf",
      }),
    );
    assert.throws(() => buildCoaPdfPath({ artworkId: ARTWORK_ID, version: 0 }));
    assert.throws(() => buildCoaPdfPath({ artworkId: ARTWORK_ID, version: -1 }));
    assert.throws(() => buildCoaPdfPath({ artworkId: ARTWORK_ID, version: 1.5 }));
  });
});

describe("storage/paths — seguridad contra traversal, URLs absolutas y caracteres peligrosos", () => {
  it("rechaza path traversal, rutas absolutas, backslashes, bytes nulos y URLs completas", () => {
    const maliciousPaths: ReadonlyArray<{ path: string; expectedCode: string }> = [
      { path: "", expectedCode: "EMPTY_PATH" },
      { path: "   ", expectedCode: "EMPTY_PATH" },
      {
        path: `/${USER_ID}/coa-v1.pdf`,
        expectedCode: "ABSOLUTE_PATH_NOT_ALLOWED",
      },
      {
        path: `${USER_ID}/../${ARTWORK_ID}/coa-v1.pdf`,
        expectedCode: "PATH_TRAVERSAL",
      },
      {
        path: `../${ARTWORK_ID}/coa-v1.pdf`,
        expectedCode: "PATH_TRAVERSAL",
      },
      {
        path: `${USER_ID}/./file.pdf`,
        expectedCode: "PATH_TRAVERSAL",
      },
      {
        path: `${USER_ID}//file.pdf`,
        expectedCode: "PATH_TRAVERSAL",
      },
      {
        path: `${USER_ID}\\file.pdf`,
        expectedCode: "BACKSLASH_NOT_ALLOWED",
      },
      {
        path: `${USER_ID}/file.pdf\0.png`,
        expectedCode: "INVALID_CHARACTERS",
      },
      {
        path: `${USER_ID}/%2e%2e/secret.pdf`,
        expectedCode: "INVALID_CHARACTERS",
      },
      {
        path: `https://example.supabase.co/storage/v1/object/sign/coa-pdfs/${ARTWORK_ID}/coa-v1.pdf?token=abc`,
        expectedCode: "FULL_URL_NOT_ALLOWED",
      },
      {
        path: `http://artiumlabs.lat/${ARTWORK_ID}/coa-v1.pdf`,
        expectedCode: "FULL_URL_NOT_ALLOWED",
      },
      {
        path: `//cdn.artiumlabs.lat/${ARTWORK_ID}/coa-v1.pdf`,
        expectedCode: "FULL_URL_NOT_ALLOWED",
      },
      {
        path: `${ARTWORK_ID}/coa-v1.pdf?token=secret`,
        expectedCode: "INVALID_CHARACTERS",
      },
    ];

    for (const { path, expectedCode } of maliciousPaths) {
      const result = validateRelativeStoragePath(path);
      assert.equal(result.ok, false, `Debió rechazar "${path}"`);
      assert.equal(isSafeRelativeStoragePath(path), false);
      if (!result.ok) {
        assert.equal(result.code, expectedCode, `Código inesperado para "${path}"`);
      }
    }
  });

  it("rechaza formatos o extensiones que no corresponden al bucket", () => {
    assert.equal(
      isValidStoragePathForBucket("coa-pdfs", `${ARTWORK_ID}/coa-v1.png`),
      false,
    );
    assert.equal(
      isValidStoragePathForBucket("coa-pdfs", `${ARTWORK_ID}/coa-v0.pdf`),
      false,
    );
    assert.equal(
      isValidStoragePathForBucket("avatars", `${USER_ID}/avatar-${ORDER_ID}.svg`),
      false,
    );
    assert.equal(
      isValidStoragePathForBucket("order-invoices", `${USER_ID}/${ORDER_ID}.png`),
      false,
    );
    assert.equal(
      isValidStoragePathForBucket("kyc-documents", `${USER_ID}/dpi-front.jpg`),
      false,
    );
    const badPrefix = validateStoragePathForBucket(
      "transfer-proofs",
      `not-a-uuid/${ORDER_ID}.pdf`,
    );
    assert.equal(badPrefix.ok, false);
    if (!badPrefix.ok) {
      assert.equal(badPrefix.code, "INVALID_BUCKET_PATH_FORMAT");
    }
  });
});

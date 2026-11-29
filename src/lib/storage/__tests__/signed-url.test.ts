import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  PRIVATE_STORAGE_BUCKETS,
  PUBLIC_STORAGE_BUCKETS,
} from "@/lib/storage/buckets";
import {
  PRIVATE_BUCKET_CLIENT_MAP,
  SIGNED_URL_TTL_SECONDS,
  createPrivateSignedUrl,
  resolveSignedUrlTarget,
} from "@/lib/storage/signed-url";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

describe("storage/signed-url — contrato de TTL=60s, mapa bucket->cliente y validación sin red", () => {
  it("declara import 'server-only'; en la primera línea del archivo protegido", () => {
    const filePath = resolve(process.cwd(), "src/lib/storage/signed-url.ts");
    const firstLine = readFileSync(filePath, "utf-8").split("\n", 1)[0]?.trim();
    assert.equal(firstLine, "import 'server-only';");
  });

  it("mantiene TTL fijo de 60 segundos", () => {
    assert.equal(SIGNED_URL_TTL_SECONDS, 60);
  });

  it("mapea exactamente los 6 buckets privados a 'user' (RLS) vs 'admin' (kyc-documents) y congela el mapa", () => {
    assert.equal(Object.isFrozen(PRIVATE_BUCKET_CLIENT_MAP), true);
    assert.deepEqual(
      Object.keys(PRIVATE_BUCKET_CLIENT_MAP).sort(),
      [...PRIVATE_STORAGE_BUCKETS].sort(),
    );

    assert.equal(PRIVATE_BUCKET_CLIENT_MAP["coa-pdfs"], "user");
    assert.equal(PRIVATE_BUCKET_CLIENT_MAP["deal-attachments"], "user");
    assert.equal(PRIVATE_BUCKET_CLIENT_MAP["transfer-proofs"], "user");
    assert.equal(PRIVATE_BUCKET_CLIENT_MAP["order-invoices"], "user");
    assert.equal(PRIVATE_BUCKET_CLIENT_MAP.course_content, "user");
    assert.equal(PRIVATE_BUCKET_CLIENT_MAP["kyc-documents"], "admin");
  });

  it("resuelve rutas válidas para cada bucket privado con TTL=60s", () => {
    const validCases = [
      {
        bucket: "coa-pdfs",
        path: `${UUID_A}/coa-v1.pdf`,
        expectedClient: "user",
      },
      {
        bucket: "deal-attachments",
        path: `${UUID_A}/${UUID_B}.pdf`,
        expectedClient: "user",
      },
      {
        bucket: "transfer-proofs",
        path: `${UUID_A}/${UUID_B}.jpg`,
        expectedClient: "user",
      },
      {
        bucket: "order-invoices",
        path: `${UUID_A}/${UUID_B}.xml`,
        expectedClient: "user",
      },
      {
        bucket: "course_content",
        path: `${UUID_A}/preview/${UUID_B}.pdf`,
        expectedClient: "user",
      },
      {
        bucket: "kyc-documents",
        path: `${UUID_A}/dpi-front-${UUID_B}.jpg`,
        expectedClient: "admin",
      },
    ] as const;

    for (const testCase of validCases) {
      const target = resolveSignedUrlTarget(testCase.bucket, testCase.path);
      assert.equal(target.bucket, testCase.bucket);
      assert.equal(target.path, testCase.path);
      assert.equal(target.clientKind, testCase.expectedClient);
      assert.equal(target.expiresInSeconds, 60);
    }
  });

  it("rechaza buckets públicos y desconocidos", () => {
    for (const publicBucket of PUBLIC_STORAGE_BUCKETS) {
      assert.throws(
        () => resolveSignedUrlTarget(publicBucket, `${UUID_A}/${UUID_B}.webp`),
        /buckets privados/i,
      );
    }
    assert.throws(
      () => resolveSignedUrlTarget("inexistente", `${UUID_A}/${UUID_B}.pdf`),
      /buckets privados/i,
    );
  });

  it("rechaza path traversal, URLs completas y rutas inválidas antes de llamar a Supabase", async () => {
    const badPaths = [
      `https://demo.supabase.co/storage/v1/object/sign/coa-pdfs/${UUID_A}/coa-v1.pdf?token=xyz`,
      `${UUID_A}/../${UUID_B}/coa-v1.pdf`,
      `/${UUID_A}/coa-v1.pdf`,
      `${UUID_A}\\coa-v1.pdf`,
      `${UUID_A}/coa-v1.png`,
      "",
    ];

    for (const badPath of badPaths) {
      assert.throws(() => resolveSignedUrlTarget("coa-pdfs", badPath));
      await assert.rejects(() =>
        createPrivateSignedUrl({ bucket: "coa-pdfs", path: badPath }),
      );
    }
  });
});

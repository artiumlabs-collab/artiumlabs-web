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
  _createPrivateSignedUrlWithDeps,
  createPrivateSignedUrl,
  resolveSignedUrlTarget,
  type SignedUrlAdminClient,
  type SignedUrlDependencies,
  type SignedUrlUserClient,
} from "@/lib/storage/signed-url";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";
const KYC_PATH = `${UUID_A}/dpi-front-${UUID_B}.jpg`;
const COA_PATH = `${UUID_A}/coa-v1.pdf`;

interface MockDepsOptions {
  readonly user: { id: string } | null;
  readonly authError?: { message: string } | null;
  readonly isAdmin?: boolean | null;
  readonly rpcError?: { message: string } | null;
  readonly signedUrlResponse?: {
    data: { signedUrl: string } | null;
    error: { message: string } | null;
  };
}

function createMockDeps(options: MockDepsOptions) {
  let adminClientCalls = 0;
  let userClientCalls = 0;
  let rpcCalls = 0;
  const signCalls: Array<{
    client: "user" | "admin";
    bucket: string;
    path: string;
    expiresIn: number;
    download: boolean | undefined;
  }> = [];

  const defaultResponse = options.signedUrlResponse ?? {
    data: { signedUrl: "https://example.supabase.co/storage/v1/object/sign/mock?token=t" },
    error: null,
  };

  const userClient: SignedUrlUserClient = {
    auth: {
      async getUser() {
        return {
          data: { user: options.user },
          error: options.authError ?? null,
        };
      },
    },
    rpc() {
      rpcCalls += 1;
      return Promise.resolve({
        data: options.isAdmin ?? false,
        error: options.rpcError ?? null,
      });
    },
    storage: {
      from(bucket: string) {
        return {
          async createSignedUrl(path, expiresIn, opts) {
            signCalls.push({
              client: "user",
              bucket,
              path,
              expiresIn,
              download: opts?.download,
            });
            return defaultResponse;
          },
        };
      },
    },
  };

  const adminClient: SignedUrlAdminClient = {
    storage: {
      from(bucket: string) {
        return {
          async createSignedUrl(path, expiresIn, opts) {
            signCalls.push({
              client: "admin",
              bucket,
              path,
              expiresIn,
              download: opts?.download,
            });
            return defaultResponse;
          },
        };
      },
    },
  };

  const deps: SignedUrlDependencies = {
    async getUserClient() {
      userClientCalls += 1;
      return userClient;
    },
    getAdminClient() {
      adminClientCalls += 1;
      return adminClient;
    },
  };

  return {
    deps,
    getCounts: () => ({ adminClientCalls, userClientCalls, rpcCalls }),
    signCalls,
  };
}

describe("storage/signed-url — contrato de TTL=60s, exhaustividad y validación sin red", () => {
  it("declara import 'server-only'; en la primera línea del archivo protegido", () => {
    const filePath = resolve(process.cwd(), "src/lib/storage/signed-url.ts");
    const firstLine = readFileSync(filePath, "utf-8").split("\n", 1)[0]?.trim();
    assert.equal(firstLine, "import 'server-only';");
  });

  it("mantiene TTL fijo de 60 segundos", () => {
    assert.equal(SIGNED_URL_TTL_SECONDS, 60);
  });

  it("exhaustividad: cubre exactamente los 6 buckets privados y rechaza los 4 públicos", () => {
    assert.equal(Object.isFrozen(PRIVATE_BUCKET_CLIENT_MAP), true);
    assert.equal(PRIVATE_STORAGE_BUCKETS.length, 6);
    assert.equal(PUBLIC_STORAGE_BUCKETS.length, 4);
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

  it("resuelve rutas válidas para cada bucket privado con TTL=60s", () => {
    const validCases = [
      {
        bucket: "coa-pdfs",
        path: COA_PATH,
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
        path: KYC_PATH,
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

  it("rechaza path traversal, URLs completas y rutas inválidas antes de llamar a Supabase", async () => {
    const badPaths = [
      `https://demo.supabase.co/storage/v1/object/sign/coa-pdfs/${COA_PATH}?token=xyz`,
      `${UUID_A}/../${UUID_B}/coa-v1.pdf`,
      `/${COA_PATH}`,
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

describe("storage/signed-url — B1/B2 guard assertAdminCaller y hardening de errores", () => {
  it("sin sesión (user: null): lanza 'No autenticado.' y createAdminClient NO se llama (0 llamadas)", async () => {
    const mock = createMockDeps({ user: null });

    await assert.rejects(
      () =>
        _createPrivateSignedUrlWithDeps(
          { bucket: "kyc-documents", path: KYC_PATH },
          mock.deps,
        ),
      /^Error: No autenticado\.$/,
    );

    const counts = mock.getCounts();
    assert.equal(counts.userClientCalls, 1);
    assert.equal(counts.rpcCalls, 0);
    assert.equal(counts.adminClientCalls, 0);
    assert.equal(mock.signCalls.length, 0);
  });

  it("sesión no-admin (rpc('is_admin') === false): lanza 'No autorizado.' y createAdminClient NO se llama (0 llamadas)", async () => {
    const mock = createMockDeps({
      user: { id: UUID_A },
      isAdmin: false,
    });

    await assert.rejects(
      () =>
        _createPrivateSignedUrlWithDeps(
          { bucket: "kyc-documents", path: KYC_PATH },
          mock.deps,
        ),
      /^Error: No autorizado\.$/,
    );

    const counts = mock.getCounts();
    assert.equal(counts.userClientCalls, 1);
    assert.equal(counts.rpcCalls, 1);
    assert.equal(counts.adminClientCalls, 0);
    assert.equal(mock.signCalls.length, 0);
  });

  it("error en rpc('is_admin'): lanza 'No autorizado.' y createAdminClient NO se llama (0 llamadas)", async () => {
    const mock = createMockDeps({
      user: { id: UUID_A },
      isAdmin: true,
      rpcError: { message: "permission denied" },
    });

    await assert.rejects(
      () =>
        _createPrivateSignedUrlWithDeps(
          { bucket: "kyc-documents", path: KYC_PATH },
          mock.deps,
        ),
      /^Error: No autorizado\.$/,
    );

    assert.equal(mock.getCounts().adminClientCalls, 0);
  });

  it("sesión admin (rpc('is_admin') === true): firma con TTL 60 y llama createAdminClient exactamente 1 vez", async () => {
    const mock = createMockDeps({
      user: { id: UUID_A },
      isAdmin: true,
    });

    const result = await _createPrivateSignedUrlWithDeps(
      { bucket: "kyc-documents", path: KYC_PATH },
      mock.deps,
    );

    assert.equal(result.bucket, "kyc-documents");
    assert.equal(result.path, KYC_PATH);
    assert.equal(result.clientKind, "admin");
    assert.equal(result.expiresInSeconds, 60);
    assert.match(result.signedUrl, /^https:\/\//);

    const counts = mock.getCounts();
    assert.equal(counts.userClientCalls, 1);
    assert.equal(counts.rpcCalls, 1);
    assert.equal(counts.adminClientCalls, 1);
    assert.equal(mock.signCalls.length, 1);
    assert.deepEqual(mock.signCalls[0], {
      client: "admin",
      bucket: "kyc-documents",
      path: KYC_PATH,
      expiresIn: 60,
      download: undefined,
    });
  });

  it("bucket 'user' (coa-pdfs): usa cliente autenticado RLS, nunca llama createAdminClient y respeta download boolean", async () => {
    const mock = createMockDeps({
      user: { id: UUID_A },
      isAdmin: false,
    });

    const result = await _createPrivateSignedUrlWithDeps(
      { bucket: "coa-pdfs", path: COA_PATH, download: true },
      mock.deps,
    );

    assert.equal(result.clientKind, "user");
    assert.equal(result.expiresInSeconds, 60);
    assert.equal(mock.getCounts().adminClientCalls, 0);
    assert.equal(mock.getCounts().rpcCalls, 0);
    assert.deepEqual(mock.signCalls[0], {
      client: "user",
      bucket: "coa-pdfs",
      path: COA_PATH,
      expiresIn: 60,
      download: true,
    });
  });

  it("cuando createSignedUrl falla, lanza error genérico sin filtrar bucket, path ni error crudo", async () => {
    const rawDetail = "internal_storage_error_xyz_secret";
    const mock = createMockDeps({
      user: { id: UUID_A },
      signedUrlResponse: {
        data: null,
        error: { message: rawDetail },
      },
    });

    const loggedCalls: unknown[][] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      loggedCalls.push(args);
    };

    try {
      await assert.rejects(
        () =>
          _createPrivateSignedUrlWithDeps(
            { bucket: "coa-pdfs", path: COA_PATH },
            mock.deps,
          ),
        (err: unknown) => {
          assert.ok(err instanceof Error);
          assert.equal(err.message, "No se pudo generar el enlace temporal del archivo.");
          assert.equal(err.message.includes("coa-pdfs"), false);
          assert.equal(err.message.includes(COA_PATH), false);
          assert.equal(err.message.includes(rawDetail), false);
          return true;
        },
      );
      assert.equal(loggedCalls.length, 1);
    } finally {
      console.error = originalError;
    }
  });
});

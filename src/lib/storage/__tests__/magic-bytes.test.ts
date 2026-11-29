import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectMimeFromMagicBytes,
  isSvgPayload,
  verifyFileMagicBytesForBucket,
  verifyMagicBytes,
} from "@/lib/storage/magic-bytes";

const encoder = new TextEncoder();

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG_BYTES = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, // RIFF
  0x24, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, // WEBP
  0x56, 0x50, 0x38, 0x20,
]);
const AVIF_MAJOR_BYTES = new Uint8Array([
  0x00, 0x00, 0x00, 0x18,
  0x66, 0x74, 0x79, 0x70, // ftyp
  0x61, 0x76, 0x69, 0x66, // avif
  0x00, 0x00, 0x00, 0x00,
  0x6d, 0x69, 0x66, 0x31,
  0x61, 0x76, 0x69, 0x66,
]);
const AVIF_COMPAT_MIF1_BYTES = new Uint8Array([
  0x00, 0x00, 0x00, 0x1c,
  0x66, 0x74, 0x79, 0x70, // ftyp
  0x6d, 0x69, 0x66, 0x31, // mif1
  0x00, 0x00, 0x00, 0x00,
  0x6d, 0x69, 0x61, 0x66, // miaf
  0x61, 0x76, 0x69, 0x66, // avif (compatible brand)
  0x4d, 0x41, 0x31, 0x42,
]);
const MP4_BYTES = new Uint8Array([
  0x00, 0x00, 0x00, 0x14,
  0x66, 0x74, 0x79, 0x70, // ftyp
  0x69, 0x73, 0x6f, 0x6d, // isom
  0x00, 0x00, 0x02, 0x00,
  0x6d, 0x70, 0x34, 0x31, // mp41
]);
const GIF_BYTES = encoder.encode("GIF89a\x01\x00\x01\x00");
const PDF_BYTES = encoder.encode("%PDF-1.7\n% ArtiumLabs COA\n");
const FEL_XML_BYTES = encoder.encode(
  '<?xml version="1.0" encoding="UTF-8"?><dte:GTDocumento Version="0.1"></dte:GTDocumento>',
);
const FEL_XML_WITH_BOM = new Uint8Array([0xef, 0xbb, 0xbf, ...FEL_XML_BYTES]);

describe("storage/magic-bytes — firmas reales de 0005_storage.sql", () => {
  it("detecta y verifica JPEG, PNG, WebP, AVIF, PDF y XML FEL", () => {
    assert.equal(detectMimeFromMagicBytes(PNG_BYTES), "image/png");
    assert.equal(detectMimeFromMagicBytes(PNG_BYTES.buffer), "image/png");
    assert.equal(detectMimeFromMagicBytes(JPEG_BYTES), "image/jpeg");
    assert.equal(detectMimeFromMagicBytes(WEBP_BYTES), "image/webp");
    assert.equal(detectMimeFromMagicBytes(AVIF_MAJOR_BYTES), "image/avif");
    assert.equal(detectMimeFromMagicBytes(AVIF_COMPAT_MIF1_BYTES), "image/avif");
    assert.equal(detectMimeFromMagicBytes(PDF_BYTES), "application/pdf");
    assert.equal(detectMimeFromMagicBytes(FEL_XML_BYTES), "application/xml");
    assert.equal(detectMimeFromMagicBytes(FEL_XML_WITH_BOM), "application/xml");

    assert.equal(verifyMagicBytes(PNG_BYTES, "image/png").ok, true);
    assert.equal(verifyMagicBytes(JPEG_BYTES, "image/jpeg").ok, true);
    assert.equal(verifyMagicBytes(WEBP_BYTES, "image/webp").ok, true);
    assert.equal(verifyMagicBytes(AVIF_MAJOR_BYTES, "image/avif").ok, true);
    assert.equal(verifyMagicBytes(AVIF_COMPAT_MIF1_BYTES, "image/avif").ok, true);
    assert.equal(verifyMagicBytes(PDF_BYTES, "application/pdf").ok, true);
    assert.equal(verifyMagicBytes(FEL_XML_BYTES, "application/xml").ok, true);
    assert.equal(verifyMagicBytes(FEL_XML_BYTES, "text/xml; charset=utf-8").ok, true);
  });

  it("rechaza explícitamente SVG en todas sus variantes (incluyendo SVG renombrado a .png)", () => {
    const svgRaw = encoder.encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    const svgXml = encoder.encode(
      '<?xml version="1.0" encoding="UTF-8"?><svg viewBox="0 0 10 10"></svg>',
    );
    const svgDoctype = encoder.encode(
      '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><svg/>',
    );
    const xmlAsImage = encoder.encode('<?xml version="1.0"?><nota>hola</nota>');

    assert.equal(isSvgPayload(svgRaw), true);
    assert.equal(isSvgPayload(svgXml), true);
    assert.equal(isSvgPayload(svgDoctype), true);
    assert.equal(isSvgPayload(PNG_BYTES), false);

    const svgSpoofedAsPng = verifyMagicBytes(svgRaw, "image/png");
    assert.equal(svgSpoofedAsPng.ok, false);
    if (!svgSpoofedAsPng.ok) {
      assert.equal(svgSpoofedAsPng.code, "SVG_NOT_ALLOWED");
    }

    const svgDeclaredAsXml = verifyMagicBytes(svgXml, "application/xml");
    assert.equal(svgDeclaredAsXml.ok, false);
    if (!svgDeclaredAsXml.ok) {
      assert.equal(svgDeclaredAsXml.code, "SVG_NOT_ALLOWED");
    }

    const svgDoctypeAsJpeg = verifyMagicBytes(svgDoctype, "image/jpeg");
    assert.equal(svgDoctypeAsJpeg.ok, false);
    if (!svgDoctypeAsJpeg.ok) {
      assert.equal(svgDoctypeAsJpeg.code, "SVG_NOT_ALLOWED");
    }

    const xmlDeclaredAsPng = verifyMagicBytes(xmlAsImage, "image/png");
    assert.equal(xmlDeclaredAsPng.ok, false);
    if (!xmlDeclaredAsPng.ok) {
      assert.equal(xmlDeclaredAsPng.code, "XML_DECLARED_AS_IMAGE");
    }
  });

  it("rechaza MIME falsificado, formatos no permitidos (GIF/MP4/HTML) y buffers vacíos", () => {
    const pngAsJpeg = verifyMagicBytes(PNG_BYTES, "image/jpeg");
    assert.equal(pngAsJpeg.ok, false);
    if (!pngAsJpeg.ok) {
      assert.equal(pngAsJpeg.code, "MIME_MISMATCH");
      assert.equal(pngAsJpeg.detectedMimeType, "image/png");
    }

    const pdfAsPng = verifyMagicBytes(PDF_BYTES, "image/png");
    assert.equal(pdfAsPng.ok, false);
    if (!pdfAsPng.ok) {
      assert.equal(pdfAsPng.code, "MIME_MISMATCH");
      assert.equal(pdfAsPng.detectedMimeType, "application/pdf");
    }

    const mp4AsAvif = verifyMagicBytes(MP4_BYTES, "image/avif");
    assert.equal(mp4AsAvif.ok, false);
    if (!mp4AsAvif.ok) {
      assert.equal(mp4AsAvif.code, "UNSUPPORTED_SIGNATURE");
    }

    const gifAsWebp = verifyMagicBytes(GIF_BYTES, "image/webp");
    assert.equal(gifAsWebp.ok, false);
    if (!gifAsWebp.ok) {
      assert.equal(gifAsWebp.code, "UNSUPPORTED_SIGNATURE");
    }

    const htmlAsXml = verifyMagicBytes(
      encoder.encode("<!DOCTYPE html><html><script>alert(1)</script></html>"),
      "application/xml",
    );
    assert.equal(htmlAsXml.ok, false);
    if (!htmlAsXml.ok) {
      assert.equal(htmlAsXml.code, "UNSUPPORTED_SIGNATURE");
    }

    const empty = verifyMagicBytes(new Uint8Array(0), "image/png");
    assert.equal(empty.ok, false);
    if (!empty.ok) {
      assert.equal(empty.code, "EMPTY_BUFFER");
    }
  });

  it("combina verificación de bucket + magic bytes en verifyFileMagicBytesForBucket", () => {
    assert.equal(
      verifyFileMagicBytesForBucket("coa-pdfs", PDF_BYTES, "application/pdf").ok,
      true,
    );

    const pngInCoa = verifyFileMagicBytesForBucket("coa-pdfs", PNG_BYTES, "image/png");
    assert.equal(pngInCoa.ok, false);
    if (!pngInCoa.ok) {
      assert.equal(pngInCoa.code, "DISALLOWED_BUCKET_MIME");
    }

    assert.equal(
      verifyFileMagicBytesForBucket("order-invoices", FEL_XML_BYTES, "application/xml").ok,
      true,
    );
  });

  it("acepta XML FEL exclusivamente en order-invoices y AVIF exclusivamente en artworks y artworks-media", () => {
    const allBuckets = [
      "avatars",
      "artworks",
      "artworks-media",
      "awards",
      "kyc-documents",
      "course_content",
      "coa-pdfs",
      "deal-attachments",
      "transfer-proofs",
      "order-invoices",
    ] as const;

    for (const bucket of allBuckets) {
      const appXml = verifyFileMagicBytesForBucket(
        bucket,
        FEL_XML_BYTES,
        "application/xml",
      );
      const textXml = verifyFileMagicBytesForBucket(
        bucket,
        FEL_XML_BYTES,
        "text/xml",
      );
      const avif = verifyFileMagicBytesForBucket(
        bucket,
        AVIF_MAJOR_BYTES,
        "image/avif",
      );

      if (bucket === "order-invoices") {
        assert.equal(appXml.ok, true);
        assert.equal(textXml.ok, true);
      } else {
        assert.equal(appXml.ok, false, `${bucket} no debe aceptar application/xml`);
        assert.equal(textXml.ok, false, `${bucket} no debe aceptar text/xml`);
      }

      if (bucket === "artworks" || bucket === "artworks-media") {
        assert.equal(avif.ok, true);
      } else {
        assert.equal(avif.ok, false, `${bucket} no debe aceptar image/avif`);
      }
    }
  });
});

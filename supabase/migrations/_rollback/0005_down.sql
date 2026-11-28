-- ============================================================================
-- ARTIUMLABS v3.1 — ROLLBACK MANUAL DE MIGRACIÓN 0005: SUPABASE STORAGE
-- Fecha: 2026-11-28
-- Uso: Ejecutar MANUALMENTE en el SQL Editor de Supabase únicamente si se
--      requiere revertir 0005_storage.sql. Este archivo vive en _rollback/
--      para evitar ejecución automática por Supabase CLI.
--
-- Acciones:
--   1. Elimina las 13 políticas st_* en storage.objects.
--   2. Restaura exactamente las 6 políticas originales heredadas de v2.
--   3. Restaura file_size_limit = NULL y allowed_mime_types = NULL en los
--      6 buckets originales (avatars, artworks, artworks-media, awards,
--      kyc-documents, course_content).
--   4. NO elimina los 4 buckets privados nuevos (coa-pdfs, deal-attachments,
--      transfer-proofs, order-invoices) para preservar objetos existentes y
--      evitar violaciones de FK; sin políticas cliente quedan cerrados a
--      anon/authenticated.
--
-- ARCHIVO PROTEGIDO (AGENTS §6): REQUIERE REVISIÓN HUMANA EXPLÍCITA ANTES DE MERGEAR.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ELIMINAR LAS 13 POLÍTICAS st_* DE 0005
-- ============================================================================

DROP POLICY IF EXISTS "st_avatars_owner_all"        ON storage.objects;
DROP POLICY IF EXISTS "st_artworks_owner_all"       ON storage.objects;
DROP POLICY IF EXISTS "st_kyc_owner_insert"         ON storage.objects;
DROP POLICY IF EXISTS "st_kyc_admin_select"         ON storage.objects;
DROP POLICY IF EXISTS "st_kyc_admin_delete"         ON storage.objects;
DROP POLICY IF EXISTS "st_coa_select"               ON storage.objects;
DROP POLICY IF EXISTS "st_deal_select"              ON storage.objects;
DROP POLICY IF EXISTS "st_deal_insert"              ON storage.objects;
DROP POLICY IF EXISTS "st_transfer_select"          ON storage.objects;
DROP POLICY IF EXISTS "st_transfer_insert"          ON storage.objects;
DROP POLICY IF EXISTS "st_invoices_select"          ON storage.objects;
DROP POLICY IF EXISTS "st_course_select"            ON storage.objects;
DROP POLICY IF EXISTS "st_course_instructor_manage" ON storage.objects;

-- ============================================================================
-- 2. RESTAURAR LAS 6 POLÍTICAS ORIGINALES EXACTAS (IDEMPOTENTE)
-- ============================================================================

DROP POLICY IF EXISTS "Artist Delete Media"    ON storage.objects;
DROP POLICY IF EXISTS "Artist Upload Media"    ON storage.objects;
DROP POLICY IF EXISTS "Artworks Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Avatar Public Access"   ON storage.objects;
DROP POLICY IF EXISTS "Avatar Update"          ON storage.objects;
DROP POLICY IF EXISTS "Avatar Upload"          ON storage.objects;

CREATE POLICY "Artist Delete Media"
  ON storage.objects
  FOR DELETE
  TO public
  USING (bucket_id = 'artworks' AND auth.uid() = owner);

CREATE POLICY "Artist Upload Media"
  ON storage.objects
  FOR INSERT
  TO public
  WITH CHECK (bucket_id = 'artworks' AND auth.role() = 'authenticated');

CREATE POLICY "Artworks Public Access"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'artworks');

CREATE POLICY "Avatar Public Access"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

CREATE POLICY "Avatar Update"
  ON storage.objects
  FOR UPDATE
  TO public
  USING (bucket_id = 'avatars' AND auth.uid() = owner);

CREATE POLICY "Avatar Upload"
  ON storage.objects
  FOR INSERT
  TO public
  WITH CHECK (bucket_id = 'avatars' AND auth.uid() = owner);

-- ============================================================================
-- 3. RESTAURAR LÍMITES Y MIME A NULL EN LOS 6 BUCKETS ORIGINALES
--    (NO se borran coa-pdfs, deal-attachments, transfer-proofs, order-invoices)
-- ============================================================================

UPDATE storage.buckets
SET file_size_limit    = NULL,
    allowed_mime_types = NULL
WHERE id IN (
  'avatars',
  'artworks',
  'artworks-media',
  'awards',
  'kyc-documents',
  'course_content'
);

COMMIT;

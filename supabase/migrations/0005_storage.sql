-- ============================================================================
-- ARTIUMLABS v3.1 — MIGRACIÓN 0005: SUPABASE STORAGE (BUCKETS, LÍMITES Y RLS)
-- Fecha: 2026-11-28
-- Propósito:
--   - Configurar límites de tamaño y MIME permitidos (sin SVG ni video) en los
--     6 buckets existentes y crear los 4 buckets privados nuevos:
--       Públicos (4): avatars (5 MB), artworks (8 MB), artworks-media (8 MB),
--                     awards (2 MB)
--       Privados (6): kyc-documents (10 MB), course_content (25 MB),
--                     coa-pdfs (5 MB), deal-attachments (10 MB),
--                     transfer-proofs (10 MB), order-invoices (5 MB)
--   - Retirar las 6 políticas heredadas de v2 en storage.objects y reemplazarlas
--     por 13 políticas granulares st_* (TO authenticated) por bucket y carpeta.
--   - Dejar artworks-media y awards sin políticas en storage.objects (legado:
--     solo lectura directa por /object/public/..., sin listado ni escritura).
--
-- CONTRATO DE RUTAS EN BUCKETS PRIVADOS:
--   - Las columnas *_url en tablas de base de datos (dpi_*_url, coa_pdf_url,
--     attachment_url, bank_transfer_proof_url, fel_invoice_url, etc.) guardan
--     EXCLUSIVAMENTE la ruta relativa dentro del bucket, nunca una Signed URL.
--   - Las Signed URLs (TTL 60 s) se generan únicamente en servidor con
--     service_role tras validar autorización.
--   - Los límites de tamaño y MIME no son retroactivos sobre objetos heredados;
--     bloquean únicamente nuevas subidas (incluyendo video/* e image/svg+xml).
--
-- NOTA: PROHIBIDO ejecutar ALTER TABLE storage.objects en esta migración
-- (RLS ya está activo en Supabase y el rol de migración no es dueño de la tabla).
--
-- ARCHIVO PROTEGIDO (AGENTS §6): REQUIERE REVISIÓN HUMANA EXPLÍCITA ANTES DE MERGEAR.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 5.0 GUARDAS PREVIAS
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NULL
     OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION '0005: falta el esquema storage (storage.buckets / storage.objects).';
  END IF;

  IF to_regclass('public.kyc_verifications') IS NULL
     OR to_regclass('public.certifications') IS NULL
     OR to_regclass('public.artworks') IS NULL
     OR to_regclass('public.deal_rooms') IS NULL
     OR to_regclass('public.ownership_transfers') IS NULL
     OR to_regclass('public.courses') IS NULL
     OR to_regclass('public.course_enrollments') IS NULL THEN
    RAISE EXCEPTION '0005: faltan tablas base de public (¿0001–0004 aplicadas?).';
  END IF;
END $$;

-- ============================================================================
-- 5.1 CATÁLOGO DE BUCKETS (6 EXISTENTES + 4 PRIVADOS NUEVOS, IDEMPOTENTE)
-- ============================================================================
-- Límites exactos y MIME permitidos (cero image/svg+xml, cero video/*):
--   avatars          | public=true  |  5 MB ( 5242880) | {user_id}/avatar-*, {user_id}/cover-*
--   artworks         | public=true  |  8 MB ( 8388608) | {user_id}/... (obras, artesanías, proceso, premios)
--   artworks-media   | public=true  |  8 MB ( 8388608) | Legado, solo lectura por URL pública
--   awards           | public=true  |  2 MB ( 2097152) | Legado, solo lectura por URL pública
--   kyc-documents    | public=false | 10 MB (10485760) | {user_id}/... (DPI, firma, RENAS)
--   course_content   | public=false | 25 MB (26214400) | {course_id}/... y {course_id}/preview/...
--   coa-pdfs         | public=false |  5 MB ( 5242880) | {artwork_id}/coa-v{n}.pdf (certifications.coa_pdf_url)
--   deal-attachments | public=false | 10 MB (10485760) | {deal_room_id}/{uuid}.{ext} (deal_messages.attachment_url)
--   transfer-proofs  | public=false | 10 MB (10485760) | {transfer_id}/{uuid}.{ext} (ownership_transfers.bank_transfer_proof_url)
--   order-invoices   | public=false |  5 MB ( 5242880) | {user_id}/... (orders.fel_invoice_url)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'avatars',
    'avatars',
    true,
    5242880,
    ARRAY['image/webp', 'image/jpeg', 'image/png']::text[]
  ),
  (
    'artworks',
    'artworks',
    true,
    8388608,
    ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']::text[]
  ),
  (
    'artworks-media',
    'artworks-media',
    true,
    8388608,
    ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']::text[]
  ),
  (
    'awards',
    'awards',
    true,
    2097152,
    ARRAY['image/webp', 'image/jpeg', 'image/png']::text[]
  ),
  (
    'kyc-documents',
    'kyc-documents',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
  ),
  (
    'course_content',
    'course_content',
    false,
    26214400,
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  (
    'coa-pdfs',
    'coa-pdfs',
    false,
    5242880,
    ARRAY['application/pdf']::text[]
  ),
  (
    'deal-attachments',
    'deal-attachments',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
  ),
  (
    'transfer-proofs',
    'transfer-proofs',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
  ),
  (
    'order-invoices',
    'order-invoices',
    false,
    5242880,
    ARRAY['application/pdf', 'application/xml', 'text/xml']::text[]
  )
ON CONFLICT (id) DO UPDATE
SET public             = EXCLUDED.public,
    file_size_limit    = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================================
-- 5.2 LIMPIEZA IDEMPOTENTE DE POLÍTICAS EN storage.objects
-- ============================================================================

-- 6 políticas heredadas de v2
DROP POLICY IF EXISTS "Artist Delete Media"    ON storage.objects;
DROP POLICY IF EXISTS "Artist Upload Media"    ON storage.objects;
DROP POLICY IF EXISTS "Artworks Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Avatar Public Access"   ON storage.objects;
DROP POLICY IF EXISTS "Avatar Update"          ON storage.objects;
DROP POLICY IF EXISTS "Avatar Upload"          ON storage.objects;

-- 13 políticas nuevas st_* (permite re-ejecución idempotente de 0005)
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
-- 5.3 POLÍTICAS GRANULARES EN storage.objects (SIEMPRE TO authenticated)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 5.3.1 avatars ({user_id}/avatar-*, {user_id}/cover-*)
-- Lectura pública vía CDN (/object/public/avatars/...); listado y escritura
-- restringidos al propietario de la carpeta o admin.
-- ----------------------------------------------------------------------------
CREATE POLICY "st_avatars_owner_all"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_admin()
    )
  );

-- ----------------------------------------------------------------------------
-- 5.3.2 artworks ({user_id}/...) — bucket canónico de obras, artesanías,
-- proceso y logos de premios.
-- artworks-media y awards quedan deliberadamente sin políticas en
-- storage.objects (legado: solo lectura por /object/public/..., sin listado
-- ni escritura desde cliente).
-- ----------------------------------------------------------------------------
CREATE POLICY "st_artworks_owner_all"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'artworks'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'artworks'
    AND (
      public.is_admin()
      OR (
        (storage.foldername(name))[1] = (SELECT auth.uid())::text
        AND (public.has_role('artist') OR public.has_role('artisan'))
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 5.3.3 kyc-documents ({user_id}/...) — buzón write-only para el usuario
-- mientras no tenga KYC 'verified'; solo admin puede leer (vía Signed URL
-- de 60 s en servidor) o eliminar.
-- ----------------------------------------------------------------------------
CREATE POLICY "st_kyc_owner_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'kyc-documents'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND NOT EXISTS (
      SELECT 1
      FROM public.kyc_verifications k
      WHERE k.user_id = (SELECT auth.uid())
        AND k.status = 'verified'
    )
  );

CREATE POLICY "st_kyc_admin_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'kyc-documents'
    AND public.is_admin()
  );

CREATE POLICY "st_kyc_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'kyc-documents'
    AND public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 5.3.4 coa-pdfs ({artwork_id}/coa-v{n}.pdf) — escritura exclusiva servidor.
-- Subconsulta directa a public.artworks (sin SECURITY DEFINER) a propósito:
-- tras 0004 (artworks_scoped_select), el artista conserva acceso al COA en
-- obras propias o vendidas con owner_visibility = 'public', pero pierde acceso
-- al PDF si la obra vendida está en 'private_collection' (donde solo acceden
-- el titular actual vía certifications y admin).
-- ----------------------------------------------------------------------------
CREATE POLICY "st_coa_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'coa-pdfs'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.certifications c
        WHERE c.artwork_id::text = (storage.foldername(name))[1]
          AND c.owner_id = (SELECT auth.uid())
      )
      OR EXISTS (
        SELECT 1
        FROM public.artworks a
        WHERE a.id::text = (storage.foldername(name))[1]
          AND a.artist_id = (SELECT auth.uid())
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 5.3.5 deal-attachments ({deal_room_id}/{uuid}.{ext})
-- Partes de la sala y admin leen; partes insertan solo mientras la sala esté
-- en 'open' o 'payment_confirmed_by_seller'. Sin UPDATE/DELETE cliente.
-- ----------------------------------------------------------------------------
CREATE POLICY "st_deal_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'deal-attachments'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.deal_rooms r
        WHERE r.id::text = (storage.foldername(name))[1]
          AND (
            r.seller_id = (SELECT auth.uid())
            OR r.buyer_id = (SELECT auth.uid())
          )
      )
    )
  );

CREATE POLICY "st_deal_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'deal-attachments'
    AND EXISTS (
      SELECT 1
      FROM public.deal_rooms r
      WHERE r.id::text = (storage.foldername(name))[1]
        AND (
          r.seller_id = (SELECT auth.uid())
          OR r.buyer_id = (SELECT auth.uid())
        )
        AND r.status IN ('open', 'payment_confirmed_by_seller')
    )
  );

-- ----------------------------------------------------------------------------
-- 5.3.6 transfer-proofs ({transfer_id}/{uuid}.{ext})
-- Partes de la transferencia y admin leen; inserta únicamente el pagador real
-- del arancel (fee_payer = 'seller' => seller_id, fee_payer = 'buyer' =>
-- buyer_id) mientras status IN ('awaiting_fee', 'awaiting_admin_bank_review').
-- Sin UPDATE/DELETE cliente.
-- ----------------------------------------------------------------------------
CREATE POLICY "st_transfer_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'transfer-proofs'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.ownership_transfers t
        WHERE t.id::text = (storage.foldername(name))[1]
          AND (
            t.seller_id = (SELECT auth.uid())
            OR t.buyer_id = (SELECT auth.uid())
          )
      )
    )
  );

CREATE POLICY "st_transfer_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'transfer-proofs'
    AND EXISTS (
      SELECT 1
      FROM public.ownership_transfers t
      WHERE t.id::text = (storage.foldername(name))[1]
        AND t.status IN ('awaiting_fee', 'awaiting_admin_bank_review')
        AND (
          (t.fee_payer = 'seller' AND t.seller_id = (SELECT auth.uid()))
          OR (t.fee_payer = 'buyer' AND t.buyer_id = (SELECT auth.uid()))
        )
    )
  );

-- ----------------------------------------------------------------------------
-- 5.3.7 order-invoices ({user_id}/...) — escritura exclusiva servidor.
-- Solo el comprador dueño de la carpeta o admin pueden leer facturas FEL.
-- ----------------------------------------------------------------------------
CREATE POLICY "st_invoices_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'order-invoices'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_admin()
    )
  );

-- ----------------------------------------------------------------------------
-- 5.3.8 course_content ({course_id}/... y {course_id}/preview/...)
-- Lectura: admin, inscrito en course_enrollments, instructor del curso, o
-- carpeta preview de un curso publicado (is_published = true).
-- Gestión (CRUD): admin o instructor con rol 'instructor' dueño del curso.
-- ----------------------------------------------------------------------------
CREATE POLICY "st_course_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'course_content'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.course_enrollments e
        WHERE e.course_id::text = (storage.foldername(name))[1]
          AND e.user_id = (SELECT auth.uid())
      )
      OR EXISTS (
        SELECT 1
        FROM public.courses c
        WHERE c.id::text = (storage.foldername(name))[1]
          AND c.instructor_id = (SELECT auth.uid())
      )
      OR (
        (storage.foldername(name))[2] = 'preview'
        AND EXISTS (
          SELECT 1
          FROM public.courses c
          WHERE c.id::text = (storage.foldername(name))[1]
            AND c.is_published = true
        )
      )
    )
  );

CREATE POLICY "st_course_instructor_manage"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'course_content'
    AND (
      public.is_admin()
      OR (
        public.has_role('instructor')
        AND EXISTS (
          SELECT 1
          FROM public.courses c
          WHERE c.id::text = (storage.foldername(name))[1]
            AND c.instructor_id = (SELECT auth.uid())
        )
      )
    )
  )
  WITH CHECK (
    bucket_id = 'course_content'
    AND (
      public.is_admin()
      OR (
        public.has_role('instructor')
        AND EXISTS (
          SELECT 1
          FROM public.courses c
          WHERE c.id::text = (storage.foldername(name))[1]
            AND c.instructor_id = (SELECT auth.uid())
        )
      )
    )
  );

-- ============================================================================
-- 5.4 ASERCIÓN ANTI-RESIDUOS EN storage.objects (FAIL-FAST)
-- ============================================================================

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname NOT IN (
        'st_avatars_owner_all',
        'st_artworks_owner_all',
        'st_kyc_owner_insert',
        'st_kyc_admin_select',
        'st_kyc_admin_delete',
        'st_coa_select',
        'st_deal_select',
        'st_deal_insert',
        'st_transfer_select',
        'st_transfer_insert',
        'st_invoices_select',
        'st_course_select',
        'st_course_instructor_manage'
      )
  LOOP
    RAISE EXCEPTION '0005: política residual en storage.objects (%) detectada; revisar y agregar DROP POLICY explícito.',
      r.policyname;
  END LOOP;
END $$;

COMMIT;

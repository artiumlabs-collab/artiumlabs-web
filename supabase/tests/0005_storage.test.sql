-- ============================================================================
-- ARTIUMLABS v3.1 — SCRIPT DE VERIFICACIÓN MANUAL: 0005_storage (T1–T30)
-- Uso: Ejecutar completo en el SQL Editor de Supabase o mediante psql sobre
--      una BD con 0001 + 0002 + 0003 + 0004 + 0005 aplicadas. Todo corre
--      dentro de BEGIN ... ROLLBACK sin dejar datos residuales.
-- ============================================================================

BEGIN;

-- Permite probar políticas RLS de DELETE sobre storage.objects en Supabase real
-- dentro de esta transacción (se revierte completamente en el ROLLBACK final).
SET LOCAL storage.allow_delete_query = 'true';

-- Helper de sesión por usuario (NULL => anon).
-- Nota de auditoría RLS: cada caso ejecuta RLS real combinando SET LOCAL ROLE
-- (anon / authenticated) con un set_config('request.jwt.claims', ...) distinto
-- por actor (sub = UUID del usuario), de modo que auth.uid(), is_admin(),
-- has_role() y las subconsultas a tablas public.* con RLS (incluida
-- artworks_scoped_select de 0004) evalúan la identidad JWT efectiva.
CREATE OR REPLACE FUNCTION pg_temp.as_user(p uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  RESET ROLE;
  IF p IS NULL THEN
    PERFORM set_config('request.jwt.claims', '', true);
    SET LOCAL ROLE anon;
  ELSE
    PERFORM set_config(
      'request.jwt.claims',
      json_build_object('sub', p, 'role', 'authenticated')::text,
      true
    );
    SET LOCAL ROLE authenticated;
  END IF;
END;
$$;

-- ============================================================================
-- 0. FIXTURES (COMO POSTGRES — SIN RESTRICCIÓN DE RLS)
--   U_ARTIST       = 11111111-1111-4111-8111-111111111111 (buyer, artist)
--   U_ARTISAN      = 22222222-2222-4222-8222-222222222222 (buyer, artisan)
--   U_BUYER        = 33333333-3333-4333-8333-333333333333 (buyer — sin rol creador/docente)
--   U_PRIV_OWNER   = 44444444-4444-4444-8444-444444444444 (buyer — titular private_collection y reventa)
--   U_EX_OWNER     = 55555555-5555-4555-8555-555555555555 (buyer — ex-dueño / ajeno / no inscrito)
--   U_INSTRUCTOR   = 66666666-6666-4666-8666-666666666666 (buyer, instructor)
--   U_INSTRUCTOR_B = 77777777-7777-4777-8777-777777777777 (buyer, instructor — otro docente)
--   U_ADMIN        = 88888888-8888-4888-8888-888888888888 (buyer, admin)
--   U_REVOKED_INST = 99999999-9999-4999-8999-999999999999 (buyer — instructor_id sin rol instructor)
-- ============================================================================

RESET ROLE;

INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) VALUES
  (
    '11111111-1111-4111-8111-111111111111'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-artist-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Artista Storage 0005"}'::jsonb, now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222222'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-artisan-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Artesano Storage 0005"}'::jsonb, now(), now()
  ),
  (
    '33333333-3333-4333-8333-333333333333'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-buyer-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Comprador Storage 0005"}'::jsonb, now(), now()
  ),
  (
    '44444444-4444-4444-8444-444444444444'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-priv-owner-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Coleccionista Privado 0005"}'::jsonb, now(), now()
  ),
  (
    '55555555-5555-4555-8555-555555555555'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-ex-owner-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ex Dueño / Ajeno 0005"}'::jsonb, now(), now()
  ),
  (
    '66666666-6666-4666-8666-666666666666'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-instructor-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Instructor A 0005"}'::jsonb, now(), now()
  ),
  (
    '77777777-7777-4777-8777-777777777777'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-instructor-b-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Instructor B 0005"}'::jsonb, now(), now()
  ),
  (
    '88888888-8888-4888-8888-888888888888'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-admin-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Admin Storage 0005"}'::jsonb, now(), now()
  ),
  (
    '99999999-9999-4999-8999-999999999999'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-revoked-inst-0005@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ex Instructor 0005"}'::jsonb, now(), now()
  );

UPDATE public.profiles SET roles = ARRAY['buyer', 'artist']::text[],     is_active = true WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer', 'artisan']::text[],    is_active = true WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer']::text[],               is_active = true WHERE id = '33333333-3333-4333-8333-333333333333'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer']::text[],               is_active = true WHERE id = '44444444-4444-4444-8444-444444444444'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer']::text[],               is_active = true WHERE id = '55555555-5555-4555-8555-555555555555'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer', 'instructor']::text[], is_active = true WHERE id = '66666666-6666-4666-8666-666666666666'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer', 'instructor']::text[], is_active = true WHERE id = '77777777-7777-4777-8777-777777777777'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer', 'admin']::text[],      is_active = true WHERE id = '88888888-8888-4888-8888-888888888888'::uuid;
UPDATE public.profiles SET roles = ARRAY['buyer']::text[],               is_active = true WHERE id = '99999999-9999-4999-8999-999999999999'::uuid;

-- Obras para coa-pdfs, deal-attachments y transfer-proofs
--   W_PUB    = aaaa0001-... (vendida, owner_visibility = 'public', owner = U_BUYER)
--   W_PRIV   = aaaa0002-... (vendida, owner_visibility = 'private_collection', owner = U_PRIV_OWNER)
--   W_RESALE = aaaa0003-... (reventa: ex-dueño U_EX_OWNER -> nuevo dueño U_PRIV_OWNER, public)
INSERT INTO public.artworks (
  id, artist_id, current_owner_id, title, technique, price_gtq, status,
  owner_visibility, collection_type
) VALUES
  (
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'Obra Vendida Pública 0005', 'Óleo', 1500.00, 'sold',
    'public', 'public'
  ),
  (
    'aaaa0002-2222-4222-8222-222222222222'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '44444444-4444-4444-8444-444444444444'::uuid,
    'Obra Vendida Privada 0005', 'Acrílico', 2500.00, 'sold',
    'private_collection', 'private_collection'
  ),
  (
    'aaaa0003-3333-4333-8333-333333333333'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '44444444-4444-4444-8444-444444444444'::uuid,
    'Obra Revendida 0005', 'Mixta', 1800.00, 'sold',
    'public', 'public'
  );

INSERT INTO public.certifications (artwork_id, owner_id, reference_value_gtq, service_tier, coa_pdf_url)
VALUES
  (
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    1500.00, 'idar_nfc',
    'aaaa0001-1111-4111-8111-111111111111/coa-v1.pdf'
  ),
  (
    'aaaa0002-2222-4222-8222-222222222222'::uuid,
    '44444444-4444-4444-8444-444444444444'::uuid,
    2500.00, 'idar_nfc',
    'aaaa0002-2222-4222-8222-222222222222/coa-v1.pdf'
  ),
  (
    'aaaa0003-3333-4333-8333-333333333333'::uuid,
    '44444444-4444-4444-8444-444444444444'::uuid,
    1800.00, 'idar_nfc',
    'aaaa0003-3333-4333-8333-333333333333/coa-v2.pdf'
  );

INSERT INTO public.custody_chain (artwork_id, from_owner_id, to_owner_id, transfer_type, reference_value_gtq, owner_visibility)
VALUES
  (
    'aaaa0003-3333-4333-8333-333333333333'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '55555555-5555-4555-8555-555555555555'::uuid,
    'primary_sale', 1200.00, 'public'
  ),
  (
    'aaaa0003-3333-4333-8333-333333333333'::uuid,
    '55555555-5555-4555-8555-555555555555'::uuid,
    '44444444-4444-4444-8444-444444444444'::uuid,
    'resale', 1800.00, 'public'
  );

-- Salas de negociación (deal-attachments)
--   DR_OPEN      = dddd0001-... (status = 'open')
--   DR_CONFIRMED = dddd0002-... (status = 'payment_confirmed_by_seller')
--   DR_DONE      = dddd0003-... (status = 'completed')
INSERT INTO public.deal_rooms (id, artwork_id, seller_id, buyer_id, frozen_price_gtq, status)
VALUES
  (
    'dddd0001-1111-4111-8111-111111111111'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    1500.00, 'open'
  ),
  (
    'dddd0002-2222-4222-8222-222222222222'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    1500.00, 'payment_confirmed_by_seller'
  ),
  (
    'dddd0003-3333-4333-8333-333333333333'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    1500.00, 'completed'
  );

-- Transferencias de propiedad (transfer-proofs)
--   TR_FEE          = eeee0001-... (fee_payer = 'seller', status = 'awaiting_fee')
--   TR_REVIEW       = eeee0002-... (fee_payer = 'seller', status = 'awaiting_admin_bank_review')
--   TR_DONE         = eeee0003-... (fee_payer = 'seller', status = 'completed')
--   TR_BUYER_FEE    = eeee0004-... (fee_payer = 'buyer',  status = 'awaiting_fee')
--   TR_BUYER_REVIEW = eeee0005-... (fee_payer = 'buyer',  status = 'awaiting_admin_bank_review')
INSERT INTO public.ownership_transfers (
  id, artwork_id, seller_id, buyer_id, sale_channel,
  frozen_price_gtq, required_credits, fee_amount_gtq, fee_payer, status
) VALUES
  (
    'eeee0001-1111-4111-8111-111111111111'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'online_deal', 1500.00, 15, 150.00, 'seller', 'awaiting_fee'
  ),
  (
    'eeee0002-2222-4222-8222-222222222222'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'online_deal', 1500.00, 15, 150.00, 'seller', 'awaiting_admin_bank_review'
  ),
  (
    'eeee0003-3333-4333-8333-333333333333'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'online_deal', 1500.00, 15, 150.00, 'seller', 'completed'
  ),
  (
    'eeee0004-4444-4444-8444-444444444444'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'online_deal', 1500.00, 15, 150.00, 'buyer', 'awaiting_fee'
  ),
  (
    'eeee0005-5555-4555-8555-555555555555'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'online_deal', 1500.00, 15, 150.00, 'buyer', 'awaiting_admin_bank_review'
  );

-- Cursos e inscripciones (course_content)
--   C_PUB     = cccc0001-... (U_INSTRUCTOR, is_published = true; U_BUYER inscrito)
--   C_DRAFT   = cccc0002-... (U_INSTRUCTOR, is_published = false)
--   C_OTHER   = cccc0003-... (U_INSTRUCTOR_B, is_published = true)
--   C_REVOKED = cccc0004-... (U_REVOKED_INST sin rol instructor, is_published = false)
INSERT INTO public.courses (id, instructor_id, title, slug, is_published)
VALUES
  ('cccc0001-1111-4111-8111-111111111111'::uuid, '66666666-6666-4666-8666-666666666666'::uuid, 'Curso Publicado 0005', 'curso-pub-0005',   true),
  ('cccc0002-2222-4222-8222-222222222222'::uuid, '66666666-6666-4666-8666-666666666666'::uuid, 'Curso Borrador 0005',  'curso-draft-0005', false),
  ('cccc0003-3333-4333-8333-333333333333'::uuid, '77777777-7777-4777-8777-777777777777'::uuid, 'Curso Otro Doc 0005',  'curso-other-0005', true),
  ('cccc0004-4444-4444-8444-444444444444'::uuid, '99999999-9999-4999-8999-999999999999'::uuid, 'Curso Revocado 0005',  'curso-rev-0005',   false);

INSERT INTO public.course_enrollments (user_id, course_id)
VALUES ('33333333-3333-4333-8333-333333333333'::uuid, 'cccc0001-1111-4111-8111-111111111111'::uuid);

-- Sembrar objetos iniciales en TODOS los 10 buckets (como postgres / service_role)
INSERT INTO storage.objects (bucket_id, name) VALUES
  ('avatars',          '11111111-1111-4111-8111-111111111111/existing-avatar.webp'),
  ('artworks',         '11111111-1111-4111-8111-111111111111/existing-work.webp'),
  ('artworks-media',   '11111111-1111-4111-8111-111111111111/legacy-media.webp'),
  ('awards',           '11111111-1111-4111-8111-111111111111/legacy-award.png'),
  ('kyc-documents',    '55555555-5555-4555-8555-555555555555/seed-dpi.pdf'),
  ('coa-pdfs',         'aaaa0001-1111-4111-8111-111111111111/coa-v1.pdf'),
  ('coa-pdfs',         'aaaa0002-2222-4222-8222-222222222222/coa-v1.pdf'),
  ('coa-pdfs',         'aaaa0003-3333-4333-8333-333333333333/coa-v2.pdf'),
  ('deal-attachments', 'dddd0003-3333-4333-8333-333333333333/seed-closed-receipt.pdf'),
  ('transfer-proofs',  'eeee0003-3333-4333-8333-333333333333/seed-closed-proof.pdf'),
  ('order-invoices',   '33333333-3333-4333-8333-333333333333/fel-001.pdf'),
  ('order-invoices',   '11111111-1111-4111-8111-111111111111/fel-002.xml'),
  ('course_content',   'cccc0001-1111-4111-8111-111111111111/modulo-1.pdf'),
  ('course_content',   'cccc0001-1111-4111-8111-111111111111/preview/temario.pdf'),
  ('course_content',   'cccc0002-2222-4222-8222-222222222222/preview/borrador.pdf'),
  ('course_content',   'cccc0003-3333-4333-8333-333333333333/modulo-1.pdf'),
  ('course_content',   'cccc0004-4444-4444-8444-444444444444/modulo-1.pdf');

-- ============================================================================
-- BLOQUE 1: ANON (T1–T2) — SIN SELECT NI INSERT EN NINGÚN BUCKET
-- ============================================================================

-- T1: anon obtiene 0 filas en SELECT sobre storage.objects (públicos y privados)
DO $$
DECLARE
  v_cnt integer;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT count(*) INTO v_cnt FROM storage.objects;
  RESET ROLE;

  ASSERT v_cnt = 0,
    format('FAIL T1: anon pudo listar %s objeto(s) en storage.objects (esperado 0).', v_cnt);
  RAISE NOTICE 'PASS T1';
END $$;

-- T2: anon falla INSERT (42501) en los 10 buckets
DO $$
DECLARE
  v_bucket  text;
  v_buckets text[] := ARRAY[
    'avatars', 'artworks', 'artworks-media', 'awards',
    'kyc-documents', 'course_content', 'coa-pdfs',
    'deal-attachments', 'transfer-proofs', 'order-invoices'
  ];
  v_blocked boolean;
BEGIN
  FOREACH v_bucket IN ARRAY v_buckets LOOP
    v_blocked := false;
    BEGIN
      PERFORM pg_temp.as_user(NULL);
      INSERT INTO storage.objects (bucket_id, name)
      VALUES (v_bucket, '11111111-1111-4111-8111-111111111111/anon-probe.webp');
    EXCEPTION WHEN insufficient_privilege THEN
      v_blocked := true;
    END;
    RESET ROLE;
    ASSERT v_blocked,
      format('FAIL T2: anon pudo insertar en bucket %s.', v_bucket);
  END LOOP;

  RAISE NOTICE 'PASS T2';
END $$;

-- ============================================================================
-- BLOQUE 2: AVATARS (T3–T5)
-- ============================================================================

-- T3: usuario A (U_BUYER) hace INSERT, SELECT, UPDATE y DELETE en {A}/avatar-* y {A}/cover-*
DO $$
DECLARE
  v_u    uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_cnt  integer;
  v_rows integer;
BEGIN
  PERFORM pg_temp.as_user(v_u);

  INSERT INTO storage.objects (bucket_id, name)
  VALUES
    ('avatars', v_u::text || '/avatar-1.webp'),
    ('avatars', v_u::text || '/cover-1.webp');

  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'avatars' AND name LIKE v_u::text || '/%';
  ASSERT v_cnt = 2, format('FAIL T3: esperaba 2 objetos propios en avatars, obtuve %s.', v_cnt);

  UPDATE storage.objects
  SET metadata = '{"size":12345}'::jsonb
  WHERE bucket_id = 'avatars' AND name = v_u::text || '/avatar-1.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T3: usuario A no pudo hacer UPDATE en su avatar.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'avatars' AND name = v_u::text || '/avatar-1.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T3: usuario A no pudo hacer DELETE en su avatar.';

  RESET ROLE;
  RAISE NOTICE 'PASS T3';
END $$;

-- T4: usuario A falla INSERT/SELECT/UPDATE/DELETE en {B}/... y falla INSERT en raíz o rename a {B}/...
DO $$
DECLARE
  v_u       uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_other   uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_blocked boolean;
  v_cnt     integer;
  v_rows    integer;
BEGIN
  -- INSERT en carpeta ajena {B}/...
  v_blocked := false;
  BEGIN
    PERFORM pg_temp.as_user(v_u);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('avatars', v_other::text || '/hijack.webp');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T4: usuario A pudo insertar en carpeta ajena de avatars.';

  -- INSERT en raíz sin carpeta
  v_blocked := false;
  BEGIN
    PERFORM pg_temp.as_user(v_u);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('avatars', 'root-file.webp');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T4: usuario A pudo insertar en la raíz de avatars sin carpeta {uid}/.';

  -- SELECT y DELETE sobre carpeta ajena => 0 filas
  PERFORM pg_temp.as_user(v_u);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'avatars' AND name = v_other::text || '/existing-avatar.webp';
  ASSERT v_cnt = 0, 'FAIL T4: usuario A pudo listar/leer el avatar de B.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'avatars' AND name = v_other::text || '/existing-avatar.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 0, 'FAIL T4: usuario A pudo borrar el avatar de B.';
  RESET ROLE;

  -- UPDATE intentando mover su propio cover-1.webp a la carpeta de B
  v_blocked := false;
  BEGIN
    PERFORM pg_temp.as_user(v_u);
    UPDATE storage.objects
    SET name = v_other::text || '/cover-moved.webp'
    WHERE bucket_id = 'avatars' AND name = v_u::text || '/cover-1.webp';
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T4: usuario A pudo renombrar un avatar hacia la carpeta de B.';

  RAISE NOTICE 'PASS T4';
END $$;

-- T5: admin tiene CRUD completo en avatars sobre cualquier carpeta
DO $$
DECLARE
  v_admin uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_other uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_cnt   integer;
  v_rows  integer;
BEGIN
  PERFORM pg_temp.as_user(v_admin);

  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('avatars', v_other::text || '/admin-mod.webp');

  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'avatars' AND name = v_other::text || '/admin-mod.webp';
  ASSERT v_cnt = 1, 'FAIL T5: admin no pudo leer objeto en avatars.';

  UPDATE storage.objects
  SET metadata = '{"moderated":true}'::jsonb
  WHERE bucket_id = 'avatars' AND name = v_other::text || '/admin-mod.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T5: admin no pudo actualizar objeto en avatars.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'avatars' AND name = v_other::text || '/admin-mod.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T5: admin no pudo eliminar objeto en avatars.';

  RESET ROLE;
  RAISE NOTICE 'PASS T5';
END $$;

-- ============================================================================
-- BLOQUE 3: ARTWORKS, ARTWORKS-MEDIA Y AWARDS (T6–T9)
-- ============================================================================

-- T6: usuario autenticado sin rol artist/artisan (U_BUYER) falla INSERT en artworks
DO $$
DECLARE
  v_buyer   uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_blocked boolean := false;
BEGIN
  BEGIN
    PERFORM pg_temp.as_user(v_buyer);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('artworks', v_buyer::text || '/unauthorized.webp');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;

  ASSERT v_blocked, 'FAIL T6: buyer sin rol artist/artisan pudo subir a artworks.';
  RAISE NOTICE 'PASS T6';
END $$;

-- T7: artista (U_ARTIST) hace CRUD en {U_ARTIST}/... y falla en carpeta ajena
DO $$
DECLARE
  v_artist  uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_artisan uuid := '22222222-2222-4222-8222-222222222222'::uuid;
  v_rows    integer;
  v_blocked boolean := false;
BEGIN
  PERFORM pg_temp.as_user(v_artist);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('artworks', v_artist::text || '/obra-nueva.avif');

  UPDATE storage.objects
  SET metadata = '{"v":2}'::jsonb
  WHERE bucket_id = 'artworks' AND name = v_artist::text || '/obra-nueva.avif';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T7: artista no pudo actualizar su archivo en artworks.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'artworks' AND name = v_artist::text || '/obra-nueva.avif';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T7: artista no pudo eliminar su archivo en artworks.';
  RESET ROLE;

  BEGIN
    PERFORM pg_temp.as_user(v_artist);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('artworks', v_artisan::text || '/ajena.webp');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;

  ASSERT v_blocked, 'FAIL T7: artista pudo insertar en carpeta de otro creador en artworks.';
  RAISE NOTICE 'PASS T7';
END $$;

-- T8: artesano (U_ARTISAN) hace CRUD en {U_ARTISAN}/... y admin en cualquier carpeta
DO $$
DECLARE
  v_artisan uuid := '22222222-2222-4222-8222-222222222222'::uuid;
  v_admin   uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_rows    integer;
BEGIN
  PERFORM pg_temp.as_user(v_artisan);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('artworks', v_artisan::text || '/tejido-1.webp');

  DELETE FROM storage.objects
  WHERE bucket_id = 'artworks' AND name = v_artisan::text || '/tejido-1.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T8: artesano no pudo gestionar su archivo en artworks.';
  RESET ROLE;

  PERFORM pg_temp.as_user(v_admin);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('artworks', v_artisan::text || '/admin-upload.webp');
  DELETE FROM storage.objects
  WHERE bucket_id = 'artworks' AND name = v_artisan::text || '/admin-upload.webp';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T8: admin no pudo gestionar archivos en artworks.';
  RESET ROLE;

  RAISE NOTICE 'PASS T8';
END $$;

-- T9: buckets legados artworks-media y awards rechazan listado y escritura cliente (incluso artist/admin)
DO $$
DECLARE
  v_actors  uuid[] := ARRAY[
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    '88888888-8888-4888-8888-888888888888'::uuid
  ];
  v_actor   uuid;
  v_bucket  text;
  v_cnt     integer;
  v_blocked boolean;
BEGIN
  FOREACH v_actor IN ARRAY v_actors LOOP
    FOREACH v_bucket IN ARRAY ARRAY['artworks-media', 'awards'] LOOP
      PERFORM pg_temp.as_user(v_actor);
      SELECT count(*) INTO v_cnt FROM storage.objects WHERE bucket_id = v_bucket;
      RESET ROLE;
      ASSERT v_cnt = 0,
        format('FAIL T9: actor %s pudo listar %s objeto(s) en bucket legado %s.', v_actor, v_cnt, v_bucket);

      v_blocked := false;
      BEGIN
        PERFORM pg_temp.as_user(v_actor);
        INSERT INTO storage.objects (bucket_id, name)
        VALUES (v_bucket, v_actor::text || '/legacy-try.webp');
      EXCEPTION WHEN insufficient_privilege THEN
        v_blocked := true;
      END;
      RESET ROLE;
      ASSERT v_blocked,
        format('FAIL T9: actor %s pudo insertar en bucket legado %s.', v_actor, v_bucket);
    END LOOP;
  END LOOP;

  RAISE NOTICE 'PASS T9';
END $$;

-- ============================================================================
-- BLOQUE 4: KYC-DOCUMENTS (T10–T12)
-- ============================================================================

-- T10: usuario A (sin KYC verified) inserta en {A}/dpi.pdf (OK), falla en {B}/...,
--      no puede leer su propio archivo (0 filas) ni borrarlo (0 filas)
DO $$
DECLARE
  v_u       uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_other   uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_cnt     integer;
  v_rows    integer;
  v_blocked boolean := false;
BEGIN
  PERFORM pg_temp.as_user(v_u);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('kyc-documents', v_u::text || '/dpi.pdf');

  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'kyc-documents' AND name = v_u::text || '/dpi.pdf';
  ASSERT v_cnt = 0, 'FAIL T10: el usuario no debe poder leer sus propios documentos en kyc-documents.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'kyc-documents' AND name = v_u::text || '/dpi.pdf';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 0, 'FAIL T10: el usuario no debe poder borrar sus documentos en kyc-documents.';
  RESET ROLE;

  BEGIN
    PERFORM pg_temp.as_user(v_u);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('kyc-documents', v_other::text || '/spoof-dpi.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T10: usuario A pudo insertar en carpeta ajena de kyc-documents.';

  RAISE NOTICE 'PASS T10';
END $$;

-- T11: admin lee y elimina {A}/dpi.pdf en kyc-documents
DO $$
DECLARE
  v_u     uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_admin uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_cnt   integer;
  v_rows  integer;
BEGIN
  PERFORM pg_temp.as_user(v_admin);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'kyc-documents' AND name = v_u::text || '/dpi.pdf';
  ASSERT v_cnt = 1, 'FAIL T11: admin no pudo leer documento KYC.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'kyc-documents' AND name = v_u::text || '/dpi.pdf';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T11: admin no pudo eliminar documento KYC.';
  RESET ROLE;

  RAISE NOTICE 'PASS T11';
END $$;

-- T12: tras KYC status = 'verified', A ya no puede insertar en kyc-documents;
--      con status = 'rejected' sí puede reenviar
DO $$
DECLARE
  v_u        uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_rejected uuid := '55555555-5555-4555-8555-555555555555'::uuid;
  v_blocked  boolean := false;
BEGIN
  RESET ROLE;
  INSERT INTO public.kyc_verifications (user_id, legal_name, cui_number, status)
  VALUES
    (v_u,        'Usuario Verificado 0005', '1234567890101', 'verified'),
    (v_rejected, 'Usuario Rechazado 0005',  '1234567890102', 'rejected');

  -- Usuario con KYC verified bloqueado
  BEGIN
    PERFORM pg_temp.as_user(v_u);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('kyc-documents', v_u::text || '/dpi-v2.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T12: usuario con KYC verified pudo volver a subir en kyc-documents.';

  -- Usuario con KYC rejected sí puede subir corrección
  PERFORM pg_temp.as_user(v_rejected);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('kyc-documents', v_rejected::text || '/dpi-retry.pdf');
  RESET ROLE;

  RAISE NOTICE 'PASS T12';
END $$;

-- ============================================================================
-- BLOQUE 5: COA-PDFS (T13–T16) — INTERACCIÓN CON 0004 (private_collection)
-- ============================================================================

-- T13: dueños actuales y admin leen sus COA PDFs (incluyendo private_collection)
DO $$
DECLARE
  v_buyer      uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_priv_owner uuid := '44444444-4444-4444-8444-444444444444'::uuid;
  v_admin      uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_cnt        integer;
BEGIN
  -- Dueño actual de W_PUB (public)
  PERFORM pg_temp.as_user(v_buyer);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'coa-pdfs'
    AND name = 'aaaa0001-1111-4111-8111-111111111111/coa-v1.pdf';
  RESET ROLE;
  ASSERT v_cnt = 1, 'FAIL T13: dueño actual de W_PUB no pudo leer su COA PDF.';

  -- Dueño actual de W_PRIV (private_collection) y W_RESALE
  PERFORM pg_temp.as_user(v_priv_owner);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'coa-pdfs'
    AND name IN (
      'aaaa0002-2222-4222-8222-222222222222/coa-v1.pdf',
      'aaaa0003-3333-4333-8333-333333333333/coa-v2.pdf'
    );
  RESET ROLE;
  ASSERT v_cnt = 2, format('FAIL T13: dueño actual de W_PRIV/W_RESALE esperaba 2 COAs, obtuve %s.', v_cnt);

  -- Admin lee todos los COAs
  PERFORM pg_temp.as_user(v_admin);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'coa-pdfs'
    AND name IN (
      'aaaa0001-1111-4111-8111-111111111111/coa-v1.pdf',
      'aaaa0002-2222-4222-8222-222222222222/coa-v1.pdf',
      'aaaa0003-3333-4333-8333-333333333333/coa-v2.pdf'
    );
  RESET ROLE;
  ASSERT v_cnt = 3, format('FAIL T13: admin esperaba 3 COAs, obtuve %s.', v_cnt);

  RAISE NOTICE 'PASS T13';
END $$;

-- T14: artista lee COA de obra vendida 'public' (W_PUB), pero PIERDE acceso en
--      obra vendida 'private_collection' (W_PRIV -> 0 filas), mientras el titular
--      actual de W_PRIV sí conserva acceso (interacción directa con 0004).
DO $$
DECLARE
  v_artist     uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_priv_owner uuid := '44444444-4444-4444-8444-444444444444'::uuid;
  v_pub_cnt    integer;
  v_priv_cnt   integer;
  v_owner_cnt  integer;
BEGIN
  PERFORM pg_temp.as_user(v_artist);
  SELECT count(*) INTO v_pub_cnt
  FROM storage.objects
  WHERE bucket_id = 'coa-pdfs'
    AND name = 'aaaa0001-1111-4111-8111-111111111111/coa-v1.pdf';

  SELECT count(*) INTO v_priv_cnt
  FROM storage.objects
  WHERE bucket_id = 'coa-pdfs'
    AND name = 'aaaa0002-2222-4222-8222-222222222222/coa-v1.pdf';
  RESET ROLE;

  ASSERT v_pub_cnt = 1,
    'FAIL T14: artista debió conservar lectura del COA en obra vendida public.';
  ASSERT v_priv_cnt = 0,
    'FAIL T14: artista debió perder lectura del COA en obra vendida private_collection (0004).';

  PERFORM pg_temp.as_user(v_priv_owner);
  SELECT count(*) INTO v_owner_cnt
  FROM storage.objects
  WHERE bucket_id = 'coa-pdfs'
    AND name = 'aaaa0002-2222-4222-8222-222222222222/coa-v1.pdf';
  RESET ROLE;

  ASSERT v_owner_cnt = 1,
    'FAIL T14: dueño actual de W_PRIV en private_collection debió leer su COA PDF.';

  RAISE NOTICE 'PASS T14';
END $$;

-- T15: ex-dueño (U_EX_OWNER) y tercero (U_ARTISAN) obtienen 0 filas en coa-pdfs
DO $$
DECLARE
  v_ex_owner uuid := '55555555-5555-4555-8555-555555555555'::uuid;
  v_stranger uuid := '22222222-2222-4222-8222-222222222222'::uuid;
  v_cnt      integer;
BEGIN
  PERFORM pg_temp.as_user(v_ex_owner);
  SELECT count(*) INTO v_cnt FROM storage.objects WHERE bucket_id = 'coa-pdfs';
  RESET ROLE;
  ASSERT v_cnt = 0, format('FAIL T15: ex-dueño leyó %s COA(s) tras reventa.', v_cnt);

  PERFORM pg_temp.as_user(v_stranger);
  SELECT count(*) INTO v_cnt FROM storage.objects WHERE bucket_id = 'coa-pdfs';
  RESET ROLE;
  ASSERT v_cnt = 0, format('FAIL T15: tercero leyó %s COA(s).', v_cnt);

  RAISE NOTICE 'PASS T15';
END $$;

-- T16: escritura en coa-pdfs bloqueada para todo cliente (artista, dueño e incluso admin via authenticated)
DO $$
DECLARE
  v_actors  uuid[] := ARRAY[
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    '88888888-8888-4888-8888-888888888888'::uuid
  ];
  v_actor   uuid;
  v_blocked boolean;
BEGIN
  FOREACH v_actor IN ARRAY v_actors LOOP
    v_blocked := false;
    BEGIN
      PERFORM pg_temp.as_user(v_actor);
      INSERT INTO storage.objects (bucket_id, name)
      VALUES ('coa-pdfs', 'aaaa0001-1111-4111-8111-111111111111/coa-forged.pdf');
    EXCEPTION WHEN insufficient_privilege THEN
      v_blocked := true;
    END;
    RESET ROLE;
    ASSERT v_blocked,
      format('FAIL T16: cliente %s pudo insertar en coa-pdfs (escritura debe ser solo servidor).', v_actor);
  END LOOP;

  RAISE NOTICE 'PASS T16';
END $$;

-- ============================================================================
-- BLOQUE 6: DEAL-ATTACHMENTS Y TRANSFER-PROOFS (T17–T21)
-- ============================================================================

-- T17: deal-attachments — partes insertan y leen en salas 'open' y 'payment_confirmed_by_seller'; admin lee
DO $$
DECLARE
  v_seller uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_buyer  uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_admin  uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_cnt    integer;
BEGIN
  PERFORM pg_temp.as_user(v_buyer);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('deal-attachments', 'dddd0001-1111-4111-8111-111111111111/proof-open.webp');
  RESET ROLE;

  PERFORM pg_temp.as_user(v_seller);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('deal-attachments', 'dddd0002-2222-4222-8222-222222222222/invoice-confirmed.pdf');

  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'deal-attachments'
    AND name IN (
      'dddd0001-1111-4111-8111-111111111111/proof-open.webp',
      'dddd0002-2222-4222-8222-222222222222/invoice-confirmed.pdf'
    );
  RESET ROLE;
  ASSERT v_cnt = 2, format('FAIL T17: vendedor esperaba 2 adjuntos, obtuve %s.', v_cnt);

  PERFORM pg_temp.as_user(v_buyer);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'deal-attachments'
    AND name = 'dddd0002-2222-4222-8222-222222222222/invoice-confirmed.pdf';
  RESET ROLE;
  ASSERT v_cnt = 1, 'FAIL T17: comprador no pudo leer adjunto del vendedor.';

  PERFORM pg_temp.as_user(v_admin);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'deal-attachments'
    AND name IN (
      'dddd0001-1111-4111-8111-111111111111/proof-open.webp',
      'dddd0002-2222-4222-8222-222222222222/invoice-confirmed.pdf'
    );
  RESET ROLE;
  ASSERT v_cnt = 2, 'FAIL T17: admin no pudo leer adjuntos de deal_rooms.';

  RAISE NOTICE 'PASS T17';
END $$;

-- T18: deal-attachments — sala 'completed' bloquea INSERT pero permite SELECT a partes;
--      tercero bloqueado en SELECT e INSERT
DO $$
DECLARE
  v_seller   uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_buyer    uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_stranger uuid := '55555555-5555-4555-8555-555555555555'::uuid;
  v_cnt      integer;
  v_blocked  boolean;
BEGIN
  -- Partes siguen leyendo adjunto histórico en sala completed
  PERFORM pg_temp.as_user(v_buyer);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'deal-attachments'
    AND name = 'dddd0003-3333-4333-8333-333333333333/seed-closed-receipt.pdf';
  RESET ROLE;
  ASSERT v_cnt = 1, 'FAIL T18: comprador no pudo leer adjunto histórico en sala completed.';

  -- INSERT en sala completed bloqueado para vendedor y comprador
  FOREACH v_seller IN ARRAY ARRAY[v_seller, v_buyer] LOOP
    v_blocked := false;
    BEGIN
      PERFORM pg_temp.as_user(v_seller);
      INSERT INTO storage.objects (bucket_id, name)
      VALUES ('deal-attachments', 'dddd0003-3333-4333-8333-333333333333/late-upload.pdf');
    EXCEPTION WHEN insufficient_privilege THEN
      v_blocked := true;
    END;
    RESET ROLE;
    ASSERT v_blocked, 'FAIL T18: una parte pudo insertar en deal-attachments de sala completed.';
  END LOOP;

  -- Tercero: 0 filas en SELECT y bloqueado en INSERT
  PERFORM pg_temp.as_user(v_stranger);
  SELECT count(*) INTO v_cnt FROM storage.objects WHERE bucket_id = 'deal-attachments';
  RESET ROLE;
  ASSERT v_cnt = 0, format('FAIL T18: tercero leyó %s adjunto(s) de deal-attachments.', v_cnt);

  v_blocked := false;
  BEGIN
    PERFORM pg_temp.as_user(v_stranger);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('deal-attachments', 'dddd0001-1111-4111-8111-111111111111/stranger.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T18: tercero pudo insertar en deal-attachments.';

  RAISE NOTICE 'PASS T18';
END $$;

-- T19: transfer-proofs — vendedor inserta en 'awaiting_fee' y 'awaiting_admin_bank_review';
--      vendedor, comprador y admin leen
DO $$
DECLARE
  v_seller uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_buyer  uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_admin  uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_cnt    integer;
BEGIN
  PERFORM pg_temp.as_user(v_seller);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES
    ('transfer-proofs', 'eeee0001-1111-4111-8111-111111111111/boleta-fee.pdf'),
    ('transfer-proofs', 'eeee0002-2222-4222-8222-222222222222/boleta-review.webp');
  RESET ROLE;

  FOREACH v_seller IN ARRAY ARRAY[v_seller, v_buyer, v_admin] LOOP
    PERFORM pg_temp.as_user(v_seller);
    SELECT count(*) INTO v_cnt
    FROM storage.objects
    WHERE bucket_id = 'transfer-proofs'
      AND name IN (
        'eeee0001-1111-4111-8111-111111111111/boleta-fee.pdf',
        'eeee0002-2222-4222-8222-222222222222/boleta-review.webp'
      );
    RESET ROLE;
    ASSERT v_cnt = 2,
      format('FAIL T19: actor %s esperaba 2 comprobantes en transfer-proofs, obtuve %s.', v_seller, v_cnt);
  END LOOP;

  RAISE NOTICE 'PASS T19';
END $$;

-- T20: transfer-proofs — comprador NO puede insertar cuando fee_payer = 'seller'
DO $$
DECLARE
  v_buyer   uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_blocked boolean := false;
BEGIN
  BEGIN
    PERFORM pg_temp.as_user(v_buyer);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('transfer-proofs', 'eeee0001-1111-4111-8111-111111111111/buyer-try.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;

  ASSERT v_blocked, 'FAIL T20: comprador pudo insertar en transfer-proofs cuando fee_payer = seller.';
  RAISE NOTICE 'PASS T20';
END $$;

-- T21: transfer-proofs — estado 'completed' bloquea INSERT del vendedor (conserva SELECT);
--      tercero bloqueado en SELECT e INSERT
DO $$
DECLARE
  v_seller   uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_stranger uuid := '55555555-5555-4555-8555-555555555555'::uuid;
  v_cnt      integer;
  v_blocked  boolean := false;
BEGIN
  PERFORM pg_temp.as_user(v_seller);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'transfer-proofs'
    AND name = 'eeee0003-3333-4333-8333-333333333333/seed-closed-proof.pdf';
  RESET ROLE;
  ASSERT v_cnt = 1, 'FAIL T21: vendedor no pudo leer comprobante histórico en transferencia completed.';

  BEGIN
    PERFORM pg_temp.as_user(v_seller);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('transfer-proofs', 'eeee0003-3333-4333-8333-333333333333/late-proof.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T21: vendedor pudo insertar comprobante en transferencia completed.';

  PERFORM pg_temp.as_user(v_stranger);
  SELECT count(*) INTO v_cnt FROM storage.objects WHERE bucket_id = 'transfer-proofs';
  RESET ROLE;
  ASSERT v_cnt = 0, format('FAIL T21: tercero leyó %s comprobante(s) en transfer-proofs.', v_cnt);

  v_blocked := false;
  BEGIN
    PERFORM pg_temp.as_user(v_stranger);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('transfer-proofs', 'eeee0001-1111-4111-8111-111111111111/stranger-proof.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T21: tercero pudo insertar en transfer-proofs.';

  RAISE NOTICE 'PASS T21';
END $$;

-- ============================================================================
-- BLOQUE 7: ORDER-INVOICES (T22)
-- ============================================================================

-- T22: solo el dueño de {uid}/... y admin leen order-invoices; nadie inserta como cliente
DO $$
DECLARE
  v_buyer    uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_stranger uuid := '55555555-5555-4555-8555-555555555555'::uuid;
  v_admin    uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_cnt      integer;
  v_blocked  boolean;
  v_actor    uuid;
BEGIN
  -- Dueño lee solo su propia factura
  PERFORM pg_temp.as_user(v_buyer);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'order-invoices';
  RESET ROLE;
  ASSERT v_cnt = 1, format('FAIL T22: dueño esperaba exactamente 1 factura propia, obtuve %s.', v_cnt);

  -- Tercero lee 0
  PERFORM pg_temp.as_user(v_stranger);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'order-invoices';
  RESET ROLE;
  ASSERT v_cnt = 0, format('FAIL T22: tercero leyó %s factura(s).', v_cnt);

  -- Admin lee las 2 facturas sembradas
  PERFORM pg_temp.as_user(v_admin);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'order-invoices'
    AND name IN (
      '33333333-3333-4333-8333-333333333333/fel-001.pdf',
      '11111111-1111-4111-8111-111111111111/fel-002.xml'
    );
  RESET ROLE;
  ASSERT v_cnt = 2, format('FAIL T22: admin esperaba 2 facturas, obtuve %s.', v_cnt);

  -- Nadie inserta como cliente (ni dueño ni admin vía authenticated)
  FOREACH v_actor IN ARRAY ARRAY[v_buyer, v_admin] LOOP
    v_blocked := false;
    BEGIN
      PERFORM pg_temp.as_user(v_actor);
      INSERT INTO storage.objects (bucket_id, name)
      VALUES ('order-invoices', v_buyer::text || '/forged-fel.pdf');
    EXCEPTION WHEN insufficient_privilege THEN
      v_blocked := true;
    END;
    RESET ROLE;
    ASSERT v_blocked,
      format('FAIL T22: actor %s pudo insertar en order-invoices (escritura debe ser solo servidor).', v_actor);
  END LOOP;

  RAISE NOTICE 'PASS T22';
END $$;

-- ============================================================================
-- BLOQUE 8: COURSE_CONTENT (T23–T26)
-- ============================================================================

-- T23: alumno inscrito (U_BUYER en C_PUB) lee contenido y preview de su curso,
--      no lee otros cursos ni puede insertar
DO $$
DECLARE
  v_student uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_cnt     integer;
  v_blocked boolean := false;
BEGIN
  PERFORM pg_temp.as_user(v_student);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name IN (
      'cccc0001-1111-4111-8111-111111111111/modulo-1.pdf',
      'cccc0001-1111-4111-8111-111111111111/preview/temario.pdf'
    );
  ASSERT v_cnt = 2, format('FAIL T23: inscrito esperaba 2 archivos en C_PUB, obtuve %s.', v_cnt);

  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0003-3333-4333-8333-333333333333/modulo-1.pdf';
  ASSERT v_cnt = 0, 'FAIL T23: inscrito en C_PUB pudo leer contenido de C_OTHER.';
  RESET ROLE;

  BEGIN
    PERFORM pg_temp.as_user(v_student);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('course_content', 'cccc0001-1111-4111-8111-111111111111/student-try.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T23: alumno inscrito pudo subir archivo a course_content.';

  RAISE NOTICE 'PASS T23';
END $$;

-- T24: autenticado NO inscrito (U_EX_OWNER) no lee contenido privado, SÍ lee
--      {course_id}/preview/... de curso publicado, NO lee preview de curso borrador
DO $$
DECLARE
  v_non_enrolled uuid := '55555555-5555-4555-8555-555555555555'::uuid;
  v_cnt_priv     integer;
  v_cnt_pub_prev integer;
  v_cnt_dft_prev integer;
BEGIN
  PERFORM pg_temp.as_user(v_non_enrolled);

  SELECT count(*) INTO v_cnt_priv
  FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0001-1111-4111-8111-111111111111/modulo-1.pdf';

  SELECT count(*) INTO v_cnt_pub_prev
  FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0001-1111-4111-8111-111111111111/preview/temario.pdf';

  SELECT count(*) INTO v_cnt_dft_prev
  FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0002-2222-4222-8222-222222222222/preview/borrador.pdf';

  RESET ROLE;

  ASSERT v_cnt_priv = 0,
    'FAIL T24: usuario no inscrito pudo leer contenido privado del curso.';
  ASSERT v_cnt_pub_prev = 1,
    'FAIL T24: usuario autenticado no pudo leer preview de curso publicado.';
  ASSERT v_cnt_dft_prev = 0,
    'FAIL T24: usuario no inscrito pudo leer preview de curso NO publicado.';

  RAISE NOTICE 'PASS T24';
END $$;

-- T25: instructor con rol 'instructor' gestiona CRUD solo en sus cursos; admin en todos
DO $$
DECLARE
  v_inst_a  uuid := '66666666-6666-4666-8666-666666666666'::uuid;
  v_admin   uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_rows    integer;
  v_blocked boolean := false;
BEGIN
  -- CRUD propio en C_PUB y C_DRAFT
  PERFORM pg_temp.as_user(v_inst_a);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES
    ('course_content', 'cccc0001-1111-4111-8111-111111111111/guia-2.pdf'),
    ('course_content', 'cccc0002-2222-4222-8222-222222222222/draft-asset.webp');

  UPDATE storage.objects
  SET metadata = '{"rev":2}'::jsonb
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0001-1111-4111-8111-111111111111/guia-2.pdf';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T25: instructor no pudo actualizar archivo de su propio curso.';

  DELETE FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0001-1111-4111-8111-111111111111/guia-2.pdf';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T25: instructor no pudo eliminar archivo de su propio curso.';

  -- DELETE en curso de otro instructor => 0 filas
  DELETE FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0003-3333-4333-8333-333333333333/modulo-1.pdf';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 0, 'FAIL T25: instructor A pudo borrar archivo del curso de instructor B.';
  RESET ROLE;

  -- INSERT en curso de otro instructor => 42501
  BEGIN
    PERFORM pg_temp.as_user(v_inst_a);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('course_content', 'cccc0003-3333-4333-8333-333333333333/hijack.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T25: instructor A pudo subir archivo al curso de instructor B.';

  -- Admin gestiona cualquier curso
  PERFORM pg_temp.as_user(v_admin);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('course_content', 'cccc0003-3333-4333-8333-333333333333/admin-note.pdf');
  DELETE FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0003-3333-4333-8333-333333333333/admin-note.pdf';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'FAIL T25: admin no pudo gestionar archivos en course_content.';
  RESET ROLE;

  RAISE NOTICE 'PASS T25';
END $$;

-- T26: instructor_id sin rol 'instructor' (U_REVOKED_INST) conserva SELECT pero NO puede escribir
DO $$
DECLARE
  v_revoked uuid := '99999999-9999-4999-8999-999999999999'::uuid;
  v_cnt     integer;
  v_blocked boolean := false;
BEGIN
  PERFORM pg_temp.as_user(v_revoked);
  SELECT count(*) INTO v_cnt
  FROM storage.objects
  WHERE bucket_id = 'course_content'
    AND name = 'cccc0004-4444-4444-8444-444444444444/modulo-1.pdf';
  RESET ROLE;
  ASSERT v_cnt = 1, 'FAIL T26: instructor_id debió conservar SELECT sobre su curso.';

  BEGIN
    PERFORM pg_temp.as_user(v_revoked);
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('course_content', 'cccc0004-4444-4444-8444-444444444444/revoked-upload.pdf');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  RESET ROLE;
  ASSERT v_blocked, 'FAIL T26: usuario sin rol instructor pudo insertar en course_content.';

  RAISE NOTICE 'PASS T26';
END $$;

-- ============================================================================
-- BLOQUE 9: CATÁLOGO storage.buckets Y POLÍTICAS EN storage.objects (T27)
-- ============================================================================

-- T27: verificar 10 buckets, public, file_size_limit exactos (avatars = 5242880),
--      allowed_mime_types sin SVG ni video/* y conjunto exacto de 13 políticas st_*
DO $$
DECLARE
  v_rec           record;
  v_expected_cnt  integer := 0;
  v_bad_mime_cnt  integer;
  v_pol_cnt       integer;
  v_unexpected    integer;
BEGIN
  RESET ROLE;

  -- Validar cada uno de los 10 buckets exactos
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('avatars',          true,   5242880::bigint, ARRAY['image/webp', 'image/jpeg', 'image/png']::text[]),
      ('artworks',         true,   8388608::bigint, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']::text[]),
      ('artworks-media',   true,   8388608::bigint, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']::text[]),
      ('awards',           true,   2097152::bigint, ARRAY['image/webp', 'image/jpeg', 'image/png']::text[]),
      ('kyc-documents',    false, 10485760::bigint, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]),
      ('course_content',   false, 26214400::bigint, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']::text[]),
      ('coa-pdfs',         false,  5242880::bigint, ARRAY['application/pdf']::text[]),
      ('deal-attachments', false, 10485760::bigint, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]),
      ('transfer-proofs',  false, 10485760::bigint, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]),
      ('order-invoices',   false,  5242880::bigint, ARRAY['application/pdf', 'application/xml', 'text/xml']::text[])
    ) AS exp(id, is_public, max_bytes, mimes)
  LOOP
    ASSERT EXISTS (
      SELECT 1
      FROM storage.buckets b
      WHERE b.id = v_rec.id
        AND b.public = v_rec.is_public
        AND b.file_size_limit = v_rec.max_bytes
        AND b.allowed_mime_types = v_rec.mimes
    ), format(
      'FAIL T27: configuración de bucket %s no coincide (esperado public=%s, limit=%s, mimes=%s).',
      v_rec.id, v_rec.is_public, v_rec.max_bytes, v_rec.mimes::text
    );
    v_expected_cnt := v_expected_cnt + 1;
  END LOOP;

  ASSERT v_expected_cnt = 10, 'FAIL T27: no se verificaron los 10 buckets.';

  -- Ningún bucket en storage.buckets permite image/svg+xml ni video/*
  SELECT count(*) INTO v_bad_mime_cnt
  FROM storage.buckets b,
       LATERAL unnest(COALESCE(b.allowed_mime_types, ARRAY[]::text[])) AS m
  WHERE lower(m) = 'image/svg+xml'
     OR lower(m) LIKE 'video/%';

  ASSERT v_bad_mime_cnt = 0,
    format('FAIL T27: se detectaron %s MIME prohibidos (SVG o video/*) en storage.buckets.', v_bad_mime_cnt);

  -- Exactamente las 13 políticas st_* en storage.objects (sin políticas legadas ni residuales)
  SELECT count(*) INTO v_pol_cnt
  FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects';

  SELECT count(*) INTO v_unexpected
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
    );

  ASSERT v_pol_cnt = 13 AND v_unexpected = 0,
    format('FAIL T27: esperaba 13 políticas st_* en storage.objects (obtuve total=%s, inesperadas=%s).', v_pol_cnt, v_unexpected);

  RAISE NOTICE 'PASS T27';
END $$;

-- ============================================================================
-- BLOQUE 10: TRANSFER-PROOFS POR FEE_PAYER (T28–T30)
-- ============================================================================

-- T28: comprador sube a transfer-proofs/{transfer_id}/... cuando fee_payer = 'buyer' -> OK
--      (en awaiting_fee y awaiting_admin_bank_review; ambas partes y admin leen)
DO $$
DECLARE
  v_seller uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_buyer  uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_admin  uuid := '88888888-8888-4888-8888-888888888888'::uuid;
  v_actor  uuid;
  v_cnt    integer;
BEGIN
  PERFORM pg_temp.as_user(v_buyer);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES
    ('transfer-proofs', 'eeee0004-4444-4444-8444-444444444444/buyer-boleta-fee.pdf'),
    ('transfer-proofs', 'eeee0005-5555-4555-8555-555555555555/buyer-boleta-review.webp');
  RESET ROLE;

  FOREACH v_actor IN ARRAY ARRAY[v_buyer, v_seller, v_admin] LOOP
    PERFORM pg_temp.as_user(v_actor);
    SELECT count(*) INTO v_cnt
    FROM storage.objects
    WHERE bucket_id = 'transfer-proofs'
      AND name IN (
        'eeee0004-4444-4444-8444-444444444444/buyer-boleta-fee.pdf',
        'eeee0005-5555-4555-8555-555555555555/buyer-boleta-review.webp'
      );
    RESET ROLE;
    ASSERT v_cnt = 2,
      format('FAIL T28: actor %s esperaba 2 comprobantes subidos por buyer, obtuve %s.', v_actor, v_cnt);
  END LOOP;

  RAISE NOTICE 'PASS T28';
END $$;

-- T29: vendedor intenta subir a transfer-proofs/{transfer_id}/... cuando fee_payer = 'buyer' -> falla (42501)
DO $$
DECLARE
  v_seller  uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_tid     text;
  v_blocked boolean;
BEGIN
  FOREACH v_tid IN ARRAY ARRAY[
    'eeee0004-4444-4444-8444-444444444444',
    'eeee0005-5555-4555-8555-555555555555'
  ] LOOP
    v_blocked := false;
    BEGIN
      PERFORM pg_temp.as_user(v_seller);
      INSERT INTO storage.objects (bucket_id, name)
      VALUES ('transfer-proofs', v_tid || '/seller-try-when-buyer-pays.pdf');
    EXCEPTION WHEN insufficient_privilege THEN
      v_blocked := true;
    END;
    RESET ROLE;
    ASSERT v_blocked,
      format('FAIL T29: vendedor pudo insertar en transfer-proofs/%s cuando fee_payer = buyer.', v_tid);
  END LOOP;

  RAISE NOTICE 'PASS T29';
END $$;

-- T30: comprador intenta subir a transfer-proofs/{transfer_id}/... cuando fee_payer = 'seller' -> falla (42501)
DO $$
DECLARE
  v_buyer   uuid := '33333333-3333-4333-8333-333333333333'::uuid;
  v_tid     text;
  v_blocked boolean;
BEGIN
  FOREACH v_tid IN ARRAY ARRAY[
    'eeee0001-1111-4111-8111-111111111111',
    'eeee0002-2222-4222-8222-222222222222'
  ] LOOP
    v_blocked := false;
    BEGIN
      PERFORM pg_temp.as_user(v_buyer);
      INSERT INTO storage.objects (bucket_id, name)
      VALUES ('transfer-proofs', v_tid || '/buyer-try-when-seller-pays.pdf');
    EXCEPTION WHEN insufficient_privilege THEN
      v_blocked := true;
    END;
    RESET ROLE;
    ASSERT v_blocked,
      format('FAIL T30: comprador pudo insertar en transfer-proofs/%s cuando fee_payer = seller.', v_tid);
  END LOOP;

  RAISE NOTICE 'PASS T30';
END $$;

RESET ROLE;

ROLLBACK;

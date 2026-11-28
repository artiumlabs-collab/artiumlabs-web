-- ============================================================================
-- ARTIUMLABS v3.1 — SCRIPT DE VERIFICACIÓN MANUAL: 0004_owner_privacy (T1–T29)
-- Uso: Ejecutar completo en el SQL Editor de Supabase o mediante psql sobre
--      una BD con 0001 + 0002 + 0003 + 0004 aplicadas. Todo corre dentro de
--      BEGIN ... ROLLBACK sin dejar datos residuales.
-- ============================================================================

BEGIN;

-- Helper de sesión por usuario (NULL => anon).
-- Nota de auditoría RLS: cada caso ejecuta RLS real combinando SET LOCAL ROLE
-- (anon / authenticated) con un set_config('request.jwt.claims', ...) distinto
-- por actor (sub = UUID del usuario) —no únicamente SET ROLE—, de modo que
-- auth.uid(), is_admin() y owner_identity_visible() evalúan la identidad JWT
-- efectiva en cada consulta bajo las políticas vigentes.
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
-- 0. FIXTURES (COMO POSTGRES — LOS GUARDS NO APLICAN)
--   A   = 11111111-1111-4111-8111-111111111111 (artista)
--   C   = 22222222-2222-4222-8222-222222222222 (coleccionista privado)
--   D   = 33333333-3333-4333-8333-333333333333 (coleccionista público)
--   B   = 44444444-4444-4444-8444-444444444444 (comprador)
--   S   = 55555555-5555-4555-8555-555555555555 (ajeno)
--   ADM = 66666666-6666-4666-8666-666666666666 (admin)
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
    'test-artist-0004@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Artista Test A"}'::jsonb, now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222222'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-collector-priv-0004@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Coleccionista Privado C"}'::jsonb, now(), now()
  ),
  (
    '33333333-3333-4333-8333-333333333333'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-collector-pub-0004@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Coleccionista Público D"}'::jsonb, now(), now()
  ),
  (
    '44444444-4444-4444-8444-444444444444'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-buyer-0004@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Comprador Test B"}'::jsonb, now(), now()
  ),
  (
    '55555555-5555-4555-8555-555555555555'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-stranger-0004@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ajeno Test S"}'::jsonb, now(), now()
  ),
  (
    '66666666-6666-4666-8666-666666666666'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-admin-0004@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Admin Test ADM"}'::jsonb, now(), now()
  );

UPDATE public.profiles
SET roles = ARRAY['buyer', 'artist']::text[],
    artist_alias = 'Alias Artista A',
    is_verified_creator = true,
    is_active = true
WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    full_name = 'Coleccionista Privado C',
    phone = '+50255550002',
    avatar_url = 'https://cdn.example/c.webp',
    is_active = true
WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    full_name = 'Coleccionista Público D',
    is_active = true
WHERE id = '33333333-3333-4333-8333-333333333333'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    full_name = 'Comprador Test B',
    avatar_url = 'https://cdn.example/b.webp',
    is_active = true
WHERE id = '44444444-4444-4444-8444-444444444444'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    full_name = 'Ajeno Test S',
    is_active = true
WHERE id = '55555555-5555-4555-8555-555555555555'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer', 'admin']::text[],
    full_name = 'Admin Test ADM',
    is_active = true
WHERE id = '66666666-6666-4666-8666-666666666666'::uuid;

-- Chips IDAR: dos activos (W1, W2) y uno linked (W5, para T15)
INSERT INTO public.idar_codes (
  code, hardware_type, lifecycle_status, assigned_artist_id, activated_at
) VALUES
  ('AR-2026-P001', 'nfc_ntag', 'active', '11111111-1111-4111-8111-111111111111'::uuid, now()),
  ('AR-2026-P002', 'nfc_ntag', 'active', '11111111-1111-4111-8111-111111111111'::uuid, now()),
  ('AR-2026-P005', 'nfc_ntag', 'linked', '11111111-1111-4111-8111-111111111111'::uuid, NULL);

-- Obras:
--   W1        = aaaa0001-... (artist A, owner C, private_collection, sold)
--   W2        = aaaa0002-... (artist A, owner D, public, sold)
--   W3        = aaaa0003-... (artist A, owner A, public, draft)
--   W4        = aaaa0004-... (artist A, owner C, private_collection, published, precio 1500)
--   W4_FROZEN = aaaa0006-... (artist A, owner C, private_collection, published, market_frozen=true)
--   W5        = aaaa0005-... (artist A, owner D, public, sold, chip linked)
INSERT INTO public.artworks (
  id, artist_id, current_owner_id, title, technique, price_gtq, status,
  owner_visibility, collection_type, physical_location, market_frozen, idar_code
) VALUES
  (
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'Obra Privada W1', 'Óleo sobre lienzo', 2500.00, 'sold',
    'private_collection', 'private_collection', 'Bóveda Secreta Zona 14', false, 'AR-2026-P001'
  ),
  (
    'aaaa0002-2222-4222-8222-222222222222'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'Obra Pública W2', 'Acrílico sobre lienzo', 1800.00, 'sold',
    'public', 'public', 'Galería Pública Antigua', false, 'AR-2026-P002'
  ),
  (
    'aaaa0003-3333-4333-8333-333333333333'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Obra Borrador W3', 'Acuarela sobre papel', 900.00, 'draft',
    'public', 'public', 'Taller Cobán', false, NULL
  ),
  (
    'aaaa0004-4444-4444-8444-444444444444'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'Obra Reventa Privada W4', 'Técnica mixta', 1500.00, 'published',
    'private_collection', 'private_collection', 'Colección Privada GT', false, NULL
  ),
  (
    'aaaa0006-6666-4666-8666-666666666666'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'Obra Congelada W4F', 'Óleo sobre lienzo', 1500.00, 'published',
    'private_collection', 'private_collection', 'Colección Privada GT', true, NULL
  ),
  (
    'aaaa0005-5555-4555-8555-555555555555'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'Obra Chip Linked W5', 'Grabado', 1200.00, 'sold',
    'public', 'public', 'Galería Central', false, 'AR-2026-P005'
  );

UPDATE public.idar_codes SET artwork_id = 'aaaa0001-1111-4111-8111-111111111111'::uuid WHERE code = 'AR-2026-P001';
UPDATE public.idar_codes SET artwork_id = 'aaaa0002-2222-4222-8222-222222222222'::uuid WHERE code = 'AR-2026-P002';
UPDATE public.idar_codes SET artwork_id = 'aaaa0005-5555-4555-8555-555555555555'::uuid WHERE code = 'AR-2026-P005';

-- Cadena de custodia inicial:
--   W1: [A -> C, snapshot private_collection]
--   W2: [A -> D, snapshot public]
INSERT INTO public.custody_chain (
  id, artwork_id, from_owner_id, to_owner_id, transfer_type,
  reference_value_gtq, owner_visibility, recorded_at
) VALUES
  (
    'cc000001-1111-4111-8111-111111111111'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'primary_sale', 2500.00, 'private_collection', now() - interval '2 days'
  ),
  (
    'cc000002-2222-4222-8222-222222222222'::uuid,
    'aaaa0002-2222-4222-8222-222222222222'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'primary_sale', 1800.00, 'public', now() - interval '1 day'
  );

-- Certificaciones: W1 y W2 con chip active; W5 con chip linked
INSERT INTO public.certifications (
  id, artwork_id, owner_id, idar_code, reference_value_gtq, service_tier, coa_pdf_url
) VALUES
  (
    'ce000001-1111-4111-8111-111111111111'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'AR-2026-P001', 2500.00, 'collection', 'https://r2-private.example/coa-w1.pdf'
  ),
  (
    'ce000002-2222-4222-8222-222222222222'::uuid,
    'aaaa0002-2222-4222-8222-222222222222'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'AR-2026-P002', 1800.00, 'idar_nfc', 'https://r2-private.example/coa-w2.pdf'
  ),
  (
    'ce000005-5555-4555-8555-555555555555'::uuid,
    'aaaa0005-5555-4555-8555-555555555555'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid,
    'AR-2026-P005', 1200.00, 'idar_nfc', NULL
  );

-- Sala de trato R(W4, buyer B, seller C)
INSERT INTO public.deal_rooms (
  id, artwork_id, seller_id, buyer_id, frozen_price_gtq, status
) VALUES (
  'dd000001-1111-4111-8111-111111111111'::uuid,
  'aaaa0004-4444-4444-8444-444444444444'::uuid,
  '22222222-2222-4222-8222-222222222222'::uuid,
  '44444444-4444-4444-8444-444444444444'::uuid,
  1500.00,
  'open'
);

-- ============================================================================
-- T1: anon SELECT de artworks base -> 0 filas
-- ============================================================================
DO $$
DECLARE v_count integer;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT count(*) INTO v_count FROM public.artworks;
  RESET ROLE;
  ASSERT v_count = 0, format('FAIL T1: anon vio %s filas en artworks base (esperado 0).', v_count);
  RAISE NOTICE 'PASS T1';
END $$;

-- ============================================================================
-- T2: anon public_artworks W1 -> current_owner_id y physical_location NULL, owner_masked = true
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT current_owner_id, physical_location, owner_masked
    INTO v_row
  FROM public.public_artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;
  RESET ROLE;

  ASSERT FOUND, 'FAIL T2: W1 no apareció en public_artworks para anon.';
  ASSERT v_row.current_owner_id IS NULL, 'FAIL T2: current_owner_id no fue enmascarado.';
  ASSERT v_row.physical_location IS NULL, 'FAIL T2: physical_location no fue enmascarado.';
  ASSERT v_row.owner_masked IS TRUE, 'FAIL T2: owner_masked debió ser true.';
  RAISE NOTICE 'PASS T2';
END $$;

-- ============================================================================
-- T3: anon public_artworks W2 -> current_owner_id visible, owner_masked = false
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT current_owner_id, physical_location, owner_masked
    INTO v_row
  FROM public.public_artworks
  WHERE id = 'aaaa0002-2222-4222-8222-222222222222'::uuid;
  RESET ROLE;

  ASSERT FOUND, 'FAIL T3: W2 no apareció en public_artworks para anon.';
  ASSERT v_row.current_owner_id = '33333333-3333-4333-8333-333333333333'::uuid,
    'FAIL T3: current_owner_id de W2 debió ser D.';
  ASSERT v_row.physical_location = 'Galería Pública Antigua',
    'FAIL T3: physical_location de W2 debió ser visible.';
  ASSERT v_row.owner_masked IS FALSE, 'FAIL T3: owner_masked debió ser false.';
  RAISE NOTICE 'PASS T3';
END $$;

-- ============================================================================
-- T4: C (dueño) en artworks base y public_artworks W1 -> ve su current_owner_id en ambos
-- ============================================================================
DO $$
DECLARE
  v_base_owner uuid;
  v_view record;
BEGIN
  PERFORM pg_temp.as_user('22222222-2222-4222-8222-222222222222'::uuid);

  SELECT current_owner_id INTO v_base_owner
  FROM public.artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;

  SELECT current_owner_id, physical_location, owner_masked INTO v_view
  FROM public.public_artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;

  RESET ROLE;

  ASSERT v_base_owner = '22222222-2222-4222-8222-222222222222'::uuid,
    'FAIL T4: C no vio su current_owner_id en artworks base.';
  ASSERT v_view.current_owner_id = '22222222-2222-4222-8222-222222222222'::uuid
     AND v_view.physical_location = 'Bóveda Secreta Zona 14'
     AND v_view.owner_masked IS FALSE,
    'FAIL T4: C no vio su propia titularidad en public_artworks.';
  RAISE NOTICE 'PASS T4';
END $$;

-- ============================================================================
-- T5: A (artista) -> base W1: 0 filas / base W3: 1 fila / public_artworks W1: owner NULL
-- ============================================================================
DO $$
DECLARE
  v_w1_base integer;
  v_w3_base integer;
  v_w1_view record;
BEGIN
  PERFORM pg_temp.as_user('11111111-1111-4111-8111-111111111111'::uuid);

  SELECT count(*) INTO v_w1_base
  FROM public.artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;

  SELECT count(*) INTO v_w3_base
  FROM public.artworks
  WHERE id = 'aaaa0003-3333-4333-8333-333333333333'::uuid;

  SELECT current_owner_id, owner_masked INTO v_w1_view
  FROM public.public_artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;

  RESET ROLE;

  ASSERT v_w1_base = 0, format('FAIL T5: A vio W1 privada en artworks base (%s filas).', v_w1_base);
  ASSERT v_w3_base = 1, format('FAIL T5: A no vio su borrador W3 en artworks base (%s filas).', v_w3_base);
  ASSERT v_w1_view.current_owner_id IS NULL AND v_w1_view.owner_masked IS TRUE,
    'FAIL T5: A vio el dueño de W1 privada en public_artworks.';
  RAISE NOTICE 'PASS T5';
END $$;

-- ============================================================================
-- T6: S (ajeno) -> base W1: 0 filas
-- ============================================================================
DO $$
DECLARE v_count integer;
BEGIN
  PERFORM pg_temp.as_user('55555555-5555-4555-8555-555555555555'::uuid);
  SELECT count(*) INTO v_count
  FROM public.artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;
  RESET ROLE;

  ASSERT v_count = 0, format('FAIL T6: S vio W1 en artworks base (%s filas).', v_count);
  RAISE NOTICE 'PASS T6';
END $$;

-- ============================================================================
-- T7: ADM (admin) -> public_artworks W1: owner visible
-- ============================================================================
DO $$
DECLARE v_view record;
BEGIN
  PERFORM pg_temp.as_user('66666666-6666-4666-8666-666666666666'::uuid);
  SELECT current_owner_id, physical_location, owner_masked INTO v_view
  FROM public.public_artworks
  WHERE id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;
  RESET ROLE;

  ASSERT v_view.current_owner_id = '22222222-2222-4222-8222-222222222222'::uuid
     AND v_view.physical_location = 'Bóveda Secreta Zona 14'
     AND v_view.owner_masked IS FALSE,
    'FAIL T7: ADM no vio current_owner_id de W1 en public_artworks.';
  RAISE NOTICE 'PASS T7';
END $$;

-- ============================================================================
-- T8: anon public_artworks -> sin columnas current_valuation_gtq, last_valuation_update,
--     market_frozen, deleted_at (information_schema)
-- ============================================================================
DO $$
DECLARE v_forbidden integer;
BEGIN
  RESET ROLE;
  SELECT count(*) INTO v_forbidden
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'public_artworks'
    AND column_name = ANY (ARRAY[
      'current_valuation_gtq', 'last_valuation_update', 'market_frozen', 'deleted_at'
    ]);

  ASSERT v_forbidden = 0,
    format('FAIL T8: public_artworks expone %s columnas prohibidas.', v_forbidden);
  RAISE NOTICE 'PASS T8';
END $$;

-- ============================================================================
-- T9: anon public_custody_chain W1 -> to_owner_id NULL + to_owner_masked=true;
--     from_owner_id (artista A) visible + from_owner_masked=false
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT from_owner_id, to_owner_id, from_owner_masked, to_owner_masked
    INTO v_row
  FROM public.public_custody_chain
  WHERE id = 'cc000001-1111-4111-8111-111111111111'::uuid;
  RESET ROLE;

  ASSERT FOUND, 'FAIL T9: eslabón de W1 no apareció en public_custody_chain.';
  ASSERT v_row.to_owner_id IS NULL AND v_row.to_owner_masked IS TRUE,
    'FAIL T9: to_owner_id de W1 privada no fue enmascarado.';
  ASSERT v_row.from_owner_id = '11111111-1111-4111-8111-111111111111'::uuid
     AND v_row.from_owner_masked IS FALSE,
    'FAIL T9: from_owner_id (artista A) debió ser visible.';
  RAISE NOTICE 'PASS T9';
END $$;

-- ============================================================================
-- T10: anon cadena de reventa privado -> B -> from_owner_masked = true (snapshot previo)
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  -- Sembrar segundo eslabón de reventa en W1: C (prev private_collection) -> B (public)
  RESET ROLE;
  INSERT INTO public.custody_chain (
    id, artwork_id, from_owner_id, to_owner_id, transfer_type,
    reference_value_gtq, owner_visibility, recorded_at
  ) VALUES (
    'cc000010-1111-4111-8111-111111111111'::uuid,
    'aaaa0001-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    '44444444-4444-4444-8444-444444444444'::uuid,
    'resale', 3200.00, 'public', now() - interval '1 hour'
  );

  PERFORM pg_temp.as_user(NULL);
  SELECT from_owner_id, to_owner_id, from_owner_masked, to_owner_masked
    INTO v_row
  FROM public.public_custody_chain
  WHERE id = 'cc000010-1111-4111-8111-111111111111'::uuid;
  RESET ROLE;

  ASSERT FOUND, 'FAIL T10: eslabón de reventa no apareció en public_custody_chain.';
  ASSERT v_row.from_owner_id IS NULL AND v_row.from_owner_masked IS TRUE,
    'FAIL T10: from_owner_id en reventa tras eslabón privado debió quedar enmascarado.';
  ASSERT v_row.to_owner_id = '44444444-4444-4444-8444-444444444444'::uuid
     AND v_row.to_owner_masked IS FALSE,
    'FAIL T10: to_owner_id (B, public) debió ser visible.';
  RAISE NOTICE 'PASS T10';
END $$;

-- ============================================================================
-- T11: D pone artworks.owner_visibility = 'private_collection' en W2 ->
--      el eslabón previo con snapshot 'public' queda to_owner_masked = true
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  PERFORM pg_temp.as_user('33333333-3333-4333-8333-333333333333'::uuid);
  UPDATE public.artworks
  SET owner_visibility = 'private_collection'
  WHERE id = 'aaaa0002-2222-4222-8222-222222222222'::uuid;
  RESET ROLE;

  PERFORM pg_temp.as_user(NULL);
  SELECT to_owner_id, to_owner_masked INTO v_row
  FROM public.public_custody_chain
  WHERE id = 'cc000002-2222-4222-8222-222222222222'::uuid;
  RESET ROLE;

  ASSERT FOUND, 'FAIL T11: eslabón de W2 no apareció en public_custody_chain.';
  ASSERT v_row.to_owner_id IS NULL AND v_row.to_owner_masked IS TRUE,
    'FAIL T11: al cambiar W2 a private_collection, to_owner_id del titular vigente debió enmascararse.';
  RAISE NOTICE 'PASS T11';
END $$;

-- ============================================================================
-- T12: anon / C en custody_chain base -> 0 filas / solo sus eslabones
-- ============================================================================
DO $$
DECLARE
  v_anon_count integer;
  v_c_total integer;
  v_c_foreign integer;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT count(*) INTO v_anon_count FROM public.custody_chain;
  RESET ROLE;

  PERFORM pg_temp.as_user('22222222-2222-4222-8222-222222222222'::uuid);
  SELECT count(*) INTO v_c_total FROM public.custody_chain;
  SELECT count(*) INTO v_c_foreign
  FROM public.custody_chain
  WHERE from_owner_id IS DISTINCT FROM '22222222-2222-4222-8222-222222222222'::uuid
    AND to_owner_id   IS DISTINCT FROM '22222222-2222-4222-8222-222222222222'::uuid;
  RESET ROLE;

  ASSERT v_anon_count = 0, format('FAIL T12: anon vio %s filas en custody_chain base.', v_anon_count);
  ASSERT v_c_total = 2, format('FAIL T12: C debió ver exactamente sus 2 eslabones (vio %s).', v_c_total);
  ASSERT v_c_foreign = 0, format('FAIL T12: C vio %s eslabones ajenos.', v_c_foreign);
  RAISE NOTICE 'PASS T12';
END $$;

-- ============================================================================
-- T13: anon public_certifications W1 -> owner_id NULL, owner_masked, coa_available;
--      sin columna coa_pdf_url
-- ============================================================================
DO $$
DECLARE
  v_row record;
  v_has_pdf_col integer;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT owner_id, owner_masked, coa_available, idar_code
    INTO v_row
  FROM public.public_certifications
  WHERE artwork_id = 'aaaa0001-1111-4111-8111-111111111111'::uuid;
  RESET ROLE;

  SELECT count(*) INTO v_has_pdf_col
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'public_certifications'
    AND column_name = 'coa_pdf_url';

  ASSERT FOUND, 'FAIL T13: certificación de W1 no apareció en public_certifications.';
  ASSERT v_row.owner_id IS NULL AND v_row.owner_masked IS TRUE,
    'FAIL T13: owner_id de W1 privada no fue enmascarado en public_certifications.';
  ASSERT v_row.coa_available IS TRUE, 'FAIL T13: coa_available debió ser true.';
  ASSERT v_has_pdf_col = 0, 'FAIL T13: public_certifications no debe exponer coa_pdf_url.';
  RAISE NOTICE 'PASS T13';
END $$;

-- ============================================================================
-- T14: anon / C en certifications base -> 0 filas / solo las suyas
-- ============================================================================
DO $$
DECLARE
  v_anon_count integer;
  v_c_count integer;
  v_c_foreign integer;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT count(*) INTO v_anon_count FROM public.certifications;
  RESET ROLE;

  PERFORM pg_temp.as_user('22222222-2222-4222-8222-222222222222'::uuid);
  SELECT count(*) INTO v_c_count FROM public.certifications;
  SELECT count(*) INTO v_c_foreign
  FROM public.certifications
  WHERE owner_id IS DISTINCT FROM '22222222-2222-4222-8222-222222222222'::uuid;
  RESET ROLE;

  ASSERT v_anon_count = 0, format('FAIL T14: anon vio %s filas en certifications base.', v_anon_count);
  ASSERT v_c_count = 1, format('FAIL T14: C debió ver exactamente 1 certificación propia (vio %s).', v_c_count);
  ASSERT v_c_foreign = 0, format('FAIL T14: C vio %s certificaciones ajenas.', v_c_foreign);
  RAISE NOTICE 'PASS T14';
END $$;

-- ============================================================================
-- T15: anon certificado cuyo chip está linked (W5) -> no aparece en public_certifications
-- ============================================================================
DO $$
DECLARE v_count integer;
BEGIN
  PERFORM pg_temp.as_user(NULL);
  SELECT count(*) INTO v_count
  FROM public.public_certifications
  WHERE artwork_id = 'aaaa0005-5555-4555-8555-555555555555'::uuid
     OR idar_code = 'AR-2026-P005';
  RESET ROLE;

  ASSERT v_count = 0,
    format('FAIL T15: certificado con chip linked apareció en public_certifications (%s filas).', v_count);
  RAISE NOTICE 'PASS T15';
END $$;

-- ============================================================================
-- T16: C (vendedor) get_deal_counterparties({R}) -> rol buyer, display_name de B, is_masked=false
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  PERFORM pg_temp.as_user('22222222-2222-4222-8222-222222222222'::uuid);
  SELECT * INTO v_row
  FROM public.get_deal_counterparties(ARRAY['dd000001-1111-4111-8111-111111111111'::uuid]);
  RESET ROLE;

  ASSERT FOUND, 'FAIL T16: vendedor C no obtuvo fila de contraparte para R.';
  ASSERT v_row.counterparty_role = 'buyer',
    format('FAIL T16: counterparty_role esperado buyer, obtenido %s.', v_row.counterparty_role);
  ASSERT v_row.counterparty_id = '44444444-4444-4444-8444-444444444444'::uuid,
    'FAIL T16: counterparty_id debió ser B.';
  ASSERT v_row.display_name = 'Comprador Test B',
    format('FAIL T16: display_name esperado Comprador Test B, obtenido %s.', v_row.display_name);
  ASSERT v_row.is_masked IS FALSE, 'FAIL T16: is_masked debió ser false para el vendedor.';
  RAISE NOTICE 'PASS T16';
END $$;

-- ============================================================================
-- T17: B (comprador) get_deal_counterparties({R}) -> rol seller, counterparty_id NULL,
--      'Colección privada', is_masked = true
-- ============================================================================
DO $$
DECLARE v_row record;
BEGIN
  PERFORM pg_temp.as_user('44444444-4444-4444-8444-444444444444'::uuid);
  SELECT * INTO v_row
  FROM public.get_deal_counterparties(ARRAY['dd000001-1111-4111-8111-111111111111'::uuid]);
  RESET ROLE;

  ASSERT FOUND, 'FAIL T17: comprador B no obtuvo fila de contraparte para R.';
  ASSERT v_row.counterparty_role = 'seller',
    format('FAIL T17: counterparty_role esperado seller, obtenido %s.', v_row.counterparty_role);
  ASSERT v_row.counterparty_id IS NULL, 'FAIL T17: counterparty_id debió ser NULL.';
  ASSERT v_row.display_name = 'Colección privada',
    format('FAIL T17: display_name esperado Colección privada, obtenido %s.', v_row.display_name);
  ASSERT v_row.avatar_url IS NULL AND v_row.is_verified_creator IS FALSE,
    'FAIL T17: avatar_url/is_verified_creator no fueron enmascarados.';
  ASSERT v_row.is_masked IS TRUE, 'FAIL T17: is_masked debió ser true.';
  RAISE NOTICE 'PASS T17';
END $$;

-- ============================================================================
-- T18: S / anon en get_deal_counterparties({R}) -> 0 filas / permission denied
-- ============================================================================
DO $$
DECLARE
  v_s_count integer;
  v_anon_denied boolean := false;
BEGIN
  PERFORM pg_temp.as_user('55555555-5555-4555-8555-555555555555'::uuid);
  SELECT count(*) INTO v_s_count
  FROM public.get_deal_counterparties(ARRAY['dd000001-1111-4111-8111-111111111111'::uuid]);
  RESET ROLE;

  ASSERT v_s_count = 0, format('FAIL T18: ajeno S obtuvo %s filas de sala ajena.', v_s_count);

  PERFORM pg_temp.as_user(NULL);
  BEGIN
    PERFORM * FROM public.get_deal_counterparties(ARRAY['dd000001-1111-4111-8111-111111111111'::uuid]);
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_anon_denied := true;
  END;
  RESET ROLE;

  ASSERT v_anon_denied, 'FAIL T18: anon pudo invocar get_deal_counterparties.';
  RAISE NOTICE 'PASS T18';
END $$;

-- ============================================================================
-- T19: C pasa 101 ids a get_deal_counterparties -> excepción 22023
-- ============================================================================
DO $$
DECLARE
  v_ids uuid[];
  v_rejected boolean := false;
BEGIN
  SELECT array_agg(gen_random_uuid()) INTO v_ids FROM generate_series(1, 101);

  PERFORM pg_temp.as_user('22222222-2222-4222-8222-222222222222'::uuid);
  BEGIN
    PERFORM * FROM public.get_deal_counterparties(v_ids);
  EXCEPTION
    WHEN invalid_parameter_value THEN
      v_rejected := true;
  END;
  RESET ROLE;

  ASSERT v_rejected, 'FAIL T19: 101 ids debieron lanzar SQLSTATE 22023.';
  RAISE NOTICE 'PASS T19';
END $$;

-- ============================================================================
-- T20: C verifica columnas del retorno de get_deal_counterparties -> solo las 7 definidas
-- ============================================================================
DO $$
DECLARE
  v_cols text[];
  v_expected text[] := ARRAY[
    'deal_room_id', 'counterparty_role', 'counterparty_id',
    'display_name', 'avatar_url', 'is_verified_creator', 'is_masked'
  ];
BEGIN
  RESET ROLE;
  SELECT array_agg(p.parameter_name::text ORDER BY p.ordinal_position)
    INTO v_cols
  FROM information_schema.routines r
  JOIN information_schema.parameters p
    ON p.specific_schema = r.specific_schema
   AND p.specific_name   = r.specific_name
  WHERE r.routine_schema = 'public'
    AND r.routine_name   = 'get_deal_counterparties'
    AND p.parameter_mode = 'OUT';

  ASSERT v_cols = v_expected,
    format('FAIL T20: columnas de retorno inesperadas: %s (esperado %s).', v_cols, v_expected);
  RAISE NOTICE 'PASS T20';
END $$;

-- ============================================================================
-- T21: B INSERT en deal_rooms sobre W4 con seller_id y frozen_price_gtq falsos ->
--      persisten seller_id = C y frozen_price_gtq = 1500, status = 'open'
-- ============================================================================
DO $$
DECLARE
  v_room_id uuid;
  v_saved record;
BEGIN
  PERFORM pg_temp.as_user('44444444-4444-4444-8444-444444444444'::uuid);
  INSERT INTO public.deal_rooms (artwork_id, seller_id, buyer_id, frozen_price_gtq, status)
  VALUES (
    'aaaa0004-4444-4444-8444-444444444444'::uuid,
    '55555555-5555-4555-8555-555555555555'::uuid, -- seller falso
    '44444444-4444-4444-8444-444444444444'::uuid,
    1.00,                                         -- precio falso
    'completed'                                   -- estado falso
  )
  RETURNING id, seller_id, frozen_price_gtq, status INTO v_saved;
  RESET ROLE;

  ASSERT v_saved.seller_id = '22222222-2222-4222-8222-222222222222'::uuid,
    format('FAIL T21: seller_id debió ser C, obtenido %s.', v_saved.seller_id);
  ASSERT v_saved.frozen_price_gtq = 1500.00,
    format('FAIL T21: frozen_price_gtq debió ser 1500.00, obtenido %s.', v_saved.frozen_price_gtq);
  ASSERT v_saved.status = 'open',
    format('FAIL T21: status debió ser open, obtenido %s.', v_saved.status);
  RAISE NOTICE 'PASS T21';
END $$;

-- ============================================================================
-- T22: B INSERT con buyer_id = S -> excepción 42501
-- ============================================================================
DO $$
DECLARE v_rejected boolean := false;
BEGIN
  PERFORM pg_temp.as_user('44444444-4444-4444-8444-444444444444'::uuid);
  BEGIN
    INSERT INTO public.deal_rooms (artwork_id, seller_id, buyer_id, frozen_price_gtq)
    VALUES (
      'aaaa0004-4444-4444-8444-444444444444'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      '55555555-5555-4555-8555-555555555555'::uuid, -- buyer suplantado
      1500.00
    );
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_rejected := true;
  END;
  RESET ROLE;

  ASSERT v_rejected, 'FAIL T22: B pudo insertar deal_room con buyer_id = S.';
  RAISE NOTICE 'PASS T22';
END $$;

-- ============================================================================
-- T23: C INSERT sobre su propia W4 -> excepción 42501
-- ============================================================================
DO $$
DECLARE v_rejected boolean := false;
BEGIN
  PERFORM pg_temp.as_user('22222222-2222-4222-8222-222222222222'::uuid);
  BEGIN
    INSERT INTO public.deal_rooms (artwork_id, seller_id, buyer_id, frozen_price_gtq)
    VALUES (
      'aaaa0004-4444-4444-8444-444444444444'::uuid,
      '55555555-5555-4555-8555-555555555555'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      1500.00
    );
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_rejected := true;
  END;
  RESET ROLE;

  ASSERT v_rejected, 'FAIL T23: C pudo abrir deal_room sobre su propia obra W4.';
  RAISE NOTICE 'PASS T23';
END $$;

-- ============================================================================
-- T24: B INSERT sobre W3 (draft) y sobre obra con market_frozen -> 42501 «no está disponible»
-- ============================================================================
DO $$
DECLARE
  v_draft_msg text := '';
  v_frozen_msg text := '';
BEGIN
  PERFORM pg_temp.as_user('44444444-4444-4444-8444-444444444444'::uuid);

  BEGIN
    INSERT INTO public.deal_rooms (artwork_id, seller_id, buyer_id, frozen_price_gtq)
    VALUES (
      'aaaa0003-3333-4333-8333-333333333333'::uuid,
      '11111111-1111-4111-8111-111111111111'::uuid,
      '44444444-4444-4444-8444-444444444444'::uuid,
      900.00
    );
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_draft_msg := SQLERRM;
  END;

  BEGIN
    INSERT INTO public.deal_rooms (artwork_id, seller_id, buyer_id, frozen_price_gtq)
    VALUES (
      'aaaa0006-6666-4666-8666-666666666666'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      '44444444-4444-4444-8444-444444444444'::uuid,
      1500.00
    );
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_frozen_msg := SQLERRM;
  END;

  RESET ROLE;

  ASSERT v_draft_msg LIKE '%no está disponible%',
    format('FAIL T24 (draft): esperado mensaje con "no está disponible", obtenido "%s".', v_draft_msg);
  ASSERT v_frozen_msg LIKE '%no está disponible%',
    format('FAIL T24 (market_frozen): esperado mensaje con "no está disponible", obtenido "%s".', v_frozen_msg);
  RAISE NOTICE 'PASS T24';
END $$;

-- ============================================================================
-- T25: B invoca SELECT * FROM deal_room_seed_from_artwork(...) directo -> 42501 (pg_trigger_depth)
-- ============================================================================
DO $$
DECLARE v_rejected boolean := false;
BEGIN
  PERFORM pg_temp.as_user('44444444-4444-4444-8444-444444444444'::uuid);
  BEGIN
    PERFORM * FROM public.deal_room_seed_from_artwork('aaaa0004-4444-4444-8444-444444444444'::uuid);
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_rejected := true;
  END;
  RESET ROLE;

  ASSERT v_rejected, 'FAIL T25: B pudo invocar deal_room_seed_from_artwork directamente.';
  RAISE NOTICE 'PASS T25';
END $$;

-- ============================================================================
-- T26: B UPDATE de frozen_price_gtq / transición inválida -> 42501 (regresión 0002)
-- ============================================================================
DO $$
DECLARE
  v_price_rejected boolean := false;
  v_status_rejected boolean := false;
BEGIN
  PERFORM pg_temp.as_user('44444444-4444-4444-8444-444444444444'::uuid);

  BEGIN
    UPDATE public.deal_rooms
    SET frozen_price_gtq = 1.00
    WHERE id = 'dd000001-1111-4111-8111-111111111111'::uuid;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_price_rejected := true;
  END;

  BEGIN
    UPDATE public.deal_rooms
    SET status = 'completed'
    WHERE id = 'dd000001-1111-4111-8111-111111111111'::uuid;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_status_rejected := true;
  END;

  RESET ROLE;

  ASSERT v_price_rejected, 'FAIL T26 (frozen_price_gtq): B pudo mutar frozen_price_gtq.';
  ASSERT v_status_rejected, 'FAIL T26 (status=completed): B pudo marcar deal_room como completed.';
  RAISE NOTICE 'PASS T26';
END $$;

-- ============================================================================
-- T27: catálogo pg_policies de las 3 tablas (SELECT/ALL) -> solo las 3 *_select permitidas
-- ============================================================================
DO $$
DECLARE
  v_policies text[];
  v_expected text[] := ARRAY[
    'artworks.artworks_scoped_select',
    'certifications.certifications_owner_select',
    'custody_chain.custody_chain_parties_select'
  ];
BEGIN
  RESET ROLE;
  SELECT array_agg(tablename || '.' || policyname ORDER BY tablename, policyname)
    INTO v_policies
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('artworks', 'custody_chain', 'certifications')
    AND cmd IN ('SELECT', 'ALL');

  ASSERT v_policies = v_expected,
    format('FAIL T27: políticas SELECT/ALL inesperadas: %s (esperado %s).', v_policies, v_expected);
  RAISE NOTICE 'PASS T27';
END $$;

-- ============================================================================
-- T28: catálogo privilegios: anon sin EXECUTE en RPCs; anon con SELECT (y sin escrituras) en vistas
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;

  ASSERT NOT has_function_privilege('anon', 'public.get_deal_counterparties(uuid[])', 'EXECUTE'),
    'FAIL T28: anon no debe tener EXECUTE en get_deal_counterparties.';
  ASSERT NOT has_function_privilege('anon', 'public.deal_room_seed_from_artwork(uuid)', 'EXECUTE'),
    'FAIL T28: anon no debe tener EXECUTE en deal_room_seed_from_artwork.';

  ASSERT has_table_privilege('anon', 'public.public_artworks', 'SELECT'),
    'FAIL T28: anon debe tener SELECT en public_artworks.';
  ASSERT has_table_privilege('anon', 'public.public_custody_chain', 'SELECT'),
    'FAIL T28: anon debe tener SELECT en public_custody_chain.';
  ASSERT has_table_privilege('anon', 'public.public_certifications', 'SELECT'),
    'FAIL T28: anon debe tener SELECT en public_certifications.';

  ASSERT NOT has_table_privilege('anon', 'public.public_artworks', 'INSERT')
     AND NOT has_table_privilege('anon', 'public.public_artworks', 'UPDATE')
     AND NOT has_table_privilege('anon', 'public.public_artworks', 'DELETE'),
    'FAIL T28: anon no debe tener escritura en public_artworks.';

  RAISE NOTICE 'PASS T28';
END $$;

-- ============================================================================
-- T29: E2E complete_ownership_transfer hacia private_collection ->
--      public_custody_chain enmascara el nuevo eslabón para anon
--      (to_owner_id IS NULL, to_owner_masked = true), mientras el nuevo titular
--      (B) sí ve su to_owner_id (to_owner_masked = false)
-- ============================================================================
DO $$
DECLARE
  v_artwork_id  uuid := 'aaaa0007-7777-4777-8777-777777777777'::uuid;
  v_transfer_id uuid := 'ee000029-2929-4292-8292-292929292929'::uuid;
  v_artist_id   uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  v_buyer_id    uuid := '44444444-4444-4444-8444-444444444444'::uuid;
  v_admin_id    uuid := '66666666-6666-4666-8666-666666666666'::uuid;
  v_anon_chain  record;
  v_anon_found  boolean;
  v_anon_art    record;
  v_buyer_chain record;
  v_buyer_found boolean;
  v_buyer_art   record;
BEGIN
  -- 1. Sembrar obra pública W6 (artista A -> publicada) y transferencia a private_collection
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);

  INSERT INTO public.artworks (
    id, artist_id, current_owner_id, title, technique, price_gtq, status,
    owner_visibility, collection_type, physical_location, market_frozen
  ) VALUES (
    v_artwork_id, v_artist_id, v_artist_id,
    'Obra E2E Privada W6', 'Óleo sobre lienzo', 1000.00, 'published',
    'public', 'public', 'Taller Cobán', false
  );

  PERFORM pg_temp.as_user(v_admin_id);
  PERFORM public.grant_artium_credits(
    v_buyer_id, 10, 'promo_bonus', 't29-e2e-seed', 't29-e2e-event-0004'
  );
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);

  INSERT INTO public.ownership_transfers (
    id, artwork_id, seller_id, buyer_id, sale_channel,
    frozen_price_gtq, required_credits, fee_amount_gtq, fee_payer,
    status, owner_visibility
  ) VALUES (
    v_transfer_id, v_artwork_id, v_artist_id, v_buyer_id, 'online_deal',
    1000.00, 10, 100.00, 'buyer',
    'awaiting_fee', 'private_collection'
  );

  -- 2. Comprador B ejecuta complete_ownership_transfer de punta a punta con Créditos Artium
  PERFORM pg_temp.as_user(v_buyer_id);
  PERFORM public.complete_ownership_transfer(v_transfer_id, 'artium_credits', NULL, NULL);
  RESET ROLE;

  -- 3. Verificar como anon: eslabón enmascarado (to_owner_id IS NULL, to_owner_masked = true)
  PERFORM pg_temp.as_user(NULL);
  SELECT from_owner_id, to_owner_id, from_owner_masked, to_owner_masked
    INTO v_anon_chain
  FROM public.public_custody_chain
  WHERE artwork_id = v_artwork_id;
  v_anon_found := FOUND;

  SELECT current_owner_id, owner_masked
    INTO v_anon_art
  FROM public.public_artworks
  WHERE id = v_artwork_id;
  RESET ROLE;

  ASSERT v_anon_found,
    'FAIL T29: el nuevo eslabón de W6 no apareció en public_custody_chain para anon.';
  ASSERT v_anon_chain.from_owner_id = v_artist_id AND v_anon_chain.from_owner_masked IS FALSE,
    'FAIL T29: from_owner_id (artista A) debió permanecer visible para anon.';
  ASSERT v_anon_chain.to_owner_id IS NULL AND v_anon_chain.to_owner_masked IS TRUE,
    'FAIL T29: to_owner_id debió quedar NULL y to_owner_masked = true para anon.';
  ASSERT v_anon_art.current_owner_id IS NULL AND v_anon_art.owner_masked IS TRUE,
    'FAIL T29: public_artworks debió enmascarar current_owner_id de W6 para anon.';

  -- 4. Verificar como nuevo titular B: sí ve su to_owner_id en public_custody_chain y su fila base
  PERFORM pg_temp.as_user(v_buyer_id);
  SELECT from_owner_id, to_owner_id, from_owner_masked, to_owner_masked
    INTO v_buyer_chain
  FROM public.public_custody_chain
  WHERE artwork_id = v_artwork_id;
  v_buyer_found := FOUND;

  SELECT current_owner_id, owner_visibility, status
    INTO v_buyer_art
  FROM public.artworks
  WHERE id = v_artwork_id;
  RESET ROLE;

  ASSERT v_buyer_found,
    'FAIL T29: el nuevo eslabón de W6 no apareció en public_custody_chain para el nuevo titular B.';
  ASSERT v_buyer_chain.to_owner_id = v_buyer_id AND v_buyer_chain.to_owner_masked IS FALSE,
    'FAIL T29: el nuevo titular B no vio su to_owner_id (o to_owner_masked no fue false).';
  ASSERT v_buyer_art.current_owner_id = v_buyer_id
     AND v_buyer_art.owner_visibility = 'private_collection'
     AND v_buyer_art.status = 'sold',
    'FAIL T29: la fila base de W6 no reflejó titularidad privada de B tras complete_ownership_transfer.';

  RAISE NOTICE 'PASS T29';
END $$;

RESET ROLE;

ROLLBACK;

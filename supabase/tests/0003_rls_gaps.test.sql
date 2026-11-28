-- ============================================================================
-- ARTIUMLABS v3.1 — SCRIPT DE VERIFICACIÓN MANUAL: 0003_rls_gaps (G1–G9)
-- Uso: Ejecutar completo en el SQL Editor de Supabase o mediante psql sobre
--      una BD con 0001 + 0002 + 0003 aplicadas. Todo corre dentro de
--      BEGIN ... ROLLBACK sin dejar datos residuales.
--
-- Reutiliza el mismo patrón de fixtures A/B/C/admin de 0002_rls_hardening.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 0. FIXTURES (COMO POSTGRES)
-- ============================================================================

RESET ROLE;

-- Usuarios de prueba en auth.users (handle_new_user crea sus filas en public.profiles)
INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) VALUES
  (
    '11111111-1111-4111-8111-111111111111'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-artist-0003@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Artista Test A"}'::jsonb, now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222222'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-buyer-0003@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Comprador Test B"}'::jsonb, now(), now()
  ),
  (
    '33333333-3333-4333-8333-333333333333'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-third-0003@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Tercero Test C"}'::jsonb, now(), now()
  ),
  (
    '44444444-4444-4444-8444-444444444444'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-admin-0003@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Admin Test"}'::jsonb, now(), now()
  );

UPDATE public.profiles
SET roles = ARRAY['buyer', 'artist', 'artisan']::text[],
    is_active = true
WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    is_active = true
WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    is_active = true
WHERE id = '33333333-3333-4333-8333-333333333333'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer', 'admin']::text[],
    is_active = true
WHERE id = '44444444-4444-4444-8444-444444444444'::uuid;

-- Ubicación determinista para pruebas de crafts (G3)
INSERT INTO public.locations (id, name, slug, type)
VALUES ('10ca1111-1111-4111-8111-111111111111'::uuid, 'Cobán Test 0003', 'coban-test-0003', 'region');

-- Código IDAR activo asignado a A (G1)
INSERT INTO public.idar_codes (
  code, hardware_type, lifecycle_status, assigned_artist_id,
  activation_pin_hash, batch_code, activated_at
) VALUES (
  'AR-2026-G101',
  'nfc_ntag',
  'active',
  '11111111-1111-4111-8111-111111111111'::uuid,
  'sha256-pin-secreto-no-exponer',
  'BATCH-2026-01',
  now()
);

-- Obra vendida de artista A cuyo dueño actual es B (G5) y obra publicada de A (G7)
INSERT INTO public.artworks (
  id, artist_id, current_owner_id, title, technique, price_gtq, status,
  owner_visibility, collection_type
) VALUES
  (
    'aaaa5555-5555-4555-8555-555555555555'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'Obra Coleccionista G5', 'Óleo sobre lienzo', 1800.00, 'sold',
    'public', 'public'
  ),
  (
    'aaaa7777-7777-4777-8777-777777777777'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Obra Sala G7', 'Acrílico sobre lienzo', 900.00, 'published',
    'public', 'public'
  );

-- Salas de trato: una abierta y una completada (G7)
INSERT INTO public.deal_rooms (id, artwork_id, seller_id, buyer_id, frozen_price_gtq, status)
VALUES
  (
    'dddd7771-7777-4777-8777-777777777771'::uuid,
    'aaaa7777-7777-4777-8777-777777777777'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    900.00,
    'open'
  ),
  (
    'dddd7772-7777-4777-8777-777777777772'::uuid,
    'aaaa5555-5555-4555-8555-555555555555'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    1800.00,
    'completed'
  );

-- Lead existente para probar FK inválida en commissions (G6)
INSERT INTO public.leads (id, full_name, whatsapp, status)
VALUES (
  'f1ea0001-1111-4111-8111-111111111111'::uuid,
  'Lead Semilla G6',
  '+50255550099',
  'new'
);

-- Tenants enterprise: uno activo (dueño A) y uno inactivo (G8)
INSERT INTO public.enterprise_tenants (
  id, slug, company_name, plan_tier, monthly_fee_gtq, owner_id,
  theme_config, modules_enabled, is_active
) VALUES
  (
    'e8881111-1111-4111-8111-111111111111'::uuid,
    'tenant-activo-g8',
    'Galería Activa G8',
    'enterprise',
    1250.00,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '{"accent":"#FF5500"}'::jsonb,
    '["crm","catalog","nfc"]'::jsonb,
    true
  ),
  (
    'e8882222-2222-4222-8222-222222222222'::uuid,
    'tenant-inactivo-g8',
    'Galería Inactiva G8',
    'standard',
    150.00,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '{}'::jsonb,
    '["crm"]'::jsonb,
    false
  );

-- Transferencia con claim_token_hash para G9 (partes A y B)
INSERT INTO public.ownership_transfers (
  id, artwork_id, seller_id, buyer_id, sale_channel,
  frozen_price_gtq, required_credits, fee_amount_gtq, status,
  claim_token_hash
) VALUES (
  'eeee9999-9999-4999-8999-999999999999'::uuid,
  'aaaa7777-7777-4777-8777-777777777777'::uuid,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222222'::uuid,
  'in_person',
  900.00, 9, 90.00, 'awaiting_buyer_claim',
  repeat('a', 64)
);

-- ============================================================================
-- G1a: anon SELECT activation_pin_hash (y batch_code) -> 42501
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;

  BEGIN
    EXECUTE 'SELECT activation_pin_hash FROM public.idar_codes LIMIT 1';
    RAISE EXCEPTION 'FAIL G1a (activation_pin_hash): anon pudo leer activation_pin_hash.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    EXECUTE 'SELECT batch_code FROM public.idar_codes LIMIT 1';
    RAISE EXCEPTION 'FAIL G1a (batch_code): anon pudo leer batch_code.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS G1a';
END $$;

-- ============================================================================
-- G1b: anon SELECT code, lifecycle_status sobre código active -> 1 fila
-- ============================================================================
DO $$
DECLARE
  v_count integer;
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;

  SELECT count(*) INTO v_count
  FROM (
    SELECT code, lifecycle_status
    FROM public.idar_codes
    WHERE code = 'AR-2026-G101'
  ) AS q;

  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL G1b: esperado 1 fila para AR-2026-G101, obtenido %.', v_count;
  END IF;

  RAISE NOTICE 'PASS G1b';
END $$;

-- ============================================================================
-- G1c: Artista (authenticated) con SELECT * sobre idar_codes -> 42501
-- ============================================================================
DO $$
DECLARE
  v_count integer;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    EXECUTE 'SELECT * FROM public.idar_codes WHERE code = ''AR-2026-G101''';
    RAISE EXCEPTION 'FAIL G1c: artista pudo ejecutar SELECT * en public.idar_codes.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  SELECT count(*) INTO v_count
  FROM (
    SELECT code, hardware_type, lifecycle_status, assigned_artist_id
    FROM public.idar_codes
    WHERE code = 'AR-2026-G101'
  ) AS q;

  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL G1c: artista no pudo leer columnas permitidas de su chip (obtenido %).', v_count;
  END IF;

  RAISE NOTICE 'PASS G1c';
END $$;

-- ============================================================================
-- G2a: Usuario inserta KYC con status='verified' (o campos de revisión) -> 42501
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    INSERT INTO public.kyc_verifications (user_id, legal_name, cui_number, status)
    VALUES ('11111111-1111-4111-8111-111111111111'::uuid, 'Artista Test A', '1234567890101', 'verified');
    RAISE EXCEPTION 'FAIL G2a (status=verified): usuario pudo insertar KYC verificado.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.kyc_verifications (user_id, legal_name, cui_number, status, reviewer_notes, contract_hash)
    VALUES ('11111111-1111-4111-8111-111111111111'::uuid, 'Artista Test A', '1234567890101', 'pending', 'auto', 'hash123');
    RAISE EXCEPTION 'FAIL G2a (reviewer_notes/contract_hash): usuario pudo insertar campos de revisión.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS G2a';
END $$;

-- ============================================================================
-- G2b: Usuario inserta pending (OK) y luego UPDATE status='verified' -> 42501
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  INSERT INTO public.kyc_verifications (user_id, legal_name, cui_number, status)
  VALUES ('11111111-1111-4111-8111-111111111111'::uuid, 'Artista Test A', '1234567890101', 'pending');

  BEGIN
    UPDATE public.kyc_verifications
    SET status = 'verified'
    WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;
    RAISE EXCEPTION 'FAIL G2b (status=verified): usuario pudo auto-verificar su KYC.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.kyc_verifications
    SET reviewer_notes = 'hack', contract_hash = 'abc'
    WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;
    RAISE EXCEPTION 'FAIL G2b (reviewer_notes/contract_hash): usuario pudo modificar campos inmutables.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- Probar reenvío válido rejected -> pending: admin rechaza, usuario reenvía
  RESET ROLE;
  UPDATE public.kyc_verifications
  SET status = 'rejected', reviewer_notes = 'Foto borrosa'
  WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  UPDATE public.kyc_verifications
  SET status = 'pending', dpi_front_url = 'https://r2.example/dpi-nuevo.webp'
  WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;

  RAISE NOTICE 'PASS G2b';
END $$;

-- ============================================================================
-- G2c: Admin cambia KYC a verified -> OK (y usuario ya no puede editar verified)
-- ============================================================================
DO $$
DECLARE
  v_status text;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '44444444-4444-4444-8444-444444444444', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  UPDATE public.kyc_verifications
  SET status = 'verified',
      reviewer_notes = 'DPI validado',
      ocr_confidence = 0.98,
      contract_hash = repeat('b', 64)
  WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;

  SELECT status INTO v_status
  FROM public.kyc_verifications
  WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;

  IF v_status <> 'verified' THEN
    RAISE EXCEPTION 'FAIL G2c: admin no pudo aprobar KYC (status=%).', v_status;
  END IF;

  -- Confirmar que el usuario no puede editar una fila ya verificada
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    UPDATE public.kyc_verifications
    SET legal_name = 'Cambio posterior'
    WHERE user_id = '11111111-1111-4111-8111-111111111111'::uuid;
    RAISE EXCEPTION 'FAIL G2c: usuario pudo modificar un KYC ya verificado.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS G2c';
END $$;

-- ============================================================================
-- G3a: Usuario inserta craft con published, is_featured, origin_level o idar_code -> 42501
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    INSERT INTO public.crafts (artisan_id, location_id, title, category, technique, materials, status)
    VALUES ('11111111-1111-4111-8111-111111111111'::uuid, '10ca1111-1111-4111-8111-111111111111'::uuid,
            'Craft Publicado', 'Textil', 'Telar', 'Algodón', 'published');
    RAISE EXCEPTION 'FAIL G3a (published): usuario pudo insertar craft published.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.crafts (artisan_id, location_id, title, category, technique, materials, is_featured)
    VALUES ('11111111-1111-4111-8111-111111111111'::uuid, '10ca1111-1111-4111-8111-111111111111'::uuid,
            'Craft Destacado', 'Textil', 'Telar', 'Algodón', true);
    RAISE EXCEPTION 'FAIL G3a (is_featured): usuario pudo insertar craft is_featured=true.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.crafts (artisan_id, location_id, title, category, technique, materials, origin_level)
    VALUES ('11111111-1111-4111-8111-111111111111'::uuid, '10ca1111-1111-4111-8111-111111111111'::uuid,
            'Craft Verificado', 'Textil', 'Telar', 'Algodón', 'verified_field');
    RAISE EXCEPTION 'FAIL G3a (origin_level): usuario pudo insertar origin_level=verified_field.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.crafts (artisan_id, location_id, title, category, technique, materials, idar_code)
    VALUES ('11111111-1111-4111-8111-111111111111'::uuid, '10ca1111-1111-4111-8111-111111111111'::uuid,
            'Craft IDAR', 'Textil', 'Telar', 'Algodón', 'AR-2026-FAKE');
    RAISE EXCEPTION 'FAIL G3a (idar_code): usuario pudo insertar craft con idar_code arbitrario.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS G3a';
END $$;

-- ============================================================================
-- G3b / G3c / G3d: draft OK -> pending_approval OK -> published rechazado
-- ============================================================================
DO $$
DECLARE
  v_craft_id uuid;
  v_status text;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  -- G3b: INSERT draft -> OK
  INSERT INTO public.crafts (artisan_id, location_id, title, category, technique, materials, status)
  VALUES (
    '11111111-1111-4111-8111-111111111111'::uuid,
    '10ca1111-1111-4111-8111-111111111111'::uuid,
    'Huipil Cobanero Test', 'Textil', 'Telar de cintura', 'Algodón natural', 'draft'
  )
  RETURNING id INTO v_craft_id;

  IF v_craft_id IS NULL THEN
    RAISE EXCEPTION 'FAIL G3b: no se pudo insertar craft en draft.';
  END IF;
  RAISE NOTICE 'PASS G3b';

  -- G3c: draft -> pending_approval -> OK
  UPDATE public.crafts
  SET status = 'pending_approval'
  WHERE id = v_craft_id;

  SELECT status INTO v_status FROM public.crafts WHERE id = v_craft_id;
  IF v_status <> 'pending_approval' THEN
    RAISE EXCEPTION 'FAIL G3c: draft -> pending_approval falló (status=%).', v_status;
  END IF;
  RAISE NOTICE 'PASS G3c';

  -- G3d: pending_approval -> published -> rechazado
  BEGIN
    UPDATE public.crafts
    SET status = 'published'
    WHERE id = v_craft_id;
    RAISE EXCEPTION 'FAIL G3d: pending_approval -> published debió ser rechazado.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- Campos inmutables en UPDATE -> rechazado
  BEGIN
    UPDATE public.crafts
    SET is_featured = true
    WHERE id = v_craft_id;
    RAISE EXCEPTION 'FAIL G3d (is_featured): usuario pudo mutar is_featured en UPDATE.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS G3d';
END $$;

-- ============================================================================
-- G4a: Usuario sin rol instructor inserta curso -> rechazado
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    INSERT INTO public.courses (instructor_id, title, price_gtq)
    VALUES ('33333333-3333-4333-8333-333333333333'::uuid, 'Curso No Autorizado', 150.00);
    RAISE EXCEPTION 'FAIL G4a: usuario sin rol instructor pudo crear un curso.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS G4a';
  END;
END $$;

-- ============================================================================
-- G4b: Admin asigna rol instructor -> usuario inserta curso -> OK
-- ============================================================================
DO $$
DECLARE
  v_course_id uuid;
BEGIN
  -- Admin asigna rol instructor a C
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '44444444-4444-4444-8444-444444444444', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  UPDATE public.profiles
  SET roles = ARRAY['buyer', 'instructor']::text[]
  WHERE id = '33333333-3333-4333-8333-333333333333'::uuid;

  -- Ahora C con rol instructor inserta curso
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  INSERT INTO public.courses (instructor_id, title, price_gtq)
  VALUES ('33333333-3333-4333-8333-333333333333'::uuid, 'Curso Autorizado G4b', 250.00)
  RETURNING id INTO v_course_id;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'FAIL G4b: instructor autorizado no pudo crear su curso.';
  END IF;

  RAISE NOTICE 'PASS G4b';
END $$;

-- ============================================================================
-- G5a: Dueño no artista cambia title (u otro campo descriptivo) -> rechazado
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    UPDATE public.artworks
    SET title = 'Título Alterado por Coleccionista'
    WHERE id = 'aaaa5555-5555-4555-8555-555555555555'::uuid;
    RAISE EXCEPTION 'FAIL G5a (title): dueño no artista pudo editar el título de la obra.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.artworks
    SET technique = 'Falsa Técnica', dim_height_cm = 999.00
    WHERE id = 'aaaa5555-5555-4555-8555-555555555555'::uuid;
    RAISE EXCEPTION 'FAIL G5a (technique/dim): dueño no artista pudo editar campos descriptivos.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS G5a';
END $$;

-- ============================================================================
-- G5b: Dueño no artista cambia owner_visibility y collection_type -> OK
-- ============================================================================
DO $$
DECLARE
  v_vis text;
  v_col text;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  UPDATE public.artworks
  SET owner_visibility = 'private_collection',
      collection_type = 'private_collection'
  WHERE id = 'aaaa5555-5555-4555-8555-555555555555'::uuid;

  SELECT owner_visibility, collection_type
  INTO v_vis, v_col
  FROM public.artworks
  WHERE id = 'aaaa5555-5555-4555-8555-555555555555'::uuid;

  IF v_vis <> 'private_collection' OR v_col <> 'private_collection' THEN
    RAISE EXCEPTION 'FAIL G5b: dueño no pudo actualizar owner_visibility/collection_type (%, %).', v_vis, v_col;
  END IF;

  RAISE NOTICE 'PASS G5b';
END $$;

-- ============================================================================
-- G6: WITH CHECK y límites en leads, pre_registrations, menu_telemetry y commissions
-- ============================================================================
DO $$
BEGIN
  -- 1. anon sobre leads, pre_registrations y menu_telemetry
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;

  -- leads con status='won' -> rechazado
  BEGIN
    INSERT INTO public.leads (full_name, whatsapp, status)
    VALUES ('Lead Malicioso', '+50255551111', 'won');
    RAISE EXCEPTION 'FAIL G6 (leads status=won): anon pudo insertar lead won.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- leads con estimated_value_gtq > 0 -> rechazado
  BEGIN
    INSERT INTO public.leads (full_name, whatsapp, status, estimated_value_gtq)
    VALUES ('Lead Valor Inflado', '+50255551111', 'new', 50000.00);
    RAISE EXCEPTION 'FAIL G6 (leads estimated_value_gtq): anon pudo inflar valor estimado.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- leads con full_name > 200 -> rechazado
  BEGIN
    INSERT INTO public.leads (full_name, whatsapp, status)
    VALUES (repeat('x', 201), '+50255551111', 'new');
    RAISE EXCEPTION 'FAIL G6 (leads full_name > 200): anon superó límite de longitud.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- leads con payload_summary >= 8192 bytes -> rechazado
  BEGIN
    INSERT INTO public.leads (full_name, whatsapp, status, payload_summary)
    VALUES ('Lead Grande', '+50255551111', 'new', jsonb_build_object('blob', repeat('z', 9000)));
    RAISE EXCEPTION 'FAIL G6 (leads payload_summary >= 8192): anon superó límite de jsonb.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- leads válido -> OK
  INSERT INTO public.leads (full_name, whatsapp, status, estimated_value_gtq)
  VALUES ('Lead Válido G6', '+50255551111', 'new', 0.00);

  -- pre_registrations con status='converted' -> rechazado
  BEGIN
    INSERT INTO public.pre_registrations (email, full_name, status)
    VALUES ('fake-g6@artiumlabs.test', 'Fake', 'converted');
    RAISE EXCEPTION 'FAIL G6 (prereg status=converted): anon pudo insertar pre_registration converted.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- pre_registrations con notes NOT NULL -> rechazado
  BEGIN
    INSERT INTO public.pre_registrations (email, full_name, status, notes)
    VALUES ('fake-notes-g6@artiumlabs.test', 'Fake', 'pending_review', 'nota interna');
    RAISE EXCEPTION 'FAIL G6 (prereg notes): anon pudo insertar notes en pre_registrations.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- pre_registrations válido -> OK
  INSERT INTO public.pre_registrations (email, full_name, status, notes)
  VALUES ('valido-g6@artiumlabs.test', 'Aspirante Válido', 'pending_review', NULL);

  -- menu_telemetry con click_count=9999 -> rechazado
  BEGIN
    INSERT INTO public.menu_telemetry (route_path, block_category, click_count)
    VALUES ('/arte', 'nav', 9999);
    RAISE EXCEPTION 'FAIL G6 (telemetry click_count=9999): anon pudo inflar click_count.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- menu_telemetry válido -> OK
  INSERT INTO public.menu_telemetry (route_path, block_category, click_count)
  VALUES ('/arte', 'nav', 1);

  -- 2. authenticated (B) sobre commissions
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  -- commissions con status='completed' -> rechazado
  BEGIN
    INSERT INTO public.commissions (buyer_id, description, status)
    VALUES ('22222222-2222-4222-8222-222222222222'::uuid, 'Encargo falso', 'completed');
    RAISE EXCEPTION 'FAIL G6 (commissions status=completed): cliente pudo insertar comisión completed.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- commissions con lead_id NOT NULL -> rechazado
  BEGIN
    INSERT INTO public.commissions (buyer_id, lead_id, description, status)
    VALUES (
      '22222222-2222-4222-8222-222222222222'::uuid,
      'f1ea0001-1111-4111-8111-111111111111'::uuid,
      'Encargo con lead',
      'pending'
    );
    RAISE EXCEPTION 'FAIL G6 (commissions lead_id): cliente pudo fijar lead_id.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- commissions válido -> OK
  INSERT INTO public.commissions (buyer_id, description, status, lead_id)
  VALUES ('22222222-2222-4222-8222-222222222222'::uuid, 'Mural para estudio', 'pending', NULL);

  RAISE NOTICE 'PASS G6';
END $$;

-- ============================================================================
-- G7: deal_messages: system_event rechazado, sala completed rechazada,
--     fel_invoice solo seller, body > 4000 rechazado
-- ============================================================================
DO $$
BEGIN
  -- Comprador B en sala abierta
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  -- system_event por cliente -> rechazado
  BEGIN
    INSERT INTO public.deal_messages (deal_room_id, sender_id, message_type, body)
    VALUES (
      'dddd7771-7777-4777-8777-777777777771'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      'system_event',
      'Pago aprobado falso'
    );
    RAISE EXCEPTION 'FAIL G7 (system_event): cliente pudo insertar system_event.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- fel_invoice por comprador -> rechazado
  BEGIN
    INSERT INTO public.deal_messages (deal_room_id, sender_id, message_type, body)
    VALUES (
      'dddd7771-7777-4777-8777-777777777771'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      'fel_invoice',
      'Factura falsa de comprador'
    );
    RAISE EXCEPTION 'FAIL G7 (fel_invoice buyer): comprador pudo insertar fel_invoice.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- Mensaje en sala completed -> rechazado
  BEGIN
    INSERT INTO public.deal_messages (deal_room_id, sender_id, message_type, body)
    VALUES (
      'dddd7772-7777-4777-8777-777777777772'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      'text',
      'Mensaje tardío en sala cerrada'
    );
    RAISE EXCEPTION 'FAIL G7 (completed room): cliente pudo escribir en sala completed.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  -- body > 4000 caracteres -> rechazado por CHECK
  BEGIN
    INSERT INTO public.deal_messages (deal_room_id, sender_id, message_type, body)
    VALUES (
      'dddd7771-7777-4777-8777-777777777771'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      'text',
      repeat('a', 4001)
    );
    RAISE EXCEPTION 'FAIL G7 (body > 4000): se permitió body mayor a 4000 caracteres.';
  EXCEPTION
    WHEN check_violation THEN NULL;
  END;

  -- Mensaje text válido de B en sala abierta -> OK
  INSERT INTO public.deal_messages (deal_room_id, sender_id, message_type, body)
  VALUES (
    'dddd7771-7777-4777-8777-777777777771'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'text',
    'Hola, confirmo interés en la obra.'
  );

  -- Vendedor A inserta fel_invoice en sala abierta -> OK
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  INSERT INTO public.deal_messages (deal_room_id, sender_id, message_type, body)
  VALUES (
    'dddd7771-7777-4777-8777-777777777771'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'fel_invoice',
    'https://fel.example/factura-123.pdf'
  );

  RAISE NOTICE 'PASS G7';
END $$;

-- ============================================================================
-- G8: anon lee monthly_fee_gtq -> 42501, y public_enterprise_tenants -> OK
-- ============================================================================
DO $$
DECLARE
  v_active_count integer;
  v_inactive_count integer;
  v_sensitive_cols integer;
  v_owner_count integer;
  v_non_owner_count integer;
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;

  BEGIN
    EXECUTE 'SELECT monthly_fee_gtq FROM public.enterprise_tenants LIMIT 1';
    RAISE EXCEPTION 'FAIL G8 (monthly_fee_gtq): anon pudo leer public.enterprise_tenants.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  SELECT count(*) INTO v_active_count
  FROM public.public_enterprise_tenants
  WHERE slug = 'tenant-activo-g8';

  SELECT count(*) INTO v_inactive_count
  FROM public.public_enterprise_tenants
  WHERE slug = 'tenant-inactivo-g8';

  IF v_active_count <> 1 OR v_inactive_count <> 0 THEN
    RAISE EXCEPTION 'FAIL G8 (view): esperado active=1, inactive=0; obtenido %, %.', v_active_count, v_inactive_count;
  END IF;

  -- Confirmar que la vista no expone columnas sensibles
  RESET ROLE;
  SELECT count(*) INTO v_sensitive_cols
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'public_enterprise_tenants'
    AND column_name = ANY (ARRAY['monthly_fee_gtq', 'owner_id', 'plan_tier', 'modules_enabled']);

  IF v_sensitive_cols <> 0 THEN
    RAISE EXCEPTION 'FAIL G8: public_enterprise_tenants expone % columnas sensibles.', v_sensitive_cols;
  END IF;

  -- Dueño A sí puede leer su tenant en la tabla base; tercero B ve 0 filas
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_owner_count
  FROM public.enterprise_tenants
  WHERE slug = 'tenant-activo-g8';

  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_non_owner_count
  FROM public.enterprise_tenants
  WHERE slug = 'tenant-activo-g8';

  IF v_owner_count <> 1 OR v_non_owner_count <> 0 THEN
    RAISE EXCEPTION 'FAIL G8 (RLS owner/non-owner): esperado owner=1, non_owner=0; obtenido %, %.', v_owner_count, v_non_owner_count;
  END IF;

  RAISE NOTICE 'PASS G8';
END $$;

-- ============================================================================
-- G9: Comprador SELECT claim_token_hash (y SELECT *) -> 42501; columnas explícitas -> OK
-- ============================================================================
DO $$
DECLARE
  v_count integer;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    EXECUTE 'SELECT claim_token_hash FROM public.ownership_transfers WHERE id = ''eeee9999-9999-4999-8999-999999999999''::uuid';
    RAISE EXCEPTION 'FAIL G9 (claim_token_hash): comprador pudo leer claim_token_hash.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    EXECUTE 'SELECT * FROM public.ownership_transfers WHERE id = ''eeee9999-9999-4999-8999-999999999999''::uuid';
    RAISE EXCEPTION 'FAIL G9 (SELECT *): comprador pudo ejecutar SELECT * en ownership_transfers.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  SELECT count(*) INTO v_count
  FROM (
    SELECT id, artwork_id, seller_id, buyer_id, frozen_price_gtq, status
    FROM public.ownership_transfers
    WHERE id = 'eeee9999-9999-4999-8999-999999999999'::uuid
  ) AS q;

  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL G9: comprador no pudo leer columnas permitidas de su transferencia (obtenido %).', v_count;
  END IF;

  RAISE NOTICE 'PASS G9';
END $$;

RESET ROLE;

ROLLBACK;

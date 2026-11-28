-- ============================================================================
-- ARTIUMLABS v3.1 — SCRIPT DE VERIFICACIÓN MANUAL: 0002_rls_hardening
-- Uso: Ejecutar completo en el SQL Editor de Supabase o mediante psql sobre
--      una BD con 0001 + 0002 aplicadas. Todo corre dentro de BEGIN ... ROLLBACK
--      sin dejar datos residuales.
--
-- Nota sobre T10 (bug D1):
--   - Antes de aplicar 0002: T10 falla con "El saldo de Créditos Artium solo
--     puede modificarse mediante transacciones autorizadas." porque
--     protect_profile_sensitive_fields() en 0001 verificaba current_setting('role')
--     en lugar de current_user.
--   - Después de aplicar 0002: T10 pasa y decrementa el saldo en 1.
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
    'test-artist-0002@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Artista Test A"}'::jsonb, now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222222'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-buyer-0002@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Comprador Test B"}'::jsonb, now(), now()
  ),
  (
    '33333333-3333-4333-8333-333333333333'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-third-0002@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Tercero Test C"}'::jsonb, now(), now()
  ),
  (
    '44444444-4444-4444-8444-444444444444'::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated', 'authenticated',
    'test-admin-0002@artiumlabs.test', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Admin Test"}'::jsonb, now(), now()
  );

-- Configurar roles, créditos y datos sensibles en profiles
UPDATE public.profiles
SET roles = ARRAY['buyer', 'artist']::text[],
    phone = '+50255550001',
    artium_credits = 5,
    is_active = true
WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    phone = '+50255550002',
    artium_credits = 10,
    is_active = true
WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer']::text[],
    artium_credits = 0,
    is_active = true
WHERE id = '33333333-3333-4333-8333-333333333333'::uuid;

UPDATE public.profiles
SET roles = ARRAY['buyer', 'admin']::text[],
    is_active = true
WHERE id = '44444444-4444-4444-8444-444444444444'::uuid;

-- Obras de prueba de A
INSERT INTO public.artworks (id, artist_id, current_owner_id, title, technique, price_gtq, status)
VALUES
  -- Obra con deal_room abierto (T4a)
  (
    'aaaa1111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Obra Negociación Abierta', 'Óleo sobre lienzo', 1500.00, 'published'
  ),
  -- Obra sin negociación (T4b, T5, T14)
  (
    'aaaa2222-2222-4222-8222-222222222222'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Obra Libre Publicada', 'Acrílico sobre lienzo', 500.00, 'published'
  ),
  -- Obra en borrador (T6)
  (
    'aaaa3333-3333-4333-8333-333333333333'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Obra Borrador', 'Acuarela sobre papel', 300.00, 'draft'
  ),
  -- Obra < Q200 exenta para pruebas de transferencia (T2, T12, T13)
  (
    'aaaa4444-4444-4444-8444-444444444444'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Obra Vitrina Exenta', 'Grabado', 150.00, 'published'
  );

-- Sala de negociación abierta para art_neg (T4a)
INSERT INTO public.deal_rooms (id, artwork_id, seller_id, buyer_id, frozen_price_gtq, status)
VALUES (
  'dddd1111-1111-4111-8111-111111111111'::uuid,
  'aaaa1111-1111-4111-8111-111111111111'::uuid,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222222'::uuid,
  1500.00,
  'open'
);

-- Transferencias de prueba (T2, T12, T13)
INSERT INTO public.ownership_transfers (
  id, artwork_id, seller_id, buyer_id, sale_channel,
  frozen_price_gtq, required_credits, fee_amount_gtq, status
) VALUES
  (
    'eeee1111-1111-4111-8111-111111111111'::uuid,
    'aaaa4444-4444-4444-8444-444444444444'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'online_deal', 150.00, 0, 0.00, 'awaiting_fee'
  ),
  (
    'eeee2222-2222-4222-8222-222222222222'::uuid,
    'aaaa4444-4444-4444-8444-444444444444'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'online_deal', 150.00, 0, 0.00, 'awaiting_seller_confirmation'
  );

-- Cursos y lecciones de pago para T9
INSERT INTO public.courses (id, instructor_id, title, price_gtq, is_published)
VALUES
  (
    'cccc1111-1111-4111-8111-111111111111'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Curso X (Matriculado)', 200.00, true
  ),
  (
    'cccc2222-2222-4222-8222-222222222222'::uuid,
    '11111111-1111-4111-8111-111111111111'::uuid,
    'Curso Y (No Matriculado)', 200.00, true
  );

INSERT INTO public.lessons (id, course_id, title, is_free_preview)
VALUES
  (
    '1111cccc-1111-4111-8111-111111111111'::uuid,
    'cccc1111-1111-4111-8111-111111111111'::uuid,
    'Lección de pago Curso X', false
  ),
  (
    '2222cccc-2222-4222-8222-222222222222'::uuid,
    'cccc2222-2222-4222-8222-222222222222'::uuid,
    'Lección de pago Curso Y', false
  );

INSERT INTO public.course_enrollments (user_id, course_id)
VALUES (
  '22222222-2222-4222-8222-222222222222'::uuid,
  'cccc1111-1111-4111-8111-111111111111'::uuid
);

-- ============================================================================
-- T1: B intenta INSERT INTO orders con status='paid' -> Rechazado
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
    INSERT INTO public.orders (user_id, subtotal_gtq, shipping_gtq, total_gtq, status)
    VALUES ('22222222-2222-4222-8222-222222222222'::uuid, 100.00, 0.00, 100.00, 'paid');
    RAISE EXCEPTION 'FAIL T1: B pudo insertar una orden directamente desde el cliente.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS T1';
  END;
END $$;

-- ============================================================================
-- T2: A intenta UPDATE ownership_transfers SET status='completed' -> Rechazado
-- ============================================================================
DO $$
DECLARE
  v_rows integer := 0;
  v_status text;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  BEGIN
    UPDATE public.ownership_transfers
    SET status = 'completed'
    WHERE id = 'eeee1111-1111-4111-8111-111111111111'::uuid;
    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows > 0 THEN
      RAISE EXCEPTION 'FAIL T2: A pudo actualizar ownership_transfers (% filas).', v_rows;
    END IF;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_rows := 0;
  END;

  RESET ROLE;
  SELECT status INTO v_status
  FROM public.ownership_transfers
  WHERE id = 'eeee1111-1111-4111-8111-111111111111'::uuid;

  IF v_status <> 'awaiting_fee' THEN
    RAISE EXCEPTION 'FAIL T2: status mutó inesperadamente a %.', v_status;
  END IF;

  RAISE NOTICE 'PASS T2';
END $$;

-- ============================================================================
-- T3: A intenta INSERT INTO ownership_transfers -> Rechazado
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
    INSERT INTO public.ownership_transfers (
      artwork_id, seller_id, buyer_id, sale_channel, frozen_price_gtq
    ) VALUES (
      'aaaa2222-2222-4222-8222-222222222222'::uuid,
      '11111111-1111-4111-8111-111111111111'::uuid,
      '22222222-2222-4222-8222-222222222222'::uuid,
      'online_deal', 10.00
    );
    RAISE EXCEPTION 'FAIL T3: A pudo insertar en ownership_transfers directamente.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS T3';
  END;
END $$;

-- ============================================================================
-- T4a: A intenta cambiar price_gtq con deal_room abierto -> Rechazado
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
    UPDATE public.artworks
    SET price_gtq = 100.00
    WHERE id = 'aaaa1111-1111-4111-8111-111111111111'::uuid;
    RAISE EXCEPTION 'FAIL T4a: A pudo cambiar price_gtq con un deal_room abierto.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS T4a';
  END;
END $$;

-- ============================================================================
-- T4b: A cambia price_gtq sin negociación abierta -> OK
-- ============================================================================
DO $$
DECLARE
  v_rows integer;
  v_price numeric(12,2);
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  UPDATE public.artworks
  SET price_gtq = 550.00
  WHERE id = 'aaaa2222-2222-4222-8222-222222222222'::uuid;
  GET DIAGNOSTICS v_rows = ROW_COUNT;

  SELECT price_gtq INTO v_price
  FROM public.artworks
  WHERE id = 'aaaa2222-2222-4222-8222-222222222222'::uuid;

  IF v_rows <> 1 OR v_price <> 550.00 THEN
    RAISE EXCEPTION 'FAIL T4b: esperado 1 fila con precio 550.00, obtenido % filas y precio %.', v_rows, v_price;
  END IF;

  RAISE NOTICE 'PASS T4b';
END $$;

-- ============================================================================
-- T5: A intenta status='sold', current_owner_id=B, idar_code='X' -> Las 3 rechazadas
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
    UPDATE public.artworks SET status = 'sold'
    WHERE id = 'aaaa2222-2222-4222-8222-222222222222'::uuid;
    RAISE EXCEPTION 'FAIL T5 (status=sold): permitido indebidamente.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.artworks SET current_owner_id = '22222222-2222-4222-8222-222222222222'::uuid
    WHERE id = 'aaaa2222-2222-4222-8222-222222222222'::uuid;
    RAISE EXCEPTION 'FAIL T5 (current_owner_id=B): permitido indebidamente.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.artworks SET idar_code = 'X'
    WHERE id = 'aaaa2222-2222-4222-8222-222222222222'::uuid;
    RAISE EXCEPTION 'FAIL T5 (idar_code=X): permitido indebidamente.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS T5';
END $$;

-- ============================================================================
-- T6: A en obra borrador: draft -> pending_approval OK; -> published rechazado
-- ============================================================================
DO $$
DECLARE
  v_rows integer;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  UPDATE public.artworks
  SET status = 'pending_approval'
  WHERE id = 'aaaa3333-3333-4333-8333-333333333333'::uuid;
  GET DIAGNOSTICS v_rows = ROW_COUNT;

  IF v_rows <> 1 THEN
    RAISE EXCEPTION 'FAIL T6: draft -> pending_approval debió afectar 1 fila (afectó %).', v_rows;
  END IF;

  BEGIN
    UPDATE public.artworks
    SET status = 'published'
    WHERE id = 'aaaa3333-3333-4333-8333-333333333333'::uuid;
    RAISE EXCEPTION 'FAIL T6: pending_approval -> published debió ser rechazado.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS T6';
  END;
END $$;

-- ============================================================================
-- T7a: B consulta SELECT email FROM profiles WHERE id = A -> 0 filas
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

  PERFORM email
  FROM public.profiles
  WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL T7a: B vio % filas del perfil de A en public.profiles.', v_count;
  END IF;

  RAISE NOTICE 'PASS T7a';
END $$;

-- ============================================================================
-- T7b: B consulta public_profiles WHERE id = A -> 1 fila, sin columnas sensibles
-- ============================================================================
DO $$
DECLARE
  v_count integer;
  v_sensitive_cols integer;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_count
  FROM public.public_profiles
  WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;

  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL T7b: esperado 1 fila para creador A en public_profiles, obtenido %.', v_count;
  END IF;

  RESET ROLE;
  SELECT count(*) INTO v_sensitive_cols
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'public_profiles'
    AND column_name = ANY (ARRAY[
      'email', 'phone', 'birth_date', 'artium_credits', 'kyc_status',
      'strikes_count', 'renas_expires_at', 'showcase_expires_at', 'menu_usage_stats'
    ]);

  IF v_sensitive_cols <> 0 THEN
    RAISE EXCEPTION 'FAIL T7b: public_profiles expone % columnas sensibles.', v_sensitive_cols;
  END IF;

  RAISE NOTICE 'PASS T7b';
END $$;

-- ============================================================================
-- T8: anon intenta UPDATE/INSERT sobre public_profiles -> permission denied
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;

  BEGIN
    UPDATE public.public_profiles
    SET bio = 'hack'
    WHERE id = '11111111-1111-4111-8111-111111111111'::uuid;
    RAISE EXCEPTION 'FAIL T8 (UPDATE): anon pudo actualizar public_profiles.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.public_profiles (id, full_name)
    VALUES (gen_random_uuid(), 'hack');
    RAISE EXCEPTION 'FAIL T8 (INSERT): anon pudo insertar en public_profiles.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS T8';
END $$;

-- ============================================================================
-- T9: B matriculado en Curso X -> 0 lecciones de pago de Y; 1 de X visible
-- ============================================================================
DO $$
DECLARE
  v_y_count integer;
  v_x_count integer;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_y_count
  FROM public.lessons
  WHERE course_id = 'cccc2222-2222-4222-8222-222222222222'::uuid
    AND is_free_preview = false;

  SELECT count(*) INTO v_x_count
  FROM public.lessons
  WHERE course_id = 'cccc1111-1111-4111-8111-111111111111'::uuid
    AND is_free_preview = false;

  IF v_y_count <> 0 THEN
    RAISE EXCEPTION 'FAIL T9: B vio % lecciones de pago del curso no matriculado Y.', v_y_count;
  END IF;

  IF v_x_count <> 1 THEN
    RAISE EXCEPTION 'FAIL T9: B debió ver 1 lección de pago del curso matriculado X, vio %.', v_x_count;
  END IF;

  RAISE NOTICE 'PASS T9';
END $$;

-- ============================================================================
-- T10: B (con 10 créditos sembrados) consume 1 crédito vía RPC -> OK y saldo 9
--      (Prueba de regresión del bug D1 en 0001)
-- ============================================================================
DO $$
DECLARE
  v_returned_balance integer;
  v_stored_balance integer;
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT public.consume_artium_credits(
    '22222222-2222-4222-8222-222222222222'::uuid,
    1,
    'academy_unlock'
  ) INTO v_returned_balance;

  SELECT artium_credits INTO v_stored_balance
  FROM public.profiles
  WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;

  IF v_returned_balance <> 9 OR v_stored_balance <> 9 THEN
    RAISE EXCEPTION 'FAIL T10: saldo esperado 9, retornado %, almacenado %.', v_returned_balance, v_stored_balance;
  END IF;

  RAISE NOTICE 'PASS T10';
END $$;

-- ============================================================================
-- T11: B intenta UPDATE profiles SET artium_credits=999 y roles=['buyer','admin']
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
    UPDATE public.profiles
    SET artium_credits = 999
    WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;
    RAISE EXCEPTION 'FAIL T11 (artium_credits): B pudo modificar su saldo directamente.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.profiles
    SET roles = ARRAY['buyer', 'admin']::text[]
    WHERE id = '22222222-2222-4222-8222-222222222222'::uuid;
    RAISE EXCEPTION 'FAIL T11 (roles=admin): B pudo auto-asignarse admin.';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  RAISE NOTICE 'PASS T11';
END $$;

-- ============================================================================
-- T12: C (tercero) llama complete_ownership_transfer(t,'exempt_showcase',NULL,C)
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
    PERFORM public.complete_ownership_transfer(
      'eeee1111-1111-4111-8111-111111111111'::uuid,
      'exempt_showcase',
      NULL,
      '33333333-3333-4333-8333-333333333333'::uuid
    );
    RAISE EXCEPTION 'FAIL T12: tercero C pudo completar una transferencia ajena.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS T12';
  END;
END $$;

-- ============================================================================
-- T13: B (parte) intenta completar en estado awaiting_seller_confirmation -> Rechazado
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
    PERFORM public.complete_ownership_transfer(
      'eeee2222-2222-4222-8222-222222222222'::uuid,
      'exempt_showcase',
      NULL,
      NULL
    );
    RAISE EXCEPTION 'FAIL T13: B pudo completar en estado awaiting_seller_confirmation.';
  EXCEPTION
    WHEN insufficient_privilege OR raise_exception THEN
      IF SQLERRM LIKE '%Estado de transferencia inválido%' THEN
        RAISE NOTICE 'PASS T13';
      ELSE
        RAISE EXCEPTION 'FAIL T13: error inesperado: %', SQLERRM;
      END IF;
  END;
END $$;

-- ============================================================================
-- T14: B inserta deal_room con frozen_price_gtq=1 -> Guardado = artworks.price_gtq
-- ============================================================================
DO $$
DECLARE
  v_expected_price numeric(12,2);
  v_saved_price numeric(12,2);
  v_saved_seller uuid;
  v_saved_status text;
BEGIN
  RESET ROLE;
  SELECT price_gtq INTO v_expected_price
  FROM public.artworks
  WHERE id = 'aaaa2222-2222-4222-8222-222222222222'::uuid;

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  INSERT INTO public.deal_rooms (artwork_id, seller_id, buyer_id, frozen_price_gtq)
  VALUES (
    'aaaa2222-2222-4222-8222-222222222222'::uuid,
    '33333333-3333-4333-8333-333333333333'::uuid, -- seller falso que el trigger debe sobreescribir
    '22222222-2222-4222-8222-222222222222'::uuid,
    1.00
  )
  RETURNING frozen_price_gtq, seller_id, status
  INTO v_saved_price, v_saved_seller, v_saved_status;

  IF v_saved_price <> v_expected_price
     OR v_saved_seller <> '11111111-1111-4111-8111-111111111111'::uuid
     OR v_saved_status <> 'open' THEN
    RAISE EXCEPTION 'FAIL T14: guardado price=% (esperado %), seller=%, status=%.',
      v_saved_price, v_expected_price, v_saved_seller, v_saved_status;
  END IF;

  RAISE NOTICE 'PASS T14';
END $$;

-- ============================================================================
-- T15: anon intenta EXECUTE grant_artium_credits(...) -> permission denied
-- ============================================================================
DO $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;

  BEGIN
    PERFORM public.grant_artium_credits(
      '22222222-2222-4222-8222-222222222222'::uuid,
      10,
      'promo_bonus'
    );
    RAISE EXCEPTION 'FAIL T15: anon pudo ejecutar grant_artium_credits.';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS T15';
  END;
END $$;

-- ============================================================================
-- T16: postgres verifica que claim_token no existe y que claim_token_hash
--      tiene su índice único y CHECK de formato
-- ============================================================================
DO $$
DECLARE
  v_has_plain boolean;
  v_has_hash boolean;
  v_has_index boolean;
  v_has_check boolean;
BEGIN
  RESET ROLE;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'ownership_transfers'
      AND column_name = 'claim_token'
  ) INTO v_has_plain;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'ownership_transfers'
      AND column_name = 'claim_token_hash'
  ) INTO v_has_hash;

  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'ownership_transfers'
      AND indexname = 'ux_transfers_claim_token_hash'
  ) INTO v_has_index;

  SELECT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_claim_token_hash_format'
      AND conrelid = 'public.ownership_transfers'::regclass
  ) INTO v_has_check;

  IF v_has_plain OR NOT v_has_hash OR NOT v_has_index OR NOT v_has_check THEN
    RAISE EXCEPTION 'FAIL T16: has_plain=%, has_hash=%, has_index=%, has_check=%.',
      v_has_plain, v_has_hash, v_has_index, v_has_check;
  END IF;

  RAISE NOTICE 'PASS T16';
END $$;

RESET ROLE;

ROLLBACK;

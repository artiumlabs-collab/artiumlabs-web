-- ============================================================================
-- ARTIUMLABS v3.1 — MIGRACIÓN 0002: ENDURECIMIENTO RLS, GUARDIAS Y RPCs
-- Fecha: 2026-11-28
-- Propósito:
--   - [A1] Bloquear escrituras directas de clientes en ownership_transfers (solo RPC/servidor)
--   - [A2] Bloquear inserción directa de clientes en orders (solo servidor con service_role)
--   - [A3] Corregir referencia no calificada en política SELECT de lessons
--   - [A4] Cerrar exposición de PII/campos sensibles en profiles y crear vista public_profiles
--   - [A5] Restringir artworks_owner_update a current_owner_id y blindar columnas de gobernanza
--   - [A6] Reemplazar token de reclamo en claro por claim_token_hash (SHA-256 hex)
--   - [B1] Blindar deal_rooms (frozen_price_gtq y seller_id fijados desde artworks en servidor)
--   - [B2] Endurecer complete_ownership_transfer y revocar EXECUTE de RPCs a PUBLIC/anon
--   - [D1] Corregir protect_profile_sensitive_fields usando current_user (sin SECURITY DEFINER)
--
-- ARCHIVO PROTEGIDO (AGENTS §6): REQUIERE REVISIÓN HUMANA EXPLÍCITA ANTES DE MERGEAR.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 2.0 HELPERS DE CONTEXTO DE EJECUCIÓN Y NEGOCIACIÓN ABIERTA
-- ============================================================================

-- Para triggers (NO SECURITY DEFINER): identifica una escritura directa desde
-- PostgREST/cliente. Dentro de una función SECURITY DEFINER, current_user pasa
-- al owner (postgres), por lo que retorna false y permite flujos autorizados.
CREATE OR REPLACE FUNCTION public.is_direct_client_write()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT current_user IN ('anon', 'authenticated');
$$;

-- Para autorización dentro de RPCs SECURITY DEFINER: refleja el rol del JWT/API.
CREATE OR REPLACE FUNCTION public.is_api_client()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(current_setting('role', true), '') IN ('anon', 'authenticated');
$$;

-- Indica si una obra tiene una sala de negociación o transferencia activa.
CREATE OR REPLACE FUNCTION public.artwork_has_open_negotiation(p_artwork_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.deal_rooms d
    WHERE d.artwork_id = p_artwork_id
      AND d.status IN ('open', 'payment_confirmed_by_seller')
  )
  OR EXISTS (
    SELECT 1 FROM public.ownership_transfers t
    WHERE t.artwork_id = p_artwork_id
      AND t.status NOT IN ('completed', 'cancelled')
  );
$$;

REVOKE ALL ON FUNCTION public.artwork_has_open_negotiation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.artwork_has_open_negotiation(uuid) TO authenticated, service_role;

-- ============================================================================
-- 2.1 [A4] PROFILES: CIERRE DE EXPOSICIÓN, GUARDIA D1 Y VISTA PÚBLICA
-- ============================================================================

-- Guardia de campos sensibles (reemplaza la de 0001; SIN SECURITY DEFINER, ver D1).
-- El trigger trg_protect_profile_sensitive_fields de 0001 ya apunta a esta función; no recrearlo.
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_direct_client_write() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'El identificador del perfil es inmutable.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.roles IS DISTINCT FROM OLD.roles AND EXISTS (
    SELECT 1 FROM unnest(NEW.roles) AS r(val)
    WHERE r.val IN ('admin', 'instructor') AND NOT (r.val = ANY (OLD.roles))
  ) THEN
    RAISE EXCEPTION 'No autorizado para asignar roles administrativos o docentes.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.artium_credits IS DISTINCT FROM OLD.artium_credits THEN
    RAISE EXCEPTION 'El saldo de Créditos Artium solo puede modificarse mediante transacciones autorizadas.'
      USING ERRCODE = '42501';
  END IF;

  IF ROW(NEW.email, NEW.is_verified_creator, NEW.is_platform_featured, NEW.kyc_status,
         NEW.special_badges, NEW.renas_verified, NEW.renas_expires_at, NEW.pedagogical_certified,
         NEW.strikes_count, NEW.showcase_tier, NEW.showcase_expires_at, NEW.is_active,
         NEW.artist_code, NEW.volunteer_events_completed, NEW.view_count, NEW.follower_count)
     IS DISTINCT FROM
     ROW(OLD.email, OLD.is_verified_creator, OLD.is_platform_featured, OLD.kyc_status,
         OLD.special_badges, OLD.renas_verified, OLD.renas_expires_at, OLD.pedagogical_certified,
         OLD.strikes_count, OLD.showcase_tier, OLD.showcase_expires_at, OLD.is_active,
         OLD.artist_code, OLD.volunteer_events_completed, OLD.view_count, OLD.follower_count)
  THEN
    RAISE EXCEPTION 'Campos de verificación, gobernanza y métricas reservados a administración.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "public_read_profiles" ON public.profiles;
DROP POLICY IF EXISTS "self_update_profiles" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_or_admin_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;

CREATE POLICY "profiles_self_or_admin_select" ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles WITH (security_barrier = true) AS
SELECT id, full_name, artist_alias, artist_code, primary_discipline, technique_label,
       artist_quote, bio, extended_bio, avatar_url, cover_url, cover_position_y,
       welcome_video_url, location_id, origin_place, residence_place, nationality,
       career_start_year, influences, education, events, upcoming_events, achievements,
       chronicles_url, social_links, special_badges, is_verified_creator,
       is_platform_featured, showcase_tier, external_payment_url, renas_verified,
       pedagogical_certified, view_count, follower_count,
       array_remove(roles, 'admin') AS roles,
       created_at
FROM public.profiles
WHERE is_active = true
  AND roles && ARRAY['artist', 'artisan', 'instructor']::text[];

REVOKE ALL ON public.public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_profiles TO anon, authenticated, service_role;

COMMENT ON VIEW public.public_profiles IS
  'Proyección pública de creadores. Intencionalmente definer: nunca incluir email, phone, birth_date, artium_credits, kyc_status, strikes_count, renas_expires_at, showcase_expires_at, menu_usage_stats.';

-- ============================================================================
-- 2.2 [A1] OWNERSHIP_TRANSFERS: ESCRITURA SOLO POR RPC / SERVIDOR
-- ============================================================================

DROP POLICY IF EXISTS "transfers_seller_insert" ON public.ownership_transfers;
DROP POLICY IF EXISTS "transfers_parties_update" ON public.ownership_transfers;
-- Sin reemplazo: no hay política de INSERT/UPDATE para clientes. SELECT de partes se mantiene.

CREATE OR REPLACE FUNCTION public.guard_ownership_transfers_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.is_direct_client_write() THEN
    RAISE EXCEPTION 'ownership_transfers solo puede modificarse mediante RPC autorizadas o el servidor.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transfers_guard_client_writes ON public.ownership_transfers;
CREATE TRIGGER trg_transfers_guard_client_writes
  BEFORE INSERT OR UPDATE ON public.ownership_transfers
  FOR EACH ROW EXECUTE FUNCTION public.guard_ownership_transfers_client_writes();

-- ============================================================================
-- 2.3 [A6] TOKEN DE RECLAMO -> claim_token_hash (SHA-256 HEX)
-- ============================================================================

ALTER TABLE public.ownership_transfers ADD COLUMN IF NOT EXISTS claim_token_hash text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'ownership_transfers'
      AND column_name = 'claim_token'
  ) THEN
    UPDATE public.ownership_transfers
       SET claim_token_hash = encode(sha256(convert_to(claim_token, 'UTF8')), 'hex')
     WHERE claim_token IS NOT NULL AND claim_token_hash IS NULL;
    ALTER TABLE public.ownership_transfers DROP COLUMN claim_token; -- elimina su UNIQUE
  END IF;
END $$;

ALTER TABLE public.ownership_transfers DROP CONSTRAINT IF EXISTS chk_claim_token_hash_format;
ALTER TABLE public.ownership_transfers ADD CONSTRAINT chk_claim_token_hash_format
  CHECK (claim_token_hash IS NULL OR claim_token_hash ~ '^[0-9a-f]{64}$');

CREATE UNIQUE INDEX IF NOT EXISTS ux_transfers_claim_token_hash
  ON public.ownership_transfers(claim_token_hash)
  WHERE claim_token_hash IS NOT NULL;

-- Contrato para el código futuro (Modo Feria):
--   - El servidor genera 32 bytes aleatorios (crypto.randomBytes) y guarda sha256 hex en claim_token_hash.
--   - El token en claro viaja solo en la URL /reclamar/[token].
--   - El lookup hashea el token recibido y se ejecuta con service_role.
--   - Nunca incluir claim_token_hash en select de respuestas públicas.

-- ============================================================================
-- 2.4 [A2] ORDERS: INSERCIÓN SOLO SERVIDOR
-- ============================================================================

DROP POLICY IF EXISTS "orders_owner_insert" ON public.orders;
-- Sin reemplazo. orders/order_items se crean únicamente desde Route Handlers/Server Actions
-- con service_role, calculando totales desde public.products/courses (nunca desde el cliente).

-- ============================================================================
-- 2.5 [A3] LESSONS: CORREGIR REFERENCIA NO CALIFICADA EN SUBCONSULTA
-- ============================================================================

DROP POLICY IF EXISTS "lessons_enrolled_or_preview" ON public.lessons;
CREATE POLICY "lessons_enrolled_or_preview" ON public.lessons FOR SELECT
  USING (
    is_free_preview = true
    OR EXISTS (
      SELECT 1 FROM public.course_enrollments e
      WHERE e.course_id = lessons.course_id AND e.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = lessons.course_id AND c.instructor_id = auth.uid()
    )
    OR public.is_admin()
  );

-- ============================================================================
-- 2.5-bis [A5] ARTWORKS: POLÍTICA DE DUEÑO ACTUAL Y GUARDIA DE ESCRITURA
-- ============================================================================

DROP POLICY IF EXISTS "artworks_owner_update" ON public.artworks;
CREATE POLICY "artworks_owner_update" ON public.artworks FOR UPDATE
  USING (current_owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (current_owner_id = auth.uid() OR public.is_admin());

CREATE OR REPLACE FUNCTION public.guard_artworks_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_direct_client_write() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('draft', 'pending_approval')
       OR NEW.idar_code IS NOT NULL
       OR NEW.origin_level <> 'declared'
       OR NEW.is_featured
       OR NEW.market_frozen
       OR NEW.is_resale
       OR COALESCE(NEW.current_valuation_gtq, 0) <> 0
       OR NEW.views_count <> 0
       OR NEW.likes_count <> 0 THEN
      RAISE EXCEPTION 'Una obra nueva solo puede crearse como borrador o pendiente, sin código IDAR ni campos de gobernanza.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: campos inmutables para el cliente
  IF ROW(NEW.artist_id, NEW.current_owner_id, NEW.idar_code, NEW.origin_level, NEW.is_featured,
         NEW.market_frozen, NEW.current_valuation_gtq, NEW.last_valuation_update,
         NEW.views_count, NEW.likes_count)
     IS DISTINCT FROM
     ROW(OLD.artist_id, OLD.current_owner_id, OLD.idar_code, OLD.origin_level, OLD.is_featured,
         OLD.market_frozen, OLD.current_valuation_gtq, OLD.last_valuation_update,
         OLD.views_count, OLD.likes_count) THEN
    RAISE EXCEPTION 'Propiedad, código IDAR, valuación y campos de gobernanza solo cambian por flujo autorizado.'
      USING ERRCODE = '42501';
  END IF;

  -- status: solo transiciones permitidas al creador/dueño
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
       (OLD.status = 'draft'            AND NEW.status = 'pending_approval')
    OR (OLD.status = 'pending_approval' AND NEW.status = 'draft')
    OR (OLD.status = 'published'        AND NEW.status = 'archived')
    OR (OLD.status = 'archived'         AND NEW.status = 'draft')
  ) THEN
    RAISE EXCEPTION 'Transición de estado no permitida (% → %).', OLD.status, NEW.status
      USING ERRCODE = '42501';
  END IF;

  -- price_gtq: solo sin negociación abierta, sin congelamiento y fuera de reserved/sold
  IF NEW.price_gtq IS DISTINCT FROM OLD.price_gtq AND (
       OLD.status NOT IN ('draft', 'pending_approval', 'published')
    OR OLD.market_frozen
    OR public.artwork_has_open_negotiation(OLD.id)
  ) THEN
    RAISE EXCEPTION 'El precio no puede modificarse con la obra reservada, vendida, congelada o en negociación.'
      USING ERRCODE = '42501';
  END IF;

  -- soft-delete: no sobre obras vendidas/reservadas o en negociación
  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at AND (
       OLD.status IN ('reserved', 'sold')
    OR public.artwork_has_open_negotiation(OLD.id)
  ) THEN
    RAISE EXCEPTION 'No se puede eliminar una obra vendida, reservada o en negociación.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_artworks_guard_client_writes ON public.artworks;
CREATE TRIGGER trg_artworks_guard_client_writes
  BEFORE INSERT OR UPDATE ON public.artworks
  FOR EACH ROW EXECUTE FUNCTION public.guard_artworks_client_writes();

-- ============================================================================
-- 2.6 [B1] DEAL_ROOMS: PRECIO CONGELADO Y VENDEDOR FIJADOS DESDE EL SERVIDOR
-- ============================================================================

CREATE OR REPLACE FUNCTION public.guard_deal_rooms_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_art public.artworks%ROWTYPE;
BEGIN
  IF NOT public.is_direct_client_write() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT * INTO v_art
    FROM public.artworks
    WHERE id = NEW.artwork_id
      AND status = 'published'
      AND deleted_at IS NULL
      AND market_frozen = false;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'La obra no está disponible para negociar.'
        USING ERRCODE = '42501';
    END IF;

    NEW.seller_id := v_art.current_owner_id;
    NEW.frozen_price_gtq := v_art.price_gtq;
    NEW.status := 'open';
    RETURN NEW;
  END IF;

  IF ROW(NEW.artwork_id, NEW.seller_id, NEW.buyer_id, NEW.frozen_price_gtq)
     IS DISTINCT FROM
     ROW(OLD.artwork_id, OLD.seller_id, OLD.buyer_id, OLD.frozen_price_gtq) THEN
    RAISE EXCEPTION 'Partes, obra y precio congelado son inmutables.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
       (NEW.status <> 'completed' AND public.is_admin())
    OR (OLD.status = 'open' AND NEW.status = 'payment_confirmed_by_seller' AND auth.uid() = OLD.seller_id)
    OR (OLD.status = 'open' AND NEW.status = 'cancelled')
  ) THEN
    RAISE EXCEPTION 'Transición de sala no permitida (% → %).', OLD.status, NEW.status
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_deal_rooms_guard_client_writes ON public.deal_rooms;
CREATE TRIGGER trg_deal_rooms_guard_client_writes
  BEFORE INSERT OR UPDATE ON public.deal_rooms
  FOR EACH ROW EXECUTE FUNCTION public.guard_deal_rooms_client_writes();

-- ============================================================================
-- 2.7 [B2] COMPLETE_OWNERSHIP_TRANSFER Y PERMISOS DE FUNCIONES RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.complete_ownership_transfer(
  p_transfer_id uuid,
  p_payment_method text,
  p_external_event_id text DEFAULT NULL,
  p_buyer_override_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tr public.ownership_transfers%ROWTYPE;
  v_is_trusted boolean;
  v_buyer_id uuid;
  v_payer_id uuid;
  v_service_tier text;
  v_transfer_type text;
  v_idar text;
BEGIN
  SELECT * INTO v_tr
  FROM public.ownership_transfers
  WHERE id = p_transfer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transferencia no encontrada.';
  END IF;

  v_is_trusted := (NOT public.is_api_client()) OR public.is_admin();
  IF NOT v_is_trusted THEN
    IF auth.uid() IS NULL
       OR auth.uid() NOT IN (v_tr.seller_id, COALESCE(v_tr.buyer_id, v_tr.seller_id)) THEN
      RAISE EXCEPTION 'No autorizado para completar esta transferencia.'
        USING ERRCODE = '42501';
    END IF;
    IF p_buyer_override_id IS NOT NULL THEN
      RAISE EXCEPTION 'Solo el servidor o administración pueden asignar comprador.'
        USING ERRCODE = '42501';
    END IF;
    IF p_payment_method NOT IN ('artium_credits', 'exempt_showcase') THEN
      RAISE EXCEPTION 'Método de pago no permitido para este usuario.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF v_tr.status = 'completed' THEN
    RETURN v_tr.id; -- Idempotente
  END IF;

  IF v_tr.status NOT IN ('awaiting_fee', 'awaiting_admin_bank_review', 'awaiting_buyer_claim') THEN
    RAISE EXCEPTION 'Estado de transferencia inválido para completar (%).', v_tr.status
      USING ERRCODE = '42501';
  END IF;

  v_buyer_id := COALESCE(p_buyer_override_id, v_tr.buyer_id);
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Se requiere un comprador registrado para completar la transferencia.';
  END IF;

  -- Validar autorización según método
  IF p_payment_method = 'artium_credits' THEN
    v_payer_id := CASE WHEN v_tr.fee_payer = 'seller' THEN v_tr.seller_id ELSE v_buyer_id END;
    IF v_tr.required_credits > 0 THEN
      PERFORM public.consume_artium_credits(
        v_payer_id,
        v_tr.required_credits,
        'ownership_transfer',
        v_tr.id::text,
        jsonb_build_object('artwork_id', v_tr.artwork_id, 'frozen_price_gtq', v_tr.frozen_price_gtq)
      );
    END IF;
  ELSIF p_payment_method IN ('recurrente_webhook', 'bank_transfer') THEN
    IF NOT v_is_trusted THEN
      RAISE EXCEPTION 'Solo el servidor o administración pueden confirmar pagos externos.'
        USING ERRCODE = '42501';
    END IF;
  ELSIF p_payment_method = 'exempt_showcase' THEN
    IF v_tr.required_credits > 0 THEN
      RAISE EXCEPTION 'Esta obra requiere % créditos y no es elegible para exención.', v_tr.required_credits;
    END IF;
  ELSE
    RAISE EXCEPTION 'Método de pago no válido.';
  END IF;

  -- Determinar nivel de entregable según precio congelado
  v_service_tier := CASE
    WHEN v_tr.frozen_price_gtq < 200 THEN 'showcase'
    WHEN v_tr.frozen_price_gtq < 800 THEN 'idar_qr'
    WHEN v_tr.frozen_price_gtq < 2000 THEN 'idar_nfc'
    WHEN v_tr.frozen_price_gtq < 4000 THEN 'collection'
    ELSE 'major_work'
  END;

  v_transfer_type := CASE
    WHEN v_tr.sale_channel = 'resale_deal' THEN 'resale'
    WHEN v_tr.sale_channel IN ('in_person', 'exhibition_consignment') THEN 'in_person_fair'
    ELSE 'primary_sale'
  END;

  -- 1. Actualizar obra y dueño actual (verificando titularidad vigente del vendedor)
  UPDATE public.artworks
  SET current_owner_id = v_buyer_id,
      status = 'sold',
      is_resale = false,
      current_valuation_gtq = v_tr.frozen_price_gtq,
      last_valuation_update = now(),
      owner_visibility = v_tr.owner_visibility,
      updated_at = now()
  WHERE id = v_tr.artwork_id
    AND current_owner_id = v_tr.seller_id
  RETURNING idar_code INTO v_idar;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La obra ya no pertenece al vendedor de esta transferencia.';
  END IF;

  -- 2. Activar chip/código IDAR si existe vinculado
  IF v_idar IS NOT NULL THEN
    UPDATE public.idar_codes
    SET lifecycle_status = 'active',
        activated_at = COALESCE(activated_at, now())
    WHERE code = v_idar;
  END IF;

  -- 3. Emitir o actualizar certificado vigente (COA)
  INSERT INTO public.certifications (artwork_id, owner_id, idar_code, reference_value_gtq, service_tier)
  VALUES (v_tr.artwork_id, v_buyer_id, v_idar, v_tr.frozen_price_gtq, v_service_tier)
  ON CONFLICT (artwork_id) DO UPDATE
  SET owner_id = EXCLUDED.owner_id,
      idar_code = COALESCE(EXCLUDED.idar_code, public.certifications.idar_code),
      reference_value_gtq = EXCLUDED.reference_value_gtq,
      service_tier = EXCLUDED.service_tier,
      updated_at = now();

  -- 4. Registrar eslabón inmutable en cadena de custodia
  INSERT INTO public.custody_chain (artwork_id, from_owner_id, to_owner_id, transfer_type, reference_value_gtq, owner_visibility, transfer_id)
  VALUES (v_tr.artwork_id, v_tr.seller_id, v_buyer_id, v_transfer_type, v_tr.frozen_price_gtq, v_tr.owner_visibility, v_tr.id);

  -- 5. Cerrar transferencia y sala de trato
  UPDATE public.ownership_transfers
  SET buyer_id = v_buyer_id,
      fee_payment_method = p_payment_method,
      status = 'completed',
      completed_at = now(),
      updated_at = now()
  WHERE id = v_tr.id;

  IF v_tr.deal_room_id IS NOT NULL THEN
    UPDATE public.deal_rooms
    SET status = 'completed',
        updated_at = now()
    WHERE id = v_tr.deal_room_id;
  END IF;

  RETURN v_tr.id;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_ownership_transfer(uuid, text, text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consume_artium_credits(uuid, integer, text, text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.grant_artium_credits(uuid, integer, text, text, text, jsonb) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.complete_ownership_transfer(uuid, text, text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consume_artium_credits(uuid, integer, text, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.grant_artium_credits(uuid, integer, text, text, text, jsonb) TO authenticated, service_role;

COMMIT;

-- ============================================================================
-- ARTIUMLABS v3.1 — MIGRACIÓN 0003: CIERRE DE BRECHAS RLS Y PRIVILEGIOS (G1–G9)
-- Fecha: 2026-11-28
-- Propósito:
--   - [G1] Restringir SELECT por columnas en idar_codes (ocultar activation_pin_hash y batch_code)
--   - [G2] Blindar escrituras directas en kyc_verifications mediante trigger guard_kyc_client_writes
--   - [G3] Blindar escrituras directas en crafts mediante guard_crafts_client_writes y WITH CHECK
--   - [G4] Exigir rol 'instructor' o 'admin' en courses_admin_manage
--   - [G5] Impedir que dueños no artistas editen campos descriptivos de artworks
--   - [G6] Endurecer WITH CHECK y límites en leads, pre_registrations, menu_telemetry y commissions
--   - [G7] Restringir message_type, estado de sala y longitud de body en deal_messages
--   - [G8] Retirar tenants_public_active y exponer vista public_enterprise_tenants
--   - [G9] Restringir SELECT por columnas en ownership_transfers (ocultar claim_token_hash)
--
-- ARCHIVO PROTEGIDO: REQUIERE REVISIÓN HUMANA EXPLÍCITA ANTES DE MERGEAR (AGENTS §6).
-- ============================================================================

BEGIN;

-- ============================================================================
-- 3.1 [G1] IDAR_CODES: SELECT POR COLUMNAS SIN activation_pin_hash NI batch_code
-- ============================================================================

-- ADVERTENCIA DE MANTENIMIENTO (G1):
-- Tras revocar SELECT a nivel de tabla en public.idar_codes, cualquier columna
-- nueva añadida en migraciones futuras necesitará su GRANT SELECT explícito si
-- debe ser legible por anon/authenticated. Asimismo, el cliente NUNCA debe usar
-- .select('*') sobre public.idar_codes; debe listar explícitamente las columnas
-- permitidas. La validación de activation_pin_hash ocurre solo en servidor con
-- service_role.

REVOKE SELECT ON public.idar_codes FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  code,
  hardware_type,
  lifecycle_status,
  assigned_artist_id,
  artwork_id,
  craft_id,
  activated_at,
  created_at
) ON public.idar_codes TO anon, authenticated;

-- ============================================================================
-- 3.2 [G2] KYC_VERIFICATIONS: GUARDIA CONTRA AUTO-VERIFICACIÓN DEL USUARIO
-- ============================================================================

-- SIN SECURITY DEFINER: is_direct_client_write() depende de current_user.
CREATE OR REPLACE FUNCTION public.guard_kyc_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_direct_client_write() AND NOT public.is_admin()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending'
       OR NEW.reviewer_notes IS NOT NULL
       OR NEW.ocr_confidence IS NOT NULL
       OR NEW.contract_hash IS NOT NULL THEN
      RAISE EXCEPTION 'Una solicitud KYC nueva debe iniciar en estado pending sin campos de revisión ni hash de contrato.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: solo permitido mientras la solicitud está pendiente o rechazada
  IF OLD.status NOT IN ('pending', 'rejected') THEN
    RAISE EXCEPTION 'Una verificación KYC aprobada no puede ser modificada por el usuario.'
      USING ERRCODE = '42501';
  END IF;

  -- Campos inmutables para el usuario
  IF ROW(NEW.user_id, NEW.reviewer_notes, NEW.ocr_confidence, NEW.contract_hash)
     IS DISTINCT FROM
     ROW(OLD.user_id, OLD.reviewer_notes, OLD.ocr_confidence, OLD.contract_hash) THEN
    RAISE EXCEPTION 'Identidad de cuenta, notas de revisión, confianza OCR y hash de contrato solo cambian por administración o servidor.'
      USING ERRCODE = '42501';
  END IF;

  -- status inmutable salvo reenvío rejected -> pending
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT (OLD.status = 'rejected' AND NEW.status = 'pending') THEN
    RAISE EXCEPTION 'Transición de estado KYC no permitida (% → %).', OLD.status, NEW.status
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_kyc_guard_client_writes ON public.kyc_verifications;
CREATE TRIGGER trg_kyc_guard_client_writes
  BEFORE INSERT OR UPDATE ON public.kyc_verifications
  FOR EACH ROW EXECUTE FUNCTION public.guard_kyc_client_writes();

-- ============================================================================
-- 3.3 [G3] CRAFTS: GUARDIA DE ESCRITURA Y WITH CHECK EN crafts_owner_manage
-- ============================================================================

DROP POLICY IF EXISTS "crafts_owner_manage" ON public.crafts;
CREATE POLICY "crafts_owner_manage" ON public.crafts FOR ALL
  USING (artisan_id = auth.uid() OR public.is_admin())
  WITH CHECK (artisan_id = auth.uid() OR public.is_admin());

-- SIN SECURITY DEFINER: is_direct_client_write() depende de current_user.
CREATE OR REPLACE FUNCTION public.guard_crafts_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_direct_client_write() AND NOT public.is_admin()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('draft', 'pending_approval')
       OR NEW.idar_code IS NOT NULL
       OR NEW.origin_level <> 'declared'
       OR NEW.is_featured
       OR NEW.views_count <> 0 THEN
      RAISE EXCEPTION 'Una artesanía nueva solo puede crearse como borrador o pendiente, sin código IDAR ni campos de gobernanza.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: campos inmutables para el cliente
  IF ROW(NEW.artisan_id, NEW.idar_code, NEW.origin_level, NEW.is_featured, NEW.views_count)
     IS DISTINCT FROM
     ROW(OLD.artisan_id, OLD.idar_code, OLD.origin_level, OLD.is_featured, OLD.views_count) THEN
    RAISE EXCEPTION 'Autoría, código IDAR, nivel de origen y campos de gobernanza solo cambian por flujo autorizado.'
      USING ERRCODE = '42501';
  END IF;

  -- status: mismas transiciones permitidas al creador que en artworks
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
       (OLD.status = 'draft'            AND NEW.status = 'pending_approval')
    OR (OLD.status = 'pending_approval' AND NEW.status = 'draft')
    OR (OLD.status = 'published'        AND NEW.status = 'archived')
    OR (OLD.status = 'archived'         AND NEW.status = 'draft')
  ) THEN
    RAISE EXCEPTION 'Transición de estado no permitida (% → %).', OLD.status, NEW.status
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_crafts_guard_client_writes ON public.crafts;
CREATE TRIGGER trg_crafts_guard_client_writes
  BEFORE INSERT OR UPDATE ON public.crafts
  FOR EACH ROW EXECUTE FUNCTION public.guard_crafts_client_writes();

-- ============================================================================
-- 3.4 [G4] COURSES: EXIGIR ROL instructor O admin EN courses_admin_manage
-- ============================================================================

DROP POLICY IF EXISTS "courses_admin_manage" ON public.courses;
CREATE POLICY "courses_admin_manage" ON public.courses FOR ALL
  USING ((instructor_id = auth.uid() AND public.has_role('instructor')) OR public.is_admin())
  WITH CHECK ((instructor_id = auth.uid() AND public.has_role('instructor')) OR public.is_admin());

-- ============================================================================
-- 3.5 [G5] ARTWORKS: PROTEGER CAMPOS DESCRIPTIVOS FRENTE A DUEÑOS NO ARTISTAS
-- ============================================================================

-- Reemplaza la función de 0002 (el trigger trg_artworks_guard_client_writes ya
-- apunta a ella). SIN SECURITY DEFINER: is_direct_client_write() usa current_user.
CREATE OR REPLACE FUNCTION public.guard_artworks_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_direct_client_write() AND NOT public.is_admin()) THEN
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

  -- [G5] Un dueño coleccionista (no artista original) no puede alterar campos
  -- descriptivos de la obra; conserva únicamente owner_visibility y collection_type.
  IF auth.uid() IS DISTINCT FROM OLD.artist_id AND
     ROW(
       NEW.title, NEW.slug, NEW.technique, NEW.technique_code, NEW.description,
       NEW.materials, NEW.year_created, NEW.media_urls, NEW.process_media_urls,
       NEW.audio_statement_url, NEW.process_video_url, NEW.dim_height_cm,
       NEW.dim_width_cm, NEW.dim_depth_cm, NEW.weight_kg, NEW.is_series,
       NEW.series_name, NEW.edition_type, NEW.edition_number, NEW.edition_total,
       NEW.location_id, NEW.physical_location
     )
     IS DISTINCT FROM
     ROW(
       OLD.title, OLD.slug, OLD.technique, OLD.technique_code, OLD.description,
       OLD.materials, OLD.year_created, OLD.media_urls, OLD.process_media_urls,
       OLD.audio_statement_url, OLD.process_video_url, OLD.dim_height_cm,
       OLD.dim_width_cm, OLD.dim_depth_cm, OLD.weight_kg, OLD.is_series,
       OLD.series_name, OLD.edition_type, OLD.edition_number, OLD.edition_total,
       OLD.location_id, OLD.physical_location
     ) THEN
    RAISE EXCEPTION 'Solo el artista creador o administración pueden editar los campos descriptivos de la obra.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3.6 [G6] LEADS, PRE_REGISTRATIONS, MENU_TELEMETRY Y COMMISSIONS: WITH CHECK
-- ============================================================================
-- Nota: estas políticas restringen valores y tamaños de payload en inserciones
-- directas. El control de volumen (rate-limit y captcha) corresponde a las
-- rutas de servidor de Oleada 1.

DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
CREATE POLICY "leads_public_insert" ON public.leads FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      status = 'new'
      AND (estimated_value_gtq IS NULL OR estimated_value_gtq = 0)
      AND char_length(full_name) <= 200
      AND char_length(whatsapp) <= 30
      AND pg_column_size(payload_summary) < 8192
    )
  );

DROP POLICY IF EXISTS "prereg_public_insert" ON public.pre_registrations;
CREATE POLICY "prereg_public_insert" ON public.pre_registrations FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      status = 'pending_review'
      AND notes IS NULL
      AND (full_name IS NULL OR char_length(full_name) <= 200)
      AND (phone IS NULL OR char_length(phone) <= 30)
      AND pg_column_size(documents) < 8192
    )
  );

DROP POLICY IF EXISTS "menu_telemetry_insert_any" ON public.menu_telemetry;
CREATE POLICY "menu_telemetry_insert_any" ON public.menu_telemetry FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR click_count = 1
  );

DROP POLICY IF EXISTS "commissions_auth_insert" ON public.commissions;
CREATE POLICY "commissions_auth_insert" ON public.commissions FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      buyer_id = auth.uid()
      AND status = 'pending'
      AND lead_id IS NULL
    )
  );

-- ============================================================================
-- 3.7 [G7] DEAL_MESSAGES: TIPO DE MENSAJE, ESTADO DE SALA Y LÍMITE DE BODY
-- ============================================================================

ALTER TABLE public.deal_messages DROP CONSTRAINT IF EXISTS chk_deal_messages_body_length;
ALTER TABLE public.deal_messages ADD CONSTRAINT chk_deal_messages_body_length
  CHECK (body IS NULL OR char_length(body) <= 4000);

DROP POLICY IF EXISTS "deal_messages_parties_insert" ON public.deal_messages;
CREATE POLICY "deal_messages_parties_insert" ON public.deal_messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.deal_rooms r
      WHERE r.id = deal_messages.deal_room_id
        AND r.status IN ('open', 'payment_confirmed_by_seller')
        AND (r.seller_id = auth.uid() OR r.buyer_id = auth.uid())
        AND (
          deal_messages.message_type IN ('text', 'payment_link', 'payment_proof')
          OR (deal_messages.message_type = 'fel_invoice' AND r.seller_id = auth.uid())
        )
    )
  );

-- ============================================================================
-- 3.8 [G8] ENTERPRISE_TENANTS: CIERRE DE LECTURA ANÓNIMA Y VISTA PÚBLICA
-- ============================================================================

DROP POLICY IF EXISTS "tenants_public_active" ON public.enterprise_tenants;
DROP POLICY IF EXISTS "tenants_owner_or_admin_select" ON public.enterprise_tenants;

CREATE POLICY "tenants_owner_or_admin_select" ON public.enterprise_tenants FOR SELECT
  USING (owner_id = auth.uid() OR public.is_admin());

-- Bloquear cualquier acceso directo de anon a la tabla base (monthly_fee_gtq,
-- owner_id, plan_tier, modules_enabled); el acceso público curado usa la vista.
REVOKE ALL ON public.enterprise_tenants FROM PUBLIC, anon;

DROP VIEW IF EXISTS public.public_enterprise_tenants;
CREATE VIEW public.public_enterprise_tenants WITH (security_barrier = true) AS
SELECT slug, company_name, theme_config
FROM public.enterprise_tenants
WHERE is_active = true;

REVOKE ALL ON public.public_enterprise_tenants FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_enterprise_tenants TO anon, authenticated, service_role;

COMMENT ON VIEW public.public_enterprise_tenants IS
  'Proyección pública de tenants enterprise activos. Intencionalmente definer (security_barrier = true): expone solo slug, company_name y theme_config; nunca incluir monthly_fee_gtq, owner_id, plan_tier ni modules_enabled.';

-- ============================================================================
-- 3.9 [G9] OWNERSHIP_TRANSFERS: SELECT POR COLUMNAS SIN claim_token_hash
-- ============================================================================

-- ADVERTENCIA DE MANTENIMIENTO (G1 y G9):
-- Tras revocar SELECT a nivel de tabla en public.idar_codes y
-- public.ownership_transfers, TODA columna futura agregada mediante
-- ALTER TABLE ... ADD COLUMN en cualquiera de estas dos tablas requerirá su
-- GRANT SELECT (columna) explícito para ser legible por anon/authenticated.
-- En código cliente (PostgREST / @supabase/supabase-js) está PROHIBIDO usar
-- .select('*') sobre public.idar_codes o public.ownership_transfers: siempre
-- nombrar explícitamente las columnas permitidas. claim_token_hash permanece
-- accesible exclusivamente en servidor mediante service_role.

REVOKE SELECT ON public.ownership_transfers FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id,
  artwork_id,
  deal_room_id,
  seller_id,
  buyer_id,
  sale_channel,
  frozen_price_gtq,
  required_credits,
  fee_amount_gtq,
  fee_payment_method,
  fee_payer,
  recurrente_checkout_id,
  bank_transfer_proof_url,
  approved_by_admin_id,
  status,
  claim_expires_at,
  buyer_contact_hint,
  owner_visibility,
  completed_at,
  created_at,
  updated_at
) ON public.ownership_transfers TO authenticated;

COMMIT;

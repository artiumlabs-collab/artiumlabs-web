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

COMMIT;

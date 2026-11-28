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

COMMIT;

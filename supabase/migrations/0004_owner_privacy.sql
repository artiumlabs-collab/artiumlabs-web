-- ============================================================================
-- ARTIUMLABS v3.1 — MIGRACIÓN 0004: PRIVACIDAD DE TITULARIDAD (private_collection)
-- Fecha: 2026-11-28
--   - [P1] artworks: lectura de tabla base solo dueño/admin/artista (si público); vista public_artworks
--   - [P2] custody_chain: base solo partes/admin; vista public_custody_chain con enmascarado por eslabón
--   - [P3] certifications: base solo dueño/admin; vista public_certifications (sin coa_pdf_url)
--   - [P4] RPC get_deal_counterparties: nombre de la contraparte en deal_rooms
--   - [P5] guard_deal_rooms_client_writes: lectura de obra vía función semilla (invoker-safe)
-- ARCHIVO PROTEGIDO (AGENTS §6): REQUIERE REVISIÓN HUMANA EXPLÍCITA ANTES DE MERGEAR.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 4.0 GUARDAS PREVIAS Y HELPER FAIL-CLOSED
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.artworks') IS NULL
     OR to_regclass('public.custody_chain') IS NULL
     OR to_regclass('public.certifications') IS NULL
     OR to_regclass('public.deal_rooms') IS NULL
     OR to_regclass('public.idar_codes') IS NULL THEN
    RAISE EXCEPTION '0004: faltan tablas base (¿0001/0002/0003 aplicadas?).';
  END IF;

  IF EXISTS (SELECT 1 FROM public.artworks
             WHERE owner_visibility NOT IN ('public', 'private_collection'))
     OR EXISTS (SELECT 1 FROM public.custody_chain
             WHERE owner_visibility NOT IN ('public', 'private_collection')) THEN
    RAISE EXCEPTION '0004: owner_visibility contiene valores fuera de {public, private_collection}; revisar el mapeo.';
  END IF;
END $$;

-- Visible si: público, o el consultante es el propio titular, o es admin. Fail-closed.
-- INVOKER a propósito (lo invocan vistas que corren como owner; auth.uid() lee el JWT).
CREATE OR REPLACE FUNCTION public.owner_identity_visible(p_visibility text, p_owner_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(p_visibility, '') = 'public'
      OR (p_owner_id IS NOT NULL AND auth.uid() IS NOT NULL AND p_owner_id = auth.uid())
      OR COALESCE(public.is_admin(), false);
$$;

-- En PostgreSQL los permisos EXECUTE de funciones invocadas dentro de una vista se
-- evalúan con el rol llamante (no el owner de la vista). Esta función es un predicado
-- puro sobre sus argumentos + auth.uid()/is_admin() sin acceso a datos de terceros.
REVOKE ALL ON FUNCTION public.owner_identity_visible(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owner_identity_visible(text, uuid) TO anon, authenticated, service_role;

-- ============================================================================
-- 4.1 [P1] ARTWORKS: RLS RESTRICTIVA Y VISTA public_artworks
-- ============================================================================

-- Política SELECT real en 0001: artworks_public_select
DROP POLICY IF EXISTS "artworks_public_select" ON public.artworks;
DROP POLICY IF EXISTS "artworks_scoped_select" ON public.artworks;

CREATE POLICY "artworks_scoped_select" ON public.artworks FOR SELECT
  USING (
    current_owner_id = auth.uid()
    OR public.is_admin()
    OR (artist_id = auth.uid() AND owner_visibility = 'public')
  );
-- Efecto: el artista pierde la fila base cuando la obra vendida es private_collection
-- (consistente con G5/artworks_owner_update); la ve enmascarada en public_artworks.

DROP VIEW IF EXISTS public.public_artworks;
CREATE VIEW public.public_artworks WITH (security_barrier = true) AS
SELECT a.id, a.artist_id, a.title, a.slug, a.technique, a.technique_code, a.description,
       a.materials, a.year_created, a.media_urls, a.process_media_urls, a.audio_statement_url,
       a.process_video_url, a.dim_height_cm, a.dim_width_cm, a.dim_depth_cm, a.weight_kg,
       a.is_series, a.series_name, a.edition_type, a.edition_number, a.edition_total,
       a.location_id, a.price_gtq, a.status, a.is_featured, a.is_resale, a.idar_code,
       a.origin_level, a.collection_type, a.owner_visibility, a.external_payment_url,
       a.views_count, a.likes_count, a.created_at, a.updated_at,
       CASE WHEN public.owner_identity_visible(a.owner_visibility, a.current_owner_id)
            THEN a.current_owner_id END AS current_owner_id,
       CASE WHEN public.owner_identity_visible(a.owner_visibility, a.current_owner_id)
            THEN a.physical_location END AS physical_location,
       NOT public.owner_identity_visible(a.owner_visibility, a.current_owner_id) AS owner_masked
FROM public.artworks a
WHERE a.deleted_at IS NULL
  AND a.status IN ('published', 'reserved', 'sold'); -- Filtro público verificado contra 0001
-- Excluidas a propósito: current_valuation_gtq, last_valuation_update, market_frozen, deleted_at.

REVOKE ALL ON public.public_artworks FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_artworks TO anon, authenticated, service_role;

COMMENT ON VIEW public.public_artworks IS
  'Catálogo público. Intencionalmente definer: enmascara current_owner_id y physical_location si owner_visibility <> public (salvo titular/admin). Nunca exponer current_valuation_gtq.';

-- ============================================================================
-- 4.2 [P2] CUSTODY_CHAIN: RLS RESTRICTIVA Y VISTA public_custody_chain
-- ============================================================================

-- Políticas reales en 0001: custody_public_select (SELECT) y custody_admin_manage (ALL).
-- Se parte custody_admin_manage en INSERT/UPDATE/DELETE porque SELECT para admin ya queda
-- cubierto por custody_chain_parties_select (y evita políticas FOR ALL en la tabla base).
DROP POLICY IF EXISTS "custody_public_select"        ON public.custody_chain;
DROP POLICY IF EXISTS "custody_admin_manage"         ON public.custody_chain;
DROP POLICY IF EXISTS "custody_chain_parties_select" ON public.custody_chain;
DROP POLICY IF EXISTS "custody_admin_insert"         ON public.custody_chain;
DROP POLICY IF EXISTS "custody_admin_update"         ON public.custody_chain;
DROP POLICY IF EXISTS "custody_admin_delete"         ON public.custody_chain;

CREATE POLICY "custody_chain_parties_select" ON public.custody_chain FOR SELECT
  USING (from_owner_id = auth.uid() OR to_owner_id = auth.uid() OR public.is_admin());

CREATE POLICY "custody_admin_insert" ON public.custody_chain FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "custody_admin_update" ON public.custody_chain FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "custody_admin_delete" ON public.custody_chain FOR DELETE
  USING (public.is_admin());

DROP VIEW IF EXISTS public.public_custody_chain;
CREATE VIEW public.public_custody_chain WITH (security_barrier = true) AS
SELECT c.id, c.artwork_id, c.transfer_type, c.recorded_at, c.reference_value_gtq,
       CASE WHEN public.owner_identity_visible(COALESCE(prev.owner_visibility, 'public'), c.from_owner_id)
            THEN c.from_owner_id END AS from_owner_id,
       CASE WHEN public.owner_identity_visible(eff.to_visibility, c.to_owner_id)
            THEN c.to_owner_id END AS to_owner_id,
       NOT public.owner_identity_visible(COALESCE(prev.owner_visibility, 'public'), c.from_owner_id) AS from_owner_masked,
       NOT public.owner_identity_visible(eff.to_visibility, c.to_owner_id) AS to_owner_masked
FROM public.custody_chain c
JOIN public.artworks a ON a.id = c.artwork_id AND a.deleted_at IS NULL
LEFT JOIN LATERAL (               -- eslabón previo: su snapshot rige la visibilidad de from_owner
  SELECT p.owner_visibility
  FROM public.custody_chain p
  WHERE p.artwork_id = c.artwork_id AND (p.recorded_at, p.id) < (c.recorded_at, c.id)
  ORDER BY p.recorded_at DESC, p.id DESC LIMIT 1
) prev ON true
CROSS JOIN LATERAL (              -- privacy-first: snapshot privado, o titular vigente hoy en privado
  SELECT CASE WHEN c.owner_visibility = 'public'
               AND NOT (c.to_owner_id = a.current_owner_id AND a.owner_visibility IS DISTINCT FROM 'public')
              THEN 'public' ELSE 'private_collection' END AS to_visibility
) eff;
-- Excluidas: transfer_id, owner_visibility crudo. El primer eslabón (sin prev) es el creador: público.

REVOKE ALL ON public.public_custody_chain FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_custody_chain TO anon, authenticated, service_role;

COMMENT ON VIEW public.public_custody_chain IS
  'Cadena de custodia pública. Intencionalmente definer: enmascara por eslabón. Un snapshot privado jamás se vuelve público retroactivamente.';

-- ============================================================================
-- 4.3 [P3] CERTIFICATIONS: RLS RESTRICTIVA Y VISTA public_certifications
-- ============================================================================

-- Políticas reales en 0001: certifications_public_select (SELECT) y certifications_admin_manage (ALL).
-- Se parte certifications_admin_manage en INSERT/UPDATE/DELETE porque SELECT para admin ya queda
-- cubierto por certifications_owner_select (y evita políticas FOR ALL en la tabla base).
DROP POLICY IF EXISTS "certifications_public_select" ON public.certifications;
DROP POLICY IF EXISTS "certifications_admin_manage"  ON public.certifications;
DROP POLICY IF EXISTS "certifications_owner_select"  ON public.certifications;
DROP POLICY IF EXISTS "certifications_admin_insert"  ON public.certifications;
DROP POLICY IF EXISTS "certifications_admin_update"  ON public.certifications;
DROP POLICY IF EXISTS "certifications_admin_delete"  ON public.certifications;

CREATE POLICY "certifications_owner_select" ON public.certifications FOR SELECT
  USING (owner_id = auth.uid() OR public.is_admin());

CREATE POLICY "certifications_admin_insert" ON public.certifications FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "certifications_admin_update" ON public.certifications FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "certifications_admin_delete" ON public.certifications FOR DELETE
  USING (public.is_admin());

DROP VIEW IF EXISTS public.public_certifications;
CREATE VIEW public.public_certifications WITH (security_barrier = true) AS
SELECT ce.id, ce.artwork_id, ce.idar_code, ce.service_tier, ce.reference_value_gtq,
       ce.issued_at, ce.updated_at,
       (ce.coa_pdf_url IS NOT NULL) AS coa_available,       -- la URL del PDF NO es pública
       CASE WHEN public.owner_identity_visible(a.owner_visibility, ce.owner_id)
            THEN ce.owner_id END AS owner_id,
       NOT public.owner_identity_visible(a.owner_visibility, ce.owner_id) AS owner_masked
FROM public.certifications ce
JOIN public.artworks a ON a.id = ce.artwork_id AND a.deleted_at IS NULL
LEFT JOIN public.idar_codes ic ON ic.code = ce.idar_code
WHERE ce.idar_code IS NULL OR ic.lifecycle_status = 'active';  -- AGENTS §1: chip no activo => sin certificado válido

REVOKE ALL ON public.public_certifications FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_certifications TO anon, authenticated, service_role;

COMMENT ON VIEW public.public_certifications IS
  'Verificador público /idar/[code]. Intencionalmente definer. coa_pdf_url se sirve solo al titular/admin vía Signed URL.';

-- ============================================================================
-- 4.4 ASERCIÓN ANTI-RESIDUOS (FAIL-FAST)
-- ============================================================================

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('artworks', 'custody_chain', 'certifications')
      AND cmd IN ('SELECT', 'ALL')
      AND policyname NOT IN ('artworks_scoped_select', 'custody_chain_parties_select', 'certifications_owner_select')
  LOOP
    RAISE EXCEPTION '0004: política residual %.% permite lectura sin enmascarar; agregar DROP POLICY explícito.',
      r.tablename, r.policyname;
  END LOOP;
END $$;

-- ============================================================================
-- 4.5 [P4] RPC get_deal_counterparties
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_deal_counterparties(p_deal_room_ids uuid[])
RETURNS TABLE (
  deal_room_id        uuid,
  counterparty_role   text,      -- 'buyer' | 'seller' (rol de la OTRA parte)
  counterparty_id     uuid,      -- NULL si is_masked
  display_name        text,
  avatar_url          text,
  is_verified_creator boolean,
  is_masked           boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticación requerida.' USING ERRCODE = '42501';
  END IF;
  IF p_deal_room_ids IS NULL OR cardinality(p_deal_room_ids) = 0 THEN
    RETURN;
  END IF;
  IF cardinality(p_deal_room_ids) > 100 THEN
    RAISE EXCEPTION 'Máximo 100 salas por consulta.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT r.id,
         CASE WHEN auth.uid() = r.seller_id THEN 'buyer' ELSE 'seller' END,
         CASE WHEN m.masked THEN NULL ELSE p.id END,
         CASE WHEN m.masked THEN 'Colección privada'
              ELSE COALESCE(NULLIF(p.artist_alias, ''), NULLIF(p.full_name, ''), 'Usuario ArtiumLabs') END,
         CASE WHEN m.masked THEN NULL ELSE p.avatar_url END,
         CASE WHEN m.masked THEN false ELSE p.is_verified_creator END,
         m.masked
  FROM public.deal_rooms r
  JOIN public.artworks a ON a.id = r.artwork_id
  JOIN public.profiles p ON p.id = CASE WHEN auth.uid() = r.seller_id THEN r.buyer_id ELSE r.seller_id END
  CROSS JOIN LATERAL (
    -- el comprador no aprende la identidad de un vendedor en colección privada
    SELECT (auth.uid() = r.buyer_id AND a.owner_visibility IS DISTINCT FROM 'public') AS masked
  ) m
  WHERE r.id = ANY (p_deal_room_ids)
    AND (auth.uid() = r.seller_id OR auth.uid() = r.buyer_id);   -- salas ajenas: 0 filas, sin revelar existencia
END;
$$;

REVOKE ALL ON FUNCTION public.get_deal_counterparties(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_deal_counterparties(uuid[]) TO authenticated, service_role;

COMMENT ON FUNCTION public.get_deal_counterparties(uuid[]) IS
  'Solo id/alias-nombre/avatar/verificado. Prohibido añadir email, phone, birth_date, cui, kyc_status, artium_credits.';

-- ============================================================================
-- 4.6 [P5] GUARD DE deal_rooms Y FUNCIÓN SEMILLA (INVOKER-SAFE)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.deal_room_seed_from_artwork(p_artwork_id uuid)
RETURNS TABLE (seller_id uuid, frozen_price_gtq public.artworks.price_gtq%TYPE)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  IF pg_trigger_depth() < 1 THEN   -- solo invocable desde el guard (trigger), nunca como RPC
    RAISE EXCEPTION 'Función interna: no invocable directamente.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT a.current_owner_id, a.price_gtq
  FROM public.artworks a
  WHERE a.id = p_artwork_id
    AND a.status = 'published'
    AND a.deleted_at IS NULL
    AND a.market_frozen = false;
END;
$$;

-- C3: GRANT EXECUTE a authenticated es estrictamente necesario porque
-- guard_deal_rooms_client_writes() corre como SECURITY INVOKER (requisito para que
-- is_direct_client_write() evalúe current_user); al ejecutar INSERT en deal_rooms,
-- PostgreSQL verifica EXECUTE sobre deal_room_seed_from_artwork() contra el rol
-- authenticated. La barrera pg_trigger_depth() < 1 impide invocarla como RPC
-- directa desde el cliente (verificado en T25).
REVOKE ALL ON FUNCTION public.deal_room_seed_from_artwork(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.deal_room_seed_from_artwork(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_deal_rooms_client_writes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_seller uuid;
  v_price  numeric;
BEGIN
  IF NOT public.is_direct_client_write() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.buyer_id IS DISTINCT FROM auth.uid() AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'El comprador de la sala debe ser el usuario autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT s.seller_id, s.frozen_price_gtq INTO v_seller, v_price
    FROM public.deal_room_seed_from_artwork(NEW.artwork_id) s;

    IF v_seller IS NULL THEN
      RAISE EXCEPTION 'La obra no está disponible para negociar.' USING ERRCODE = '42501';
    END IF;
    IF v_seller = NEW.buyer_id THEN
      RAISE EXCEPTION 'No puedes negociar sobre tu propia obra.' USING ERRCODE = '42501';
    END IF;

    NEW.seller_id        := v_seller;
    NEW.frozen_price_gtq := v_price;
    NEW.status           := 'open';
    RETURN NEW;
  END IF;

  -- UPDATE: sin cambios respecto a 0002 (no lee artworks)
  IF ROW(NEW.artwork_id, NEW.seller_id, NEW.buyer_id, NEW.frozen_price_gtq)
     IS DISTINCT FROM
     ROW(OLD.artwork_id, OLD.seller_id, OLD.buyer_id, OLD.frozen_price_gtq) THEN
    RAISE EXCEPTION 'Partes, obra y precio congelado son inmutables.' USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
       (NEW.status <> 'completed' AND public.is_admin())
    OR (OLD.status = 'open' AND NEW.status = 'payment_confirmed_by_seller' AND auth.uid() = OLD.seller_id)
    OR (OLD.status = 'open' AND NEW.status = 'cancelled')
  ) THEN
    RAISE EXCEPTION 'Transición de sala no permitida (% → %).', OLD.status, NEW.status USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;
-- El trigger trg_deal_rooms_guard_client_writes de 0002 ya apunta a esta función; no recrearlo.

COMMIT;

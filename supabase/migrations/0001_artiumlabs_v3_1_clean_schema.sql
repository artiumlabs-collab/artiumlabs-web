-- ============================================================================
-- ARTIUMLABS v3.1 — ESQUEMA MAESTRO LIMPIO (OLEADA 0 — CAMINO A)
-- Base de datos: PostgreSQL (Supabase)
-- Objetivo: Reestructurar desde cero unificando lo valioso del esquema previo
--           (technique_codes, leads, enterprise_tenants, cultural_archive_ia,
--           email_queue, audit_logs, courses, orders) con toda la arquitectura
--           ArtiumLabs v3.1 (Créditos Artium 10%, Modo Feria, NFC pre-codificado,
--           salas deal_rooms, featured_slots, locations en árbol y RLS blindado).
--
-- ADVERTENCIA DE SEGURIDAD:
-- Este script elimina las tablas previas del esquema `public` (Camino A, para
-- entornos sin datos reales de producción). Si deseas guardar una copia antes,
-- exporta tu esquema actual o crea un respaldo en Supabase.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 0. EXTENSIONES Y LIMPIEZA CONTROLADA DEL ESQUEMA LEGADO
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Eliminar triggers previos en auth.users si existieran
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Tablas del modelo viejo que se retiran definitivamente (cero dinero de terceros)
DROP TABLE IF EXISTS public.payouts CASCADE;
DROP TABLE IF EXISTS public.bank_details CASCADE;
DROP TABLE IF EXISTS public.user_wallets CASCADE;
DROP TABLE IF EXISTS public.license_sales CASCADE;

-- Tablas a reconstruir limpiamente sin columnas duplicadas
DROP TABLE IF EXISTS public.deal_messages CASCADE;
DROP TABLE IF EXISTS public.deal_rooms CASCADE;
DROP TABLE IF EXISTS public.custody_chain CASCADE;
DROP TABLE IF EXISTS public.ownership_transfers CASCADE;
DROP TABLE IF EXISTS public.idar_codes CASCADE;
DROP TABLE IF EXISTS public.credit_ledger CASCADE;
DROP TABLE IF EXISTS public.recurrente_webhook_events CASCADE;
DROP TABLE IF EXISTS public.artist_palettes CASCADE;
DROP TABLE IF EXISTS public.featured_slots CASCADE;
DROP TABLE IF EXISTS public.posts CASCADE;
DROP TABLE IF EXISTS public.post_categories CASCADE;
DROP TABLE IF EXISTS public.user_events CASCADE;
DROP TABLE IF EXISTS public.diplomas CASCADE;
DROP TABLE IF EXISTS public.lessons CASCADE;
DROP TABLE IF EXISTS public.cap_groups CASCADE;
DROP TABLE IF EXISTS public.course_enrollments CASCADE;
DROP TABLE IF EXISTS public.courses CASCADE;
DROP TABLE IF EXISTS public.shipments CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.artwork_awards CASCADE;
DROP TABLE IF EXISTS public.certifications CASCADE;
DROP TABLE IF EXISTS public.crafts CASCADE;
DROP TABLE IF EXISTS public.artworks CASCADE;
DROP TABLE IF EXISTS public.technique_codes CASCADE;
DROP TABLE IF EXISTS public.locations CASCADE;
DROP TABLE IF EXISTS public.kyc_verifications CASCADE;
DROP TABLE IF EXISTS public.commissions CASCADE;
DROP TABLE IF EXISTS public.enterprise_tenants CASCADE;
DROP TABLE IF EXISTS public.cultural_archive_ia CASCADE;
DROP TABLE IF EXISTS public.pre_registrations CASCADE;
DROP TABLE IF EXISTS public.admin_notifications CASCADE;
DROP TABLE IF EXISTS public.email_queue CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.menu_telemetry CASCADE;
DROP TABLE IF EXISTS public.leads CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Funciones previas
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.has_role(text) CASCADE;
DROP FUNCTION IF EXISTS public.calculate_required_credits(numeric) CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.protect_profile_sensitive_fields() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.grant_artium_credits(uuid, integer, text, text, text, jsonb) CASCADE;
DROP FUNCTION IF EXISTS public.consume_artium_credits(uuid, integer, text, text, jsonb) CASCADE;
DROP FUNCTION IF EXISTS public.complete_ownership_transfer(uuid, text, text, uuid) CASCADE;

-- ============================================================================
-- 1. FUNCIONES UTILITARIAS BASE
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Motor automático tipo tokens:
-- < Q200 -> 0 créditos (Modo Vitrina gratuito)
-- >= Q200 -> 10% mínimo del precio declarado, redondeado hacia arriba en créditos de Q10
CREATE OR REPLACE FUNCTION public.calculate_required_credits(p_price_gtq numeric)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_price_gtq IS NULL OR p_price_gtq < 200 THEN 0
    ELSE CEIL((p_price_gtq * 0.10) / 10.0)::integer
  END;
$$;

-- ============================================================================
-- 2. UBICACIONES EN ÁRBOL (PAÍS -> DEPARTAMENTO -> REGIÓN/COMUNIDAD)
-- ============================================================================

CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('country', 'state', 'region', 'community')),
  parent_id uuid REFERENCES public.locations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_locations_parent ON public.locations(parent_id);

-- ============================================================================
-- 3. IDENTIDAD, ROLES ACUMULABLES, PALETAS 60-30-10 Y CUMPLIMIENTO (KYC/RENAS)
-- ============================================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE,
  -- Roles acumulables: un usuario puede ser comprador + artista + artesano + estudiante
  roles text[] NOT NULL DEFAULT ARRAY['buyer']::text[]
    CHECK (roles <@ ARRAY['admin', 'artist', 'artisan', 'buyer', 'student', 'instructor']::text[] AND cardinality(roles) >= 1),

  -- Identidad pública y editorial
  full_name text,
  artist_alias text,
  artist_code text UNIQUE,
  primary_discipline text,
  technique_label text,
  artist_quote text,
  bio text,
  extended_bio text,
  avatar_url text,
  cover_url text,
  cover_position_y integer NOT NULL DEFAULT 50 CHECK (cover_position_y BETWEEN 0 AND 100),
  welcome_video_url text,
  phone text,

  -- Origen y trayectoria (sin duplicados)
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  origin_place text,
  residence_place text,
  nationality text,
  birth_date date,
  career_start_year integer,
  influences text,
  education text,
  events text,
  upcoming_events text,
  achievements text,
  chronicles_url text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,

  -- Reconocimiento y vitrina
  special_badges text[] NOT NULL DEFAULT '{}'::text[],
  is_verified_creator boolean NOT NULL DEFAULT false,
  is_platform_featured boolean NOT NULL DEFAULT false,
  showcase_tier text NOT NULL DEFAULT 'free' CHECK (showcase_tier IN ('free', 'pro', 'studio')),
  showcase_expires_at timestamptz,
  external_payment_url text, -- Link de pago propio (Recurrente/Paggo/Visalink del creador)

  -- Saldo de Créditos Artium (1 crédito = Q10; protegido contra auto-edición)
  artium_credits integer NOT NULL DEFAULT 0 CHECK (artium_credits >= 0),

  -- Personalización y métricas
  personalization_enabled boolean NOT NULL DEFAULT true,
  menu_usage_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  view_count integer NOT NULL DEFAULT 0,
  follower_count integer NOT NULL DEFAULT 0,

  -- Gobernanza del Estatuto Interno (30 normas, RENAS y 3 Strikes)
  kyc_status text NOT NULL DEFAULT 'unverified' CHECK (kyc_status IN ('unverified', 'pending', 'verified', 'rejected')),
  pedagogical_certified boolean NOT NULL DEFAULT false,
  renas_verified boolean NOT NULL DEFAULT false,
  renas_expires_at date,
  volunteer_events_completed integer NOT NULL DEFAULT 0,
  strikes_count integer NOT NULL DEFAULT 0 CHECK (strikes_count BETWEEN 0 AND 3),
  is_active boolean NOT NULL DEFAULT true,
  last_active_at timestamptz NOT NULL DEFAULT now(),

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper SECURITY DEFINER para evitar recursión infinita en RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND 'admin' = ANY(roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(p_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND p_role = ANY(roles)
  );
$$;

-- Blindaje: ningún usuario autenticado puede auto-asignarse admin, créditos o verificaciones
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Permitir cambios cuando actúa service_role (webhooks/RPCs) o un admin
  IF current_setting('role', true) = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Evitar auto-escalación de privilegios o saldo
  IF NEW.roles IS DISTINCT FROM OLD.roles THEN
    -- Solo permitir añadirse buyer/student/artist/artisan, nunca admin ni instructor
    IF 'admin' = ANY(NEW.roles) OR 'instructor' = ANY(NEW.roles) THEN
      RAISE EXCEPTION 'No autorizado para asignar roles administrativos o docentes.';
    END IF;
  END IF;

  IF NEW.artium_credits IS DISTINCT FROM OLD.artium_credits THEN
    RAISE EXCEPTION 'El saldo de Créditos Artium solo puede modificarse mediante transacciones autorizadas.';
  END IF;

  IF NEW.is_verified_creator IS DISTINCT FROM OLD.is_verified_creator
     OR NEW.kyc_status IS DISTINCT FROM OLD.kyc_status
     OR NEW.special_badges IS DISTINCT FROM OLD.special_badges
     OR NEW.renas_verified IS DISTINCT FROM OLD.renas_verified
     OR NEW.pedagogical_certified IS DISTINCT FROM OLD.pedagogical_certified
     OR NEW.strikes_count IS DISTINCT FROM OLD.strikes_count
     OR NEW.showcase_tier IS DISTINCT FROM OLD.showcase_tier THEN
    RAISE EXCEPTION 'Campos de verificación y gobernanza reservados a administración.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_profile_sensitive_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_fields();

-- Creación automática de perfil al registrarse en Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Paleta personalizada 60-30-10 del perfil del artista
CREATE TABLE public.artist_palettes (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  dominant_hex text NOT NULL DEFAULT '#050505' CHECK (dominant_hex ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_hex text NOT NULL DEFAULT '#141414' CHECK (secondary_hex ~ '^#[0-9A-Fa-f]{6}$'),
  accent_hex text NOT NULL DEFAULT '#C5A059' CHECK (accent_hex ~ '^#[0-9A-Fa-f]{6}$'),
  text_contrast_mode text NOT NULL DEFAULT 'light' CHECK (text_contrast_mode IN ('light', 'dark')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Bóveda privada KYC / RENAS (solo para instructores, muralistas o creadores verificados)
CREATE TABLE public.kyc_verifications (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  legal_name text NOT NULL,
  nit text,
  cui_number text NOT NULL,
  dpi_front_url text,
  dpi_back_url text,
  signature_url text,
  renas_certificate_url text,
  renas_expires_at date,
  contract_hash text,
  ocr_confidence numeric,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  reviewer_notes text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_kyc_updated_at
  BEFORE UPDATE ON public.kyc_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. CATÁLOGO DE ARTE, ARTESANÍAS, PREMIOS Y ORIGEN CERTIFICADO
-- ============================================================================

CREATE TABLE public.technique_codes (
  id serial PRIMARY KEY,
  keyword text NOT NULL DEFAULT 'ISO-Artium',
  code text NOT NULL UNIQUE,
  category text,
  name text NOT NULL,
  requires_physical_shipping boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.artworks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  current_owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,

  title text NOT NULL,
  slug text UNIQUE,
  technique text NOT NULL,
  technique_code text REFERENCES public.technique_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  description text,
  materials text,
  year_created integer,

  -- Medios (fotos de obra, proceso, audio y video)
  media_urls text[] NOT NULL DEFAULT '{}'::text[],
  process_media_urls text[] NOT NULL DEFAULT '{}'::text[],
  audio_statement_url text,
  process_video_url text,

  -- Dimensiones físicas (para logística Boxful / ficha técnica)
  dim_height_cm numeric(8,2),
  dim_width_cm numeric(8,2),
  dim_depth_cm numeric(8,2),
  weight_kg numeric(8,2),
  physical_location text,

  -- Serie y edición
  is_series boolean NOT NULL DEFAULT false,
  series_name text,
  edition_type text DEFAULT 'unique' CHECK (edition_type IN ('unique', 'limited', 'open')),
  edition_number integer,
  edition_total integer,

  -- Precio directo del creador (sin intermediación fiscal de ArtiumLabs)
  price_gtq numeric(12,2) NOT NULL DEFAULT 0 CHECK (price_gtq >= 0),
  current_valuation_gtq numeric(12,2) DEFAULT 0,
  last_valuation_update timestamptz DEFAULT now(),
  external_payment_url text, -- Link de pago propio del artista/dueño

  -- Estado y mercado secundario
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_approval', 'published', 'reserved', 'sold', 'archived')),
  is_resale boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  market_frozen boolean NOT NULL DEFAULT false,
  collection_type text NOT NULL DEFAULT 'public' CHECK (collection_type IN ('public', 'private_collection')),
  owner_visibility text NOT NULL DEFAULT 'public' CHECK (owner_visibility IN ('public', 'private_collection')),
  origin_level text NOT NULL DEFAULT 'declared'
    CHECK (origin_level IN ('declared', 'verified_artium', 'verified_field')),

  -- Referencia rápida al código IDAR activo
  idar_code text UNIQUE,

  -- Métricas
  views_count integer NOT NULL DEFAULT 0,
  likes_count integer NOT NULL DEFAULT 0,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_artworks_artist ON public.artworks(artist_id);
CREATE INDEX idx_artworks_owner ON public.artworks(current_owner_id);
CREATE INDEX idx_artworks_status ON public.artworks(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_artworks_location ON public.artworks(location_id);

CREATE TRIGGER trg_artworks_updated_at
  BEFORE UPDATE ON public.artworks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Premios normalizados (reemplaza las 4 columnas duplicadas anteriores)
CREATE TABLE public.artwork_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES public.artworks(id) ON DELETE CASCADE,
  title text NOT NULL,
  institution_name text NOT NULL,
  award_year integer,
  logo_url text,
  external_link text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Artesanías con origen certificado obligatorio y modalidades flexibles
CREATE TABLE public.crafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artisan_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  location_id uuid NOT NULL REFERENCES public.locations(id) ON DELETE RESTRICT,

  title text NOT NULL,
  slug text UNIQUE,
  category text NOT NULL,
  technique text NOT NULL,
  materials text NOT NULL,
  materials_origin text,
  description text,
  media_urls text[] NOT NULL DEFAULT '{}'::text[],
  process_media_urls text[] NOT NULL DEFAULT '{}'::text[],
  weight_kg numeric(8,2),

  price_gtq numeric(12,2) NOT NULL DEFAULT 0 CHECK (price_gtq >= 0),
  stock_quantity integer NOT NULL DEFAULT 1 CHECK (stock_quantity >= 0),

  -- Modalidad sin intermediación fiscal: vitrina/contacto o link propio del artesano
  commerce_mode text NOT NULL DEFAULT 'showcase'
    CHECK (commerce_mode IN ('showcase', 'external_checkout', 'artium_curated_bundle')),
  external_payment_url text,

  origin_level text NOT NULL DEFAULT 'declared'
    CHECK (origin_level IN ('declared', 'verified_artium', 'verified_field')),
  idar_code text UNIQUE,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_approval', 'published', 'paused', 'archived')),
  is_featured boolean NOT NULL DEFAULT false,
  views_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_crafts_artisan ON public.crafts(artisan_id);
CREATE INDEX idx_crafts_location ON public.crafts(location_id);
CREATE INDEX idx_crafts_status ON public.crafts(status);

CREATE TRIGGER trg_crafts_updated_at
  BEFORE UPDATE ON public.crafts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  artwork_id uuid REFERENCES public.artworks(id) ON DELETE CASCADE,
  craft_id uuid REFERENCES public.crafts(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. PROTOCOLO IDAR, CHIPS NFC PRE-CODIFICADOS, CHAT Y TRASPASO DE PROPIEDAD
-- ============================================================================

-- Inventario y ciclo de vida de chips NFC pre-codificados (entrega remota en kits)
CREATE TABLE public.idar_codes (
  code text PRIMARY KEY, -- ej. AR-2026-0101
  hardware_type text NOT NULL DEFAULT 'nfc_ntag' CHECK (hardware_type IN ('nfc_ntag', 'qr_digital')),
  lifecycle_status text NOT NULL DEFAULT 'in_stock'
    CHECK (lifecycle_status IN ('in_stock', 'assigned_to_artist', 'linked', 'active', 'revoked')),
  assigned_artist_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  artwork_id uuid UNIQUE REFERENCES public.artworks(id) ON DELETE SET NULL,
  craft_id uuid UNIQUE REFERENCES public.crafts(id) ON DELETE SET NULL,
  activation_pin_hash text, -- Hash del PIN de 6 dígitos impreso en la tarjeta física
  batch_code text,
  activated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT idar_single_target CHECK (NOT (artwork_id IS NOT NULL AND craft_id IS NOT NULL))
);

CREATE INDEX idx_idar_assigned_artist ON public.idar_codes(assigned_artist_id);
CREATE INDEX idx_idar_status ON public.idar_codes(lifecycle_status);

-- Certificado vigente (1 por obra)
CREATE TABLE public.certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL UNIQUE REFERENCES public.artworks(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  idar_code text UNIQUE REFERENCES public.idar_codes(code) ON UPDATE CASCADE,
  reference_value_gtq numeric(12,2) NOT NULL DEFAULT 0, -- Valor impreso en el COA (anti-subdeclaración)
  service_tier text NOT NULL DEFAULT 'idar_qr'
    CHECK (service_tier IN ('showcase', 'idar_qr', 'idar_nfc', 'collection', 'major_work')),
  coa_pdf_url text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_certifications_updated_at
  BEFORE UPDATE ON public.certifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cadena de custodia inmutable (primera venta + todas las reventas)
CREATE TABLE public.custody_chain (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES public.artworks(id) ON DELETE CASCADE,
  from_owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  to_owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  transfer_type text NOT NULL CHECK (transfer_type IN ('origin_mint', 'primary_sale', 'resale', 'in_person_fair')),
  reference_value_gtq numeric(12,2) NOT NULL DEFAULT 0,
  owner_visibility text NOT NULL DEFAULT 'public' CHECK (owner_visibility IN ('public', 'private_collection')),
  transfer_id uuid, -- Referencia al registro en ownership_transfers
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_custody_artwork ON public.custody_chain(artwork_id, recorded_at DESC);

-- Salas de negociación en tiempo real (Supabase Realtime)
CREATE TABLE public.deal_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES public.artworks(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  frozen_price_gtq numeric(12,2) NOT NULL CHECK (frozen_price_gtq >= 0),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'payment_confirmed_by_seller', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT deal_distinct_parties CHECK (seller_id <> buyer_id)
);

CREATE INDEX idx_deal_rooms_parties ON public.deal_rooms(seller_id, buyer_id);

CREATE TRIGGER trg_deal_rooms_updated_at
  BEFORE UPDATE ON public.deal_rooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.deal_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_room_id uuid NOT NULL REFERENCES public.deal_rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_type text NOT NULL DEFAULT 'text'
    CHECK (message_type IN ('text', 'payment_link', 'payment_proof', 'fel_invoice', 'system_event')),
  body text,
  attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_deal_messages_room ON public.deal_messages(deal_room_id, created_at ASC);

-- Motor unificado de traspaso de propiedad (En línea + Reventa + Modo Feria)
CREATE TABLE public.ownership_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id uuid NOT NULL REFERENCES public.artworks(id) ON DELETE CASCADE,
  deal_room_id uuid REFERENCES public.deal_rooms(id) ON DELETE SET NULL,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  buyer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, -- Puede ser NULL en Modo Feria hasta que reclame

  sale_channel text NOT NULL CHECK (sale_channel IN ('online_deal', 'resale_deal', 'in_person', 'exhibition_consignment')),
  frozen_price_gtq numeric(12,2) NOT NULL CHECK (frozen_price_gtq >= 0),
  required_credits integer NOT NULL DEFAULT 0 CHECK (required_credits >= 0),
  fee_amount_gtq numeric(12,2) NOT NULL DEFAULT 0 CHECK (fee_amount_gtq >= 0),

  -- Candado de verificación de pago de la tarifa ArtiumLabs
  fee_payment_method text CHECK (fee_payment_method IN ('artium_credits', 'recurrente_webhook', 'bank_transfer', 'exempt_showcase')),
  fee_payer text NOT NULL DEFAULT 'buyer' CHECK (fee_payer IN ('buyer', 'seller')),
  recurrente_checkout_id text,
  bank_transfer_proof_url text,
  approved_by_admin_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,

  -- Estado del flujo
  status text NOT NULL DEFAULT 'awaiting_seller_confirmation'
    CHECK (status IN (
      'awaiting_seller_confirmation',
      'awaiting_fee',
      'awaiting_admin_bank_review',
      'awaiting_buyer_claim', -- Modo Feria (pendiente que el comprador escanee QR/NFC)
      'completed',
      'cancelled'
    )),

  -- Campos de Modo Feria (reclamo rápido de 60 segundos)
  claim_token text UNIQUE,
  claim_expires_at timestamptz,
  buyer_contact_hint text, -- Correo o WhatsApp temporal en feria
  owner_visibility text NOT NULL DEFAULT 'public' CHECK (owner_visibility IN ('public', 'private_collection')),

  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_transfers_artwork ON public.ownership_transfers(artwork_id);
CREATE INDEX idx_transfers_status ON public.ownership_transfers(status);

CREATE TRIGGER trg_transfers_updated_at
  BEFORE UPDATE ON public.ownership_transfers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. CRÉDITOS ARTIUM (1 CRÉDITO = Q10) E IDEMPOTENCIA DE RECURRENTE
-- ============================================================================

CREATE TABLE public.credit_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  delta integer NOT NULL CHECK (delta <> 0), -- Positivo: recarga/bono; Negativo: consumo
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  reason text NOT NULL CHECK (reason IN (
    'credit_pack_purchase',
    'ownership_transfer',
    'nfc_kit',
    'showcase_subscription',
    'featured_boost',
    'academy_unlock',
    'promo_bonus',
    'admin_adjustment'
  )),
  reference_id text, -- ID de orden, transferencia, curso o slot
  external_event_id text UNIQUE, -- Evita acreditar dos veces el mismo pago
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_ledger_user ON public.credit_ledger(user_id, created_at DESC);

CREATE TABLE public.recurrente_webhook_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. TIENDA PROPIA DE ARTIUMLABS (PRODUCTOS TANGIBLES, ÓRDENES Y ENVÍOS)
-- ============================================================================

-- Estrictamente productos propios de ArtiumLabs (Luminóleo, Artiumflow, Kits NFC, insumos)
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text UNIQUE,
  title text NOT NULL,
  slug text UNIQUE,
  category text NOT NULL CHECK (category IN ('chemistry', 'nfc_kit', 'studio_gear', 'incense', 'credit_pack', 'other')),
  description text,
  tutorial_url text, -- Para el panel de información/tutorial en tarjeta
  price_gtq numeric(12,2) NOT NULL CHECK (price_gtq >= 0),
  credits_granted integer NOT NULL DEFAULT 0 CHECK (credits_granted >= 0), -- Si es un paquete de Créditos Artium
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  weight_kg numeric(8,3) NOT NULL DEFAULT 0.250, -- Requerido para cotizar Boxful/Forza
  dimensions_cm jsonb DEFAULT '{}'::jsonb,
  images_urls text[] NOT NULL DEFAULT '{}'::text[],
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Órdenes exclusivamente de ingresos propios ArtiumLabs (100% facturables FEL)
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  recurrente_checkout_id text UNIQUE,
  recurrente_order_id text UNIQUE,
  subtotal_gtq numeric(12,2) NOT NULL CHECK (subtotal_gtq >= 0),
  shipping_gtq numeric(12,2) NOT NULL DEFAULT 0 CHECK (shipping_gtq >= 0),
  total_gtq numeric(12,2) NOT NULL CHECK (total_gtq >= 0),

  -- Cumplimiento SAT Guatemala: ventas >= Q2,500 requieren NIT o DPI (no CF)
  buyer_tax_id text NOT NULL DEFAULT 'CF',
  buyer_tax_name text NOT NULL DEFAULT 'Consumidor Final',
  fel_invoice_url text,

  payment_method text NOT NULL DEFAULT 'recurrente' CHECK (payment_method IN ('recurrente', 'bank_transfer', 'cash_fair', 'artium_credits')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  shipping_address jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT sat_cf_limit_check CHECK (
    total_gtq < 2500 OR (upper(trim(buyer_tax_id)) <> 'CF' AND length(trim(buyer_tax_id)) >= 6)
  )
);

CREATE INDEX idx_orders_user ON public.orders(user_id, created_at DESC);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('product', 'course', 'credit_pack', 'idar_transfer', 'nfc_kit')),
  item_id uuid NOT NULL,
  title_snapshot text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  unit_price_gtq numeric(12,2) NOT NULL CHECK (unit_price_gtq >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order ON public.order_items(order_id);

CREATE TABLE public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  transfer_id uuid REFERENCES public.ownership_transfers(id) ON DELETE SET NULL,
  courier text NOT NULL DEFAULT 'boxful_forza',
  tracking_number text,
  label_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'label_created', 'in_transit', 'delivered', 'exception')),
  proof_image_url text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. ACADEMY (CURSOS, CAP, LECCIONES BUNNY/YT Y DIPLOMAS CON QR)
-- ============================================================================

CREATE TABLE public.cap_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  coordinator_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  cap_group_id uuid REFERENCES public.cap_groups(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text UNIQUE,
  description text,
  modality text NOT NULL DEFAULT 'online' CHECK (modality IN ('online', 'in_person', 'hybrid')),
  audience text NOT NULL DEFAULT 'general' CHECK (audience IN ('children', 'youth', 'adults', 'artists', 'general')),
  requires_renas boolean NOT NULL DEFAULT false,
  price_gtq numeric(12,2) NOT NULL DEFAULT 0 CHECK (price_gtq >= 0),
  credits_price integer DEFAULT 0 CHECK (credits_price >= 0), -- Opción secundaria de pago con Créditos Artium
  video_provider text DEFAULT 'bunny_stream' CHECK (video_provider IN ('bunny_stream', 'youtube_unlisted', 'cloudflare_r2', 'none')),
  preview_video_url text,
  cover_image_url text,
  max_students integer,
  starts_at timestamptz,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 1,
  video_provider text DEFAULT 'bunny_stream' CHECK (video_provider IN ('bunny_stream', 'youtube_unlisted', 'cloudflare_r2', 'none')),
  video_ref text, -- ID de Bunny Stream o enlace oculto
  content_md text,
  duration_minutes integer,
  is_free_preview boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.course_enrollments (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  progress_pct integer NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  completed_at timestamptz,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE public.diplomas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_code text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  pdf_url text,
  open_badge_json jsonb DEFAULT '{}'::jsonb,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

-- ============================================================================
-- 9. PORTADAS PERSONALIZABLES (FEATURED SLOTS), BLOG Y PERSONALIZACIÓN
-- ============================================================================

CREATE TABLE public.post_categories (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE
);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  category_id integer REFERENCES public.post_categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text,
  content_blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  cover_image_url text,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Portadas editables en 2 clics (pueden apuntar a blog, artista, artesano, obra, producto o banner)
CREATE TABLE public.featured_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL CHECK (section IN ('home_hero', 'arte', 'artesanias', 'empresas', 'productos', 'academy')),
  source_type text NOT NULL CHECK (source_type IN ('blog_post', 'artist', 'artisan', 'artwork', 'product', 'custom_banner')),
  source_id uuid,
  custom_title text,
  custom_subtitle text,
  custom_image_url text,
  custom_video_url text,
  custom_cta_label text,
  custom_cta_href text,
  priority integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz DEFAULT now(),
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_featured_slots_active ON public.featured_slots(section, is_active, priority);

CREATE TRIGGER trg_featured_slots_updated_at
  BEFORE UPDATE ON public.featured_slots
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Eventos de afinidad para ordenar el feed con SQL ponderado (sin IA costosa)
CREATE TABLE public.user_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_key text,
  event_type text NOT NULL CHECK (event_type IN ('view', 'like', 'save', 'dwell', 'share')),
  entity_type text NOT NULL CHECK (entity_type IN ('artwork', 'craft', 'artist', 'product', 'post')),
  entity_id uuid NOT NULL,
  weight integer NOT NULL DEFAULT 1,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_events_user ON public.user_events(user_id, created_at DESC);

-- ============================================================================
-- 10. SERVICIOS B2B, ENTERPRISE, REPOSITORIO CULTURAL Y OPERACIÓN INTERNA
--     (Preservando y depurando lo mejor de tu esquema previo)
-- ============================================================================

CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  whatsapp text NOT NULL,
  email text,
  client_profile text NOT NULL DEFAULT 'empresa' CHECK (client_profile IN ('empresa', 'coleccionista', 'artista', 'artesano', 'familia', 'otro')),
  service_interest text, -- murales, obras_medida, plataformas_saas, audiovisual, eventos, asesorias, proyectos_especiales
  source_module text NOT NULL DEFAULT 'empresas',
  payload_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  estimated_value_gtq numeric(12,2) DEFAULT 0.00,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'won', 'lost')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  artist_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  service_type text NOT NULL DEFAULT 'custom_artwork',
  description text NOT NULL,
  budget_gtq numeric(12,2),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'quoted', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_commissions_updated_at
  BEFORE UPDATE ON public.commissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.enterprise_tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  company_name text NOT NULL,
  plan_tier text NOT NULL DEFAULT 'standard',
  monthly_fee_gtq numeric(12,2) NOT NULL DEFAULT 150.00,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  theme_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  modules_enabled jsonb NOT NULL DEFAULT '["crm", "catalog"]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_enterprise_tenants_updated_at
  BEFORE UPDATE ON public.enterprise_tenants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.cultural_archive_ia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ia_identifier text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  language text NOT NULL DEFAULT 'es',
  media_type text NOT NULL DEFAULT 'text',
  file_url text NOT NULL,
  thumbnail_url text,
  author_name text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pre_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  phone text,
  country text,
  residence text,
  full_name text,
  cui_number text,
  dob date,
  documents jsonb NOT NULL DEFAULT '{}'::jsonb,
  role_requested text CHECK (role_requested IN ('artist', 'artisan', 'buyer', 'instructor')),
  status text NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'reviewed', 'rejected', 'converted')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_pre_registrations_updated_at
  BEFORE UPDATE ON public.pre_registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.email_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email text NOT NULL,
  subject text NOT NULL,
  body text,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sending', 'sent', 'failed')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.menu_telemetry (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_path text NOT NULL,
  block_category text NOT NULL,
  visitor_role text NOT NULL DEFAULT 'anonymous',
  click_count integer NOT NULL DEFAULT 1,
  last_clicked_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_table text,
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 11. FUNCIONES RPC ATÓMICAS (CRÉDITOS ARTIUM Y TRASPASO DE PROPIEDAD)
-- ============================================================================

-- Acreditar Créditos Artium (solo service_role / webhook Recurrente o admin)
CREATE OR REPLACE FUNCTION public.grant_artium_credits(
  p_user_id uuid,
  p_credits integer,
  p_reason text,
  p_reference_id text DEFAULT NULL,
  p_external_event_id text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance integer;
BEGIN
  IF current_setting('role', true) <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Operación reservada a servidor o administración.';
  END IF;

  IF p_credits <= 0 THEN
    RAISE EXCEPTION 'La cantidad de créditos a acreditar debe ser mayor a cero.';
  END IF;

  UPDATE public.profiles
  SET artium_credits = artium_credits + p_credits,
      updated_at = now()
  WHERE id = p_user_id
  RETURNING artium_credits INTO v_new_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado.';
  END IF;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, reference_id, external_event_id, metadata)
  VALUES (p_user_id, p_credits, v_new_balance, p_reason, p_reference_id, p_external_event_id, p_metadata);

  RETURN v_new_balance;
END;
$$;

-- Consumir Créditos Artium (para vitrina Pro, destacados en portada o Academy)
CREATE OR REPLACE FUNCTION public.consume_artium_credits(
  p_user_id uuid,
  p_credits integer,
  p_reason text,
  p_reference_id text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_balance integer;
  v_new_balance integer;
BEGIN
  IF auth.uid() <> p_user_id AND current_setting('role', true) <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'No autorizado para consumir créditos de este usuario.';
  END IF;

  IF p_credits <= 0 THEN
    RAISE EXCEPTION 'La cantidad de créditos a consumir debe ser mayor a cero.';
  END IF;

  SELECT artium_credits INTO v_current_balance
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado.';
  END IF;

  IF v_current_balance < p_credits THEN
    RAISE EXCEPTION 'Saldo insuficiente de Créditos Artium (tienes %, requieres %).', v_current_balance, p_credits;
  END IF;

  v_new_balance := v_current_balance - p_credits;

  UPDATE public.profiles
  SET artium_credits = v_new_balance,
      updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, reference_id, metadata)
  VALUES (p_user_id, -p_credits, v_new_balance, p_reason, p_reference_id, p_metadata);

  RETURN v_new_balance;
END;
$$;

-- Traspaso atómico de propiedad (ejecutado por Webhook Recurrente, Créditos Artium o Admin)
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

  IF v_tr.status = 'completed' THEN
    RETURN v_tr.id; -- Idempotente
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
    IF current_setting('role', true) <> 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Solo el servidor o administración pueden confirmar pagos externos.';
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

  -- 1. Actualizar obra y dueño actual
  UPDATE public.artworks
  SET current_owner_id = v_buyer_id,
      status = 'sold',
      is_resale = false,
      current_valuation_gtq = v_tr.frozen_price_gtq,
      last_valuation_update = now(),
      owner_visibility = v_tr.owner_visibility,
      updated_at = now()
  WHERE id = v_tr.artwork_id
  RETURNING idar_code INTO v_idar;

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

-- ============================================================================
-- 12. SEGURIDAD A NIVEL DE FILA (ROW LEVEL SECURITY — RLS EN TODAS LAS TABLAS)
-- ============================================================================

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'locations', 'profiles', 'artist_palettes', 'kyc_verifications',
    'technique_codes', 'artworks', 'artwork_awards', 'crafts', 'reviews',
    'idar_codes', 'certifications', 'custody_chain', 'deal_rooms', 'deal_messages',
    'ownership_transfers', 'credit_ledger', 'recurrente_webhook_events',
    'products', 'orders', 'order_items', 'shipments',
    'cap_groups', 'courses', 'lessons', 'course_enrollments', 'diplomas',
    'post_categories', 'posts', 'featured_slots', 'user_events',
    'leads', 'commissions', 'enterprise_tenants', 'cultural_archive_ia',
    'pre_registrations', 'admin_notifications', 'email_queue', 'menu_telemetry', 'audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- Lectura pública de catálogos abiertos
CREATE POLICY "public_read_locations" ON public.locations FOR SELECT USING (true);
CREATE POLICY "admin_write_locations" ON public.locations FOR ALL USING (public.is_admin());

CREATE POLICY "public_read_technique_codes" ON public.technique_codes FOR SELECT USING (true);
CREATE POLICY "admin_write_technique_codes" ON public.technique_codes FOR ALL USING (public.is_admin());

CREATE POLICY "public_read_profiles" ON public.profiles FOR SELECT USING (is_active = true OR id = auth.uid() OR public.is_admin());
CREATE POLICY "self_update_profiles" ON public.profiles FOR UPDATE USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "public_read_palettes" ON public.artist_palettes FOR SELECT USING (true);
CREATE POLICY "self_manage_palettes" ON public.artist_palettes FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- KYC estrictamente privado (solo dueño y admin)
CREATE POLICY "kyc_owner_or_admin_select" ON public.kyc_verifications FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "kyc_owner_insert_update" ON public.kyc_verifications FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "kyc_owner_update" ON public.kyc_verifications FOR UPDATE USING (user_id = auth.uid() OR public.is_admin());

-- Obras de arte
CREATE POLICY "artworks_public_select" ON public.artworks FOR SELECT
  USING ((status IN ('published', 'reserved', 'sold') AND deleted_at IS NULL) OR artist_id = auth.uid() OR current_owner_id = auth.uid() OR public.is_admin());
CREATE POLICY "artworks_creator_insert" ON public.artworks FOR INSERT
  WITH CHECK (artist_id = auth.uid() AND current_owner_id = auth.uid());
CREATE POLICY "artworks_owner_update" ON public.artworks FOR UPDATE
  USING (artist_id = auth.uid() OR current_owner_id = auth.uid() OR public.is_admin());

CREATE POLICY "awards_public_select" ON public.artwork_awards FOR SELECT USING (true);
CREATE POLICY "awards_artist_manage" ON public.artwork_awards FOR ALL
  USING (EXISTS (SELECT 1 FROM public.artworks a WHERE a.id = artwork_id AND a.artist_id = auth.uid()) OR public.is_admin());

-- Artesanías
CREATE POLICY "crafts_public_select" ON public.crafts FOR SELECT
  USING (status = 'published' OR artisan_id = auth.uid() OR public.is_admin());
CREATE POLICY "crafts_owner_manage" ON public.crafts FOR ALL
  USING (artisan_id = auth.uid() OR public.is_admin());

-- Reseñas
CREATE POLICY "reviews_public_select" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "reviews_auth_insert" ON public.reviews FOR INSERT WITH CHECK (reviewer_id = auth.uid());
CREATE POLICY "reviews_self_delete" ON public.reviews FOR DELETE USING (reviewer_id = auth.uid() OR public.is_admin());

-- IDAR, certificaciones y cadena de custodia (verificación pública transparente)
CREATE POLICY "idar_public_select" ON public.idar_codes FOR SELECT
  USING (lifecycle_status IN ('linked', 'active') OR assigned_artist_id = auth.uid() OR public.is_admin());
CREATE POLICY "idar_admin_manage" ON public.idar_codes FOR ALL USING (public.is_admin());

CREATE POLICY "certifications_public_select" ON public.certifications FOR SELECT USING (true);
CREATE POLICY "certifications_admin_manage" ON public.certifications FOR ALL USING (public.is_admin());

CREATE POLICY "custody_public_select" ON public.custody_chain FOR SELECT USING (true);
CREATE POLICY "custody_admin_manage" ON public.custody_chain FOR ALL USING (public.is_admin());

-- Salas de negociación y mensajes (solo vendedor, comprador y admin)
CREATE POLICY "deal_rooms_parties_select" ON public.deal_rooms FOR SELECT
  USING (seller_id = auth.uid() OR buyer_id = auth.uid() OR public.is_admin());
CREATE POLICY "deal_rooms_buyer_insert" ON public.deal_rooms FOR INSERT
  WITH CHECK (buyer_id = auth.uid());
CREATE POLICY "deal_rooms_parties_update" ON public.deal_rooms FOR UPDATE
  USING (seller_id = auth.uid() OR buyer_id = auth.uid() OR public.is_admin());

CREATE POLICY "deal_messages_parties_select" ON public.deal_messages FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.deal_rooms r WHERE r.id = deal_room_id AND (r.seller_id = auth.uid() OR r.buyer_id = auth.uid())) OR public.is_admin());
CREATE POLICY "deal_messages_parties_insert" ON public.deal_messages FOR INSERT
  WITH CHECK (sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.deal_rooms r WHERE r.id = deal_room_id AND (r.seller_id = auth.uid() OR r.buyer_id = auth.uid())));

-- Transferencias de propiedad
CREATE POLICY "transfers_parties_select" ON public.ownership_transfers FOR SELECT
  USING (seller_id = auth.uid() OR buyer_id = auth.uid() OR public.is_admin());
CREATE POLICY "transfers_seller_insert" ON public.ownership_transfers FOR INSERT
  WITH CHECK (seller_id = auth.uid() OR public.is_admin());
CREATE POLICY "transfers_parties_update" ON public.ownership_transfers FOR UPDATE
  USING (seller_id = auth.uid() OR buyer_id = auth.uid() OR public.is_admin());

-- Libro mayor de créditos (solo lectura propia; escrituras vía RPC SECURITY DEFINER)
CREATE POLICY "credit_ledger_self_select" ON public.credit_ledger FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "webhooks_admin_only" ON public.recurrente_webhook_events FOR ALL USING (public.is_admin());

-- Tienda propia, órdenes y envíos
CREATE POLICY "products_public_select" ON public.products FOR SELECT USING (status = 'active' OR public.is_admin());
CREATE POLICY "products_admin_manage" ON public.products FOR ALL USING (public.is_admin());

CREATE POLICY "orders_owner_select" ON public.orders FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "orders_owner_insert" ON public.orders FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "orders_admin_manage" ON public.orders FOR UPDATE USING (public.is_admin());

CREATE POLICY "order_items_owner_select" ON public.order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()) OR public.is_admin());
CREATE POLICY "order_items_admin_manage" ON public.order_items FOR ALL USING (public.is_admin());

CREATE POLICY "shipments_owner_select" ON public.shipments FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()) OR public.is_admin());
CREATE POLICY "shipments_admin_manage" ON public.shipments FOR ALL USING (public.is_admin());

-- Academy
CREATE POLICY "cap_public_select" ON public.cap_groups FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "cap_admin_manage" ON public.cap_groups FOR ALL USING (public.is_admin());

CREATE POLICY "courses_public_select" ON public.courses FOR SELECT USING (is_published = true OR instructor_id = auth.uid() OR public.is_admin());
CREATE POLICY "courses_admin_manage" ON public.courses FOR ALL USING (instructor_id = auth.uid() OR public.is_admin());

CREATE POLICY "lessons_enrolled_or_preview" ON public.lessons FOR SELECT
  USING (
    is_free_preview = true
    OR EXISTS (SELECT 1 FROM public.course_enrollments e WHERE e.course_id = course_id AND e.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.instructor_id = auth.uid())
    OR public.is_admin()
  );
CREATE POLICY "lessons_admin_manage" ON public.lessons FOR ALL USING (public.is_admin());

CREATE POLICY "enrollments_self_select" ON public.course_enrollments FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "enrollments_admin_manage" ON public.course_enrollments FOR ALL USING (public.is_admin());

CREATE POLICY "diplomas_public_verify" ON public.diplomas FOR SELECT USING (true);
CREATE POLICY "diplomas_admin_manage" ON public.diplomas FOR ALL USING (public.is_admin());

-- Blog, portadas y eventos
CREATE POLICY "post_categories_public_select" ON public.post_categories FOR SELECT USING (true);
CREATE POLICY "post_categories_admin_manage" ON public.post_categories FOR ALL USING (public.is_admin());

CREATE POLICY "posts_public_select" ON public.posts FOR SELECT USING (is_published = true OR author_id = auth.uid() OR public.is_admin());
CREATE POLICY "posts_admin_manage" ON public.posts FOR ALL USING (public.is_admin());

CREATE POLICY "featured_slots_public_select" ON public.featured_slots FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "featured_slots_admin_manage" ON public.featured_slots FOR ALL USING (public.is_admin());

CREATE POLICY "user_events_self_manage" ON public.user_events FOR ALL USING (user_id = auth.uid() OR public.is_admin());

-- Operación B2B, repositorio y administración
CREATE POLICY "leads_public_insert" ON public.leads FOR INSERT WITH CHECK (true);
CREATE POLICY "leads_admin_select" ON public.leads FOR SELECT USING (public.is_admin());
CREATE POLICY "leads_admin_update" ON public.leads FOR UPDATE USING (public.is_admin());

CREATE POLICY "commissions_parties_select" ON public.commissions FOR SELECT
  USING (buyer_id = auth.uid() OR artist_id = auth.uid() OR public.is_admin());
CREATE POLICY "commissions_auth_insert" ON public.commissions FOR INSERT WITH CHECK (buyer_id = auth.uid() OR public.is_admin());
CREATE POLICY "commissions_admin_update" ON public.commissions FOR UPDATE USING (public.is_admin());

CREATE POLICY "tenants_public_active" ON public.enterprise_tenants FOR SELECT USING (is_active = true OR owner_id = auth.uid() OR public.is_admin());
CREATE POLICY "tenants_admin_manage" ON public.enterprise_tenants FOR ALL USING (public.is_admin());

CREATE POLICY "archive_public_select" ON public.cultural_archive_ia FOR SELECT USING (is_verified = true OR public.is_admin());
CREATE POLICY "archive_admin_manage" ON public.cultural_archive_ia FOR ALL USING (public.is_admin());

CREATE POLICY "prereg_public_insert" ON public.pre_registrations FOR INSERT WITH CHECK (true);
CREATE POLICY "prereg_admin_manage" ON public.pre_registrations FOR SELECT USING (public.is_admin());
CREATE POLICY "prereg_admin_update" ON public.pre_registrations FOR UPDATE USING (public.is_admin());

CREATE POLICY "admin_notifications_only" ON public.admin_notifications FOR ALL USING (public.is_admin());
CREATE POLICY "email_queue_admin_only" ON public.email_queue FOR ALL USING (public.is_admin());
CREATE POLICY "audit_logs_admin_only" ON public.audit_logs FOR ALL USING (public.is_admin());
CREATE POLICY "menu_telemetry_insert_any" ON public.menu_telemetry FOR INSERT WITH CHECK (true);
CREATE POLICY "menu_telemetry_admin_select" ON public.menu_telemetry FOR SELECT USING (public.is_admin());

-- ============================================================================
-- 13. SEMILLA INICIAL (UBICACIONES DE GUATEMALA, CATEGORÍAS DE BLOG Y TÉCNICAS)
-- ============================================================================

INSERT INTO public.post_categories (name, slug) VALUES
  ('Arte', 'arte'),
  ('Artesanías', 'artesanias'),
  ('Proyectos', 'proyectos'),
  ('Academy', 'academy'),
  ('Cultura', 'cultura'),
  ('Noticias', 'noticias')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.technique_codes (code, category, name, requires_physical_shipping) VALUES
  ('OIL-CAN', 'Pintura', 'Óleo sobre lienzo', true),
  ('ACR-CAN', 'Pintura', 'Acrílico sobre lienzo', true),
  ('LIN-PRT', 'Grabado', 'Linograbado', true),
  ('WTR-PAP', 'Pintura', 'Acuarela sobre papel', true),
  ('MIX-MED', 'Mixta', 'Técnica mixta', true),
  ('MUR-EXT', 'Muralismo', 'Mural exterior/interior', false),
  ('TEX-ART', 'Artesanía', 'Textil tradicional', true),
  ('CER-ART', 'Artesanía', 'Cerámica artesanal', true),
  ('DIG-ART', 'Digital', 'Arte digital', false)
ON CONFLICT (code) DO NOTHING;

-- Árbol inicial de ubicaciones (Guatemala -> Alta Verapaz -> Municipios clave)
DO $$
DECLARE
  v_gt uuid;
  v_av uuid;
  v_gt_dep uuid;
  v_sac uuid;
  v_xela uuid;
BEGIN
  INSERT INTO public.locations (name, slug, type) VALUES ('Guatemala', 'guatemala', 'country') RETURNING id INTO v_gt;

  INSERT INTO public.locations (name, slug, type, parent_id) VALUES ('Alta Verapaz', 'alta-verapaz', 'state', v_gt) RETURNING id INTO v_av;
  INSERT INTO public.locations (name, slug, type, parent_id) VALUES ('Guatemala (Depto.)', 'guatemala-depto', 'state', v_gt) RETURNING id INTO v_gt_dep;
  INSERT INTO public.locations (name, slug, type, parent_id) VALUES ('Sacatepéquez', 'sacatepequez', 'state', v_gt) RETURNING id INTO v_sac;
  INSERT INTO public.locations (name, slug, type, parent_id) VALUES ('Quetzaltenango', 'quetzaltenango', 'state', v_gt) RETURNING id INTO v_xela;

  INSERT INTO public.locations (name, slug, type, parent_id) VALUES
    ('Cobán', 'coban', 'region', v_av),
    ('San Pedro Carchá', 'san-pedro-carcha', 'region', v_av),
    ('San Cristóbal Verapaz', 'san-cristobal-verapaz', 'region', v_av),
    ('Santa Cruz Verapaz', 'santa-cruz-verapaz', 'region', v_av),
    ('Tactic', 'tactic', 'region', v_av),
    ('Ciudad de Guatemala', 'ciudad-de-guatemala', 'region', v_gt_dep),
    ('Antigua Guatemala', 'antigua-guatemala', 'region', v_sac),
    ('Quetzaltenango (Xela)', 'xela', 'region', v_xela);
END $$;

COMMIT;

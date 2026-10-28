// src/types/database.ts
import { z } from 'zod';

export type UserRole = 'admin' | 'artist' | 'artisan' | 'buyer';

export type SpecialBadge =
  | 'founder'
  | 'honorary'
  | 'artiumista'
  | 'exclusive'
  | 'official';

export type ClientProfileType =
  | 'empresa_b2b'
  | 'familia_academia'
  | 'coleccionista'
  | 'artista'
  | 'otro';

export type ArtworkStatus = 'available' | 'reserved' | 'sold' | 'archived';

// Validaciones oficiales para Guatemala (CUI/DPI de 13 dígitos exactos y NIT SAT)
export const GUATEMALA_CUI_REGEX = /^\d{13}$/;
export const GUATEMALA_NIT_REGEX = /^[0-9]+(-?[0-9kK])?$|^CF$/i;

export const GuatemalaIdentitySchema = z.object({
  cui: z
    .string()
    .regex(GUATEMALA_CUI_REGEX, 'El CUI/DPI debe tener exactamente 13 dígitos numéricos.'),
  nit: z
    .string()
    .regex(GUATEMALA_NIT_REGEX, 'Ingresa un NIT válido (ej. 1234567-8 o CF).'),
});

// Interfaces de las Tablas Principales en Supabase
export interface Profile {
  id: string;
  full_name: string | null;
  display_name: string | null;
  role: UserRole;
  artist_code: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  cover_position_y: number;
  bio: string | null;
  special_badges: SpecialBadge[];
  is_platform_featured: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface TechniqueCode {
  code: string;
  name: string;
  category: string;
  requires_physical_shipping: boolean;
  created_at: string;
}

export interface Artwork {
  id: string;
  artist_id: string;
  title: string;
  description: string | null;
  technique_code: string | null;
  idar_code: string | null;
  artist_net_price_gtq: number;
  public_price_gtq: number;
  width_cm: number | null;
  height_cm: number | null;
  depth_cm: number | null;
  image_url: string;
  audio_statement_url: string | null;
  status: ArtworkStatus;
  is_featured: boolean;
  is_resale: boolean;
  deleted_at: string | null;
  created_at: string;
}

export interface EnterpriseTenant {
  id: string;
  slug: string;
  company_name: string;
  plan_tier: 'basic' | 'standard' | 'premium';
  monthly_fee_gtq: number;
  owner_id: string | null;
  theme_config: Record<string, string | number | boolean>;
  modules_enabled: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CulturalArchiveItem {
  id: string;
  ia_identifier: string;
  title: string;
  description: string | null;
  language: 'es' | 'kek' | 'en' | 'multi';
  media_type: 'audio' | 'video' | 'text' | 'image' | '3d';
  file_url: string;
  thumbnail_url: string | null;
  author_name: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface MenuTelemetry {
  id: string;
  route_path: string;
  block_category: string;
  visitor_role: string;
  click_count: number;
  last_clicked_at: string;
}

export interface Lead {
  id?: string;
  full_name: string;
  whatsapp: string;
  email?: string | null;
  client_profile: ClientProfileType;
  source_module: string;
  payload_summary: Record<string, string | number | boolean | null>;
  estimated_value_gtq: number;
  status?: 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
  created_at?: string;
}

// ============================================================================
// REGLAS FINANCIERAS INAMOVIBLES DE ARTIUMLABS (SAT 5% PEQUEÑO CONTRIBUYENTE)
// ============================================================================

/**
 * Modalidad B: ArtiumLabs factura el 100% de la obra.
 * Fórmula oficial: Math.ceil((PrecioArtista * 1.05 * 1.30) + 40)
 */
export function calculatePublicArtworkPrice(artistNetPriceGtq: number): number {
  if (artistNetPriceGtq <= 0) return 0;
  return Math.ceil(artistNetPriceGtq * 1.05 * 1.3 + 40);
}

/**
 * Matriz de Costos de Muralismo B2B auditada (El Peñascal 40.04 m²).
 * Divide el subtotal entre 0.95 para cubrir siempre el 5% de impuesto FEL SAT.
 */
export type MuralTier = 'basico' | 'intermedio' | 'realista' | 'hiperrealista';

export const MURAL_RATES_PER_M2: Record<MuralTier, number> = {
  basico: 400,
  intermedio: 750,
  realista: 1200,
  hiperrealista: 2200,
};

export function calculateMuralQuoteGtq(params: {
  areaM2: number;
  tier: MuralTier;
  daysOut: number;
  artistsCount: number;
}): {
  laborAndMaterialsGtq: number;
  perDiemGtq: number;
  subtotalGtq: number;
  satTaxGtq: number;
  totalInvoiceGtq: number;
  maxCrewPayrollBudgetGtq: number;
} {
  const ratePerM2 = MURAL_RATES_PER_M2[params.tier];
  const laborAndMaterialsGtq = params.areaM2 * ratePerM2;
  const perDiemGtq = params.daysOut * params.artistsCount * 145; // Q145/día/artista
  const subtotalGtq = laborAndMaterialsGtq + perDiemGtq;
  const totalInvoiceGtq = Math.ceil(subtotalGtq / 0.95);
  const satTaxGtq = totalInvoiceGtq - subtotalGtq;
  // Tope presupuestario estricto del 75% sobre mano de obra (pagada a Q80/h)
  const maxCrewPayrollBudgetGtq = Math.floor(laborAndMaterialsGtq * 0.75);

  return {
    laborAndMaterialsGtq,
    perDiemGtq,
    subtotalGtq,
    satTaxGtq,
    totalInvoiceGtq,
    maxCrewPayrollBudgetGtq,
  };
}
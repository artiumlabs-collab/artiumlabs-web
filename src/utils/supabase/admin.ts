// src/utils/supabase/admin.ts
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export function createAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error(
      'ALERTA DE SEGURIDAD ARTIUMLABS: createAdminClient() jamás puede ejecutarse en el navegador.'
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en las variables de entorno del servidor.');
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Genera una Signed URL temporal de exactamente 60 segundos para visualizar DPI o RENAS
 * alojados en el bucket privado 'kyc-documents'.
 */
export async function getKycSignedUrl(filePath: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from('kyc-documents')
    .createSignedUrl(filePath, 60);

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}
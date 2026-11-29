import 'server-only';

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

function getSupabaseAdminEnv(): { url: string; serviceRoleKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw new Error("Falta la variable de entorno NEXT_PUBLIC_SUPABASE_URL");
  }

  if (!serviceRoleKey) {
    throw new Error("Falta la variable de entorno SUPABASE_SERVICE_ROLE_KEY");
  }

  return { url, serviceRoleKey };
}

/**
 * Crea un cliente administrador de Supabase con `service_role` (bypass de RLS).
 *
 * Uso exclusivo en servidor (Route Handlers y Server Actions). La lectura de
 * variables de entorno es lazy en runtime para no requerir `SUPABASE_SERVICE_ROLE_KEY`
 * durante `next build`.
 */
export function createAdminClient() {
  const { url, serviceRoleKey } = getSupabaseAdminEnv();

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

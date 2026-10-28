// src/app/api/webhooks/n8n-lead/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';

const LeadPayloadSchema = z.object({
  full_name: z.string().min(2, 'Ingresa tu nombre completo.'),
  whatsapp: z.string().min(8, 'Ingresa un número de WhatsApp válido (mínimo 8 dígitos).'),
  email: z.string().email('Correo inválido.').optional().or(z.literal('')),
  client_profile: z.enum([
    'empresa_b2b',
    'familia_academia',
    'coleccionista',
    'artista',
    'otro',
  ]),
  source_module: z.string().min(1),
  estimated_value_gtq: z.number().nonnegative().default(0),
  payload_summary: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
    .default({}),
});

const TelemetryPayloadSchema = z.object({
  type: z.literal('telemetry'),
  route_path: z.string().min(1),
  block_category: z.string().min(1),
  visitor_role: z.string().default('anonymous'),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody: unknown = await request.json();

    // 1. Verificar si es un evento de telemetría del Menú Adaptativo
    const telemetryCheck = TelemetryPayloadSchema.safeParse(rawBody);
    if (telemetryCheck.success) {
      const { route_path, block_category, visitor_role } = telemetryCheck.data;

      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
          ? createAdminClient()
          : await createClient();

        const { data: existing } = await supabase
          .from('menu_telemetry')
          .select('id, click_count')
          .eq('route_path', route_path)
          .eq('visitor_role', visitor_role)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('menu_telemetry')
            .update({
              click_count: Number(existing.click_count ?? 1) + 1,
              last_clicked_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
        } else {
          await supabase.from('menu_telemetry').insert({
            route_path,
            block_category,
            visitor_role,
            click_count: 1,
          });
        }
      }

      return NextResponse.json({ ok: true, mode: 'telemetry' });
    }

    // 2. Validar y guardar Prospecto Comercial (Lead) en public.leads
    const parsedLead = LeadPayloadSchema.safeParse(rawBody);
    if (!parsedLead.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsedLead.error.issues[0]?.message ?? 'Datos de prospecto incompletos.',
        },
        { status: 400 }
      );
    }

    const leadData = parsedLead.data;

    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createAdminClient()
        : await createClient();

      await supabase.from('leads').insert({
        full_name: leadData.full_name,
        whatsapp: leadData.whatsapp,
        email: leadData.email || null,
        client_profile: leadData.client_profile,
        source_module: leadData.source_module,
        payload_summary: leadData.payload_summary,
        estimated_value_gtq: leadData.estimated_value_gtq,
        status: 'new',
      });
    }

    // 3. Reenviar opcionalmente al Webhook de automatización n8n si está configurado
    const n8nWebhookUrl = process.env.N8N_LEAD_WEBHOOK_URL;
    if (n8nWebhookUrl && !n8nWebhookUrl.includes('placeholder')) {
      try {
        await fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...leadData,
            origin: 'www.artiumlabs.lat',
            timestamp: new Date().toISOString(),
          }),
        });
      } catch {
        // Silencioso para no bloquear la experiencia del cliente si n8n está apagado
      }
    }

    return NextResponse.json({
      ok: true,
      message: 'Prospecto registrado correctamente en ArtiumLabs Studio.',
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Error procesando la solicitud en el servidor.' },
      { status: 500 }
    );
  }
}
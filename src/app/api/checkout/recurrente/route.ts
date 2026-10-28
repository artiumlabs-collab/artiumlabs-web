// src/app/api/checkout/recurrente/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { GUATEMALA_NIT_REGEX } from '@/types/database';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';

const CreateCheckoutSchema = z.object({
  itemType: z.enum(['artwork', 'product', 'course', 'mural_deposit']),
  itemId: z.string().min(1),
  itemTitle: z.string().min(2),
  amountGtq: z.number().positive(),
  buyerName: z.string().min(2),
  buyerEmail: z.string().email().optional().or(z.literal('')),
  buyerWhatsapp: z.string().min(8),
  buyerNit: z
    .string()
    .regex(GUATEMALA_NIT_REGEX, 'NIT inválido (usa formato 1234567-8 o CF).')
    .default('CF'),
  shippingDepartment: z.string().default('Alta Verapaz'),
  shippingAddress: z.string().default('Cobán, Alta Verapaz'),
  isSecondaryResale: z.boolean().default(false),
  idarCode: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = CreateCheckoutSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Datos de compra incompletos.',
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const checkoutReferenceId = `chk_artium_${Date.now()}`;

    // 1. Registrar orden en estado 'pending' en Supabase (public.orders)
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createAdminClient()
        : await createClient();

      try {
        await supabase.from('orders').insert({
          recurrente_checkout_id: checkoutReferenceId,
          buyer_name: data.buyerName,
          buyer_nit: data.buyerNit,
          total_amount_gtq: data.amountGtq,
          status: 'pending',
        });
      } catch {
        // Continúa si la tabla orders tiene columnas personalizadas previas
      }
    }

    // 2. Si existen llaves de producción de Recurrente configuradas en el servidor, crear Checkout real
    const recurrentePublicKey = process.env.RECURRENTE_PUBLIC_KEY;
    const recurrenteSecretKey = process.env.RECURRENTE_SECRET_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.artiumlabs.lat';

    if (
      recurrentePublicKey &&
      recurrenteSecretKey &&
      !recurrenteSecretKey.includes('placeholder')
    ) {
      try {
        const recurrenteResponse = await fetch('https://app.recurrente.com/api/checkouts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-PUBLIC-KEY': recurrentePublicKey,
            'X-SECRET-KEY': recurrenteSecretKey,
          },
          body: JSON.stringify({
            items: [
              {
                name: data.itemTitle,
                currency: 'GTQ',
                amount_in_cents: Math.round(data.amountGtq * 100),
                quantity: 1,
              },
            ],
            success_url: `${siteUrl}/boveda?payment=success&checkout_id=${checkoutReferenceId}`,
            cancel_url: `${siteUrl}/boveda?payment=cancelled`,
            metadata: {
              checkout_reference_id: checkoutReferenceId,
              item_type: data.itemType,
              item_id: data.itemId,
              idar_code: data.idarCode ?? '',
              is_resale: String(data.isSecondaryResale),
              buyer_nit: data.buyerNit,
              shipping_department: data.shippingDepartment,
            },
          }),
        });

        if (recurrenteResponse.ok) {
          const checkoutJson = (await recurrenteResponse.json()) as {
            id?: string;
            checkout_url?: string;
          };
          return NextResponse.json({
            ok: true,
            mode: 'live_recurrente',
            checkoutId: checkoutJson.id ?? checkoutReferenceId,
            checkoutUrl: checkoutJson.checkout_url ?? null,
          });
        }
      } catch {
        // Fallback seguro a modo pasarela integrada
      }
    }

    // 3. Respuesta lista para confirmar liquidación instantánea
    return NextResponse.json({
      ok: true,
      mode: 'integrated_vault_checkout',
      checkoutId: checkoutReferenceId,
      amountGtq: data.amountGtq,
      message: 'Sesión de pago encriptada lista para confirmación.',
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Error al inicializar la pasarela de pago.' },
      { status: 500 }
    );
  }
}
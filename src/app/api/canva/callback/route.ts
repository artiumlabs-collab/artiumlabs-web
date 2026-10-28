// src/app/api/canva/callback/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get('code');
  const errorParam = request.nextUrl.searchParams.get('error');

  if (errorParam) {
    return NextResponse.redirect(
      `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
        `Canva reportó: ${errorParam}`
      )}`
    );
  }

  const cookieStore = await cookies();
  const codeVerifier = cookieStore.get('canva_code_verifier')?.value;
  const clientId = process.env.CANVA_CLIENT_ID;
  const clientSecret = process.env.CANVA_CLIENT_SECRET;

  if (!code || !codeVerifier || !clientId || !clientSecret) {
    return NextResponse.redirect(
      `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
        'Faltan parámetros de verificación OAuth o llaves CANVA_CLIENT_ID / CANVA_CLIENT_SECRET en Vercel.'
      )}`
    );
  }

  const redirectUri = `${origin}/api/canva/callback`;
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  try {
    const bodyParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
      code,
      redirect_uri: redirectUri,
    });

    const tokenRes = await fetch('https://api.canva.com/rest/v1/oauth/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: bodyParams.toString(),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(
        `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
          tokenData.error_description ?? 'No se pudo obtener el token de Canva.'
        )}`
      );
    }

    cookieStore.set('canva_access_token', tokenData.access_token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: tokenData.expires_in ?? 14400,
    });

    if (tokenData.refresh_token) {
      cookieStore.set('canva_refresh_token', tokenData.refresh_token, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return NextResponse.redirect(`${origin}/herramientas/canva-ai?connected=1`);
  } catch {
    return NextResponse.redirect(
      `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
        'Error de red al intercambiar el token con Canva.'
      )}`
    );
  }
}
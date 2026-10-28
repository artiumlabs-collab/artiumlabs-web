// src/app/api/canva/auth/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';

function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function GET(request: NextRequest) {
  const clientId = process.env.CANVA_CLIENT_ID;
  const origin = request.nextUrl.origin;

  if (!clientId) {
    return NextResponse.redirect(
      `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
        'Falta agregar CANVA_CLIENT_ID en las Environment Variables de Vercel.'
      )}`
    );
  }

  // Generar PKCE code_verifier y code_challenge (S256) exigido por Canva
  const codeVerifier = base64UrlEncode(crypto.randomBytes(48));
  const codeChallenge = base64UrlEncode(
    crypto.createHash('sha256').update(codeVerifier).digest()
  );
  const state = base64UrlEncode(crypto.randomBytes(16));

  const redirectUri = `${origin}/api/canva/callback`;

  const cookieStore = await cookies();
  cookieStore.set('canva_code_verifier', codeVerifier, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  cookieStore.set('canva_oauth_state', state, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });

  const scopes = [
    'design:content:read',
    'design:content:write',
    'design:meta:read',
    'asset:read',
    'asset:write',
    'profile:read',
  ].join(' ');

  const canvaAuthUrl = new URL('https://www.canva.com/api/oauth/authorize');
  canvaAuthUrl.searchParams.set('code_challenge_method', 's256');
  canvaAuthUrl.searchParams.set('response_type', 'code');
  canvaAuthUrl.searchParams.set('client_id', clientId);
  canvaAuthUrl.searchParams.set('redirect_uri', redirectUri);
  canvaAuthUrl.searchParams.set('scope', scopes);
  canvaAuthUrl.searchParams.set('code_challenge', codeChallenge);
  canvaAuthUrl.searchParams.set('state', state);

  return NextResponse.redirect(canvaAuthUrl.toString());
}
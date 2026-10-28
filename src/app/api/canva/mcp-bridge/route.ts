// src/app/api/canva/mcp-bridge/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';

interface UploadedContextDoc {
  name: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
}

interface SlideItem {
  slideNumber: number;
  title: string;
  subtitle: string;
  bulletPoints: string[];
  visualDirection: string;
  speakerNotes: string;
}

interface GeneratedPresentationPayload {
  presentationTitle: string;
  slides: SlideItem[];
}

interface GeminiCandidateResponse {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
  error?: { message?: string };
}

function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// ============================================================================
// GET: 1) Estado del Puente | 2) Inicio OAuth Canva | 3) Callback OAuth Canva
// ============================================================================
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const action = request.nextUrl.searchParams.get('action');
  const oauthCode = request.nextUrl.searchParams.get('code');
  const oauthError = request.nextUrl.searchParams.get('error');

  const cookieStore = await cookies();

  // CASO A: Si Canva nos regresa con un error de OAuth
  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
        `Canva reportó: ${oauthError}`
      )}`
    );
  }

  // CASO B: Si el usuario hizo clic en "Autorizar Mi Cuenta de Canva" (?action=auth)
  if (action === 'auth') {
    const clientId =
      request.nextUrl.searchParams.get('client_id')?.trim() ||
      process.env.CANVA_CLIENT_ID ||
      '';
    const clientSecret =
      request.nextUrl.searchParams.get('client_secret')?.trim() ||
      process.env.CANVA_CLIENT_SECRET ||
      '';

    if (!clientId) {
      return NextResponse.redirect(
        `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
          'Primero pega tu CANVA_CLIENT_ID en la Bóveda de Claves a la derecha.'
        )}`
      );
    }

    const codeVerifier = base64UrlEncode(crypto.randomBytes(48));
    const codeChallenge = base64UrlEncode(
      crypto.createHash('sha256').update(codeVerifier).digest()
    );
    const state = base64UrlEncode(crypto.randomBytes(16));
    const redirectUri = `${origin}/api/canva/mcp-bridge`;

    cookieStore.set('canva_code_verifier', codeVerifier, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
    cookieStore.set('canva_temp_client_id', clientId, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
    if (clientSecret) {
      cookieStore.set('canva_temp_client_secret', clientSecret, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 600,
      });
    }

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

  // CASO C: Si Canva redirige de vuelta con ?code=... (Callback OAuth unificado)
  if (oauthCode) {
    const codeVerifier = cookieStore.get('canva_code_verifier')?.value;
    const clientId =
      cookieStore.get('canva_temp_client_id')?.value ||
      process.env.CANVA_CLIENT_ID ||
      '';
    const clientSecret =
      cookieStore.get('canva_temp_client_secret')?.value ||
      process.env.CANVA_CLIENT_SECRET ||
      '';

    if (!codeVerifier || !clientId || !clientSecret) {
      return NextResponse.redirect(
        `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
          'Faltó el Client Secret o expiró la sesión de autorización. Intenta de nuevo.'
        )}`
      );
    }

    const redirectUri = `${origin}/api/canva/mcp-bridge`;
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    try {
      const bodyParams = new URLSearchParams({
        grant_type: 'authorization_code',
        code_verifier: codeVerifier,
        code: oauthCode,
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

      return NextResponse.redirect(`${origin}/herramientas/canva-ai?connected=1`);
    } catch {
      return NextResponse.redirect(
        `${origin}/herramientas/canva-ai?error=${encodeURIComponent(
          'Error de red al validar el código con Canva.'
        )}`
      );
    }
  }

  // CASO D: Consulta normal de estado
  const hasCanvaToken = Boolean(cookieStore.get('canva_access_token')?.value);
  return NextResponse.json({
    ok: true,
    status: {
      geminiKey1Configured: Boolean(process.env.GEMINI_API_KEY),
      geminiKey2Configured: Boolean(process.env.GEMINI_API_KEY_2),
      canvaClientIdConfigured: Boolean(process.env.CANVA_CLIENT_ID),
      canvaClientSecretConfigured: Boolean(process.env.CANVA_CLIENT_SECRET),
      canvaOAuthConnected: hasCanvaToken,
    },
  });
}

// ============================================================================
// POST: Lee Documentos Adjuntos (PDF/TXT/Imágenes) + Genera Diapositivas con Gemini + Crea en Canva
// ============================================================================
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      prompt?: string;
      slidesCount?: number;
      styleTone?: string;
      documents?: UploadedContextDoc[];
      customKeys?: {
        geminiKey1?: string;
        geminiKey2?: string;
        canvaClientId?: string;
        canvaClientSecret?: string;
      };
    };

    const userPrompt = body.prompt?.trim();
    const slidesCount = Math.min(15, Math.max(3, Number(body.slidesCount ?? 6)));
    const styleTone = body.styleTone ?? 'Ejecutivo B2B & Galería de Lujo';
    const uploadedDocs = body.documents ?? [];

    if (!userPrompt && uploadedDocs.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Escribe tu instrucción o sube un documento para generar la presentación.',
        },
        { status: 400 }
      );
    }

    // Prioriza las claves pegadas en pantalla o usa las de Vercel Environment Variables
    const key1 = body.customKeys?.geminiKey1?.trim() || process.env.GEMINI_API_KEY || '';
    const key2 = body.customKeys?.geminiKey2?.trim() || process.env.GEMINI_API_KEY_2 || '';

    const keys = [
      { slot: 'GEMINI_API_KEY (Clave 1)', key: key1 },
      { slot: 'GEMINI_API_KEY_2 (Clave 2 Respaldo)', key: key2 },
    ].filter((k) => Boolean(k.key));

    if (keys.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Pega tu GEMINI_API_KEY en el recuadro "Bóveda Rápida de Claves" a la derecha y presiona Guardar.',
        },
        { status: 400 }
      );
    }

    // Construir partes multimodales para Gemini (Texto + PDFs + Imágenes + Documentos de texto)
    const userParts: Record<string, unknown>[] = [];

    for (const doc of uploadedDocs) {
      if (doc.textContent) {
        userParts.push({
          text: `--- CONTENIDO DEL DOCUMENTO ADJUNTO (${doc.name}) ---\n${doc.textContent}\n--- FIN DEL DOCUMENTO ---`,
        });
      } else if (doc.base64Data && doc.mimeType) {
        userParts.push({
          inlineData: {
            mimeType: doc.mimeType,
            data: doc.base64Data,
          },
        });
      }
    }

    userParts.push({
      text: `INSTRUCCIÓN DEL USUARIO PARA LA PRESENTACIÓN:\n${
        userPrompt || 'Crea una presentación completa basada en los documentos adjuntos.'
      }\n\nAnaliza a fondo todos los documentos adjuntos (si los hay) y genera exactamente ${slidesCount} diapositivas con estilo "${styleTone}".`,
    });

    const systemPrompt = `Eres el Director Creativo y Arquitecto de Presentaciones de ArtiumLabs Studio (Cobán, Guatemala).
Analiza cuidadosamente las instrucciones del usuario y cualquier documento PDF, imagen o texto adjunto.
Responde ÚNICAMENTE con un objeto JSON válido (sin markdown \`\`\`json) con esta estructura exacta:
{
  "presentationTitle": "Título impactante de la presentación",
  "slides": [
    {
      "slideNumber": 1,
      "title": "Título de la diapositiva",
      "subtitle": "Subtítulo ejecutivo",
      "bulletPoints": ["Punto clave 1 extraído del contexto", "Punto clave 2", "Punto clave 3"],
      "visualDirection": "Sugerencia visual de composición y colores para esta diapositiva en Canva",
      "speakerNotes": "Guion breve para exponer esta diapositiva"
    }
  ]
}`;

    let usedKeySlot = '';
    let presentation: GeneratedPresentationPayload | null = null;
    let lastError = 'Error al contactar Gemini API';

    for (const item of keys) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${item.key}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: 'user',
              parts: userParts,
            },
          ],
          generationConfig: {
            temperature: 0.65,
            responseMimeType: 'application/json',
          },
        }),
      });

      const data = (await res.json()) as GeminiCandidateResponse;
      if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const rawText = data.candidates[0].content.parts[0].text.trim();
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        presentation = JSON.parse(cleaned) as GeneratedPresentationPayload;
        usedKeySlot = item.slot;
        break;
      }
      lastError = data.error?.message ?? `HTTP ${res.status}`;
    }

    if (!presentation) {
      return NextResponse.json({ ok: false, error: lastError }, { status: 500 });
    }

    // Si hay sesión OAuth de Canva activa, crear el archivo de Presentación 16:9 en Canva
    const cookieStore = await cookies();
    const canvaAccessToken = cookieStore.get('canva_access_token')?.value;

    let canvaDesign: {
      id: string;
      title: string;
      editUrl: string;
      viewUrl: string;
    } | null = null;

    let canvaMessage =
      uploadedDocs.length > 0
        ? `Gemini leyó tus ${uploadedDocs.length} documento(s) y redactó las ${presentation.slides.length} diapositivas.`
        : `Gemini redactó las ${presentation.slides.length} diapositivas.`;

    if (canvaAccessToken) {
      try {
        const canvaRes = await fetch('https://api.canva.com/rest/v1/designs', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${canvaAccessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            design_type: {
              type: 'preset',
              name: 'presentation',
            },
            title: presentation.presentationTitle,
          }),
        });

        const canvaJson = (await canvaRes.json()) as {
          design?: {
            id?: string;
            title?: string;
            urls?: { edit_url?: string; view_url?: string };
          };
        };

        if (canvaRes.ok && canvaJson.design) {
          canvaDesign = {
            id: canvaJson.design.id ?? '',
            title: canvaJson.design.title ?? presentation.presentationTitle,
            editUrl: canvaJson.design.urls?.edit_url ?? 'https://www.canva.com',
            viewUrl: canvaJson.design.urls?.view_url ?? 'https://www.canva.com',
          };
          canvaMessage =
            '¡Presentación creada directamente en tu cuenta de Canva con base en tus documentos e instrucciones!';
        }
      } catch {
        // Mantiene diapositivas generadas
      }
    }

    return NextResponse.json({
      ok: true,
      usedKeySlot,
      canvaMessage,
      canvaDesign,
      presentation,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Error al procesar la presentación.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
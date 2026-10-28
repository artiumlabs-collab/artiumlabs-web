// src/app/api/canva/mcp-bridge/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';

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

async function generateSlidesWithGeminiFailover(
  userPrompt: string,
  slidesCount: number,
  styleTone: string
): Promise<{ usedKeySlot: string; presentation: GeneratedPresentationPayload }> {
  const keys = [
    { slot: 'GEMINI_API_KEY (Clave 1)', key: process.env.GEMINI_API_KEY },
    { slot: 'GEMINI_API_KEY_2 (Clave 2)', key: process.env.GEMINI_API_KEY_2 },
  ].filter((k) => Boolean(k.key && k.key.trim() !== ''));

  if (keys.length === 0) {
    throw new Error(
      'Falta configurar GEMINI_API_KEY en Settings -> Environment Variables de Vercel.'
    );
  }

  const systemPrompt = `Eres el Director Creativo y Arquitecto de Presentaciones de ArtiumLabs Studio (Cobán, Guatemala).
El usuario te pedirá por texto crear una presentación para Canva.
Debes responder ÚNICAMENTE con un objeto JSON válido (sin bloques markdown \`\`\`json) con esta estructura exacta:
{
  "presentationTitle": "Título impactante de la presentación",
  "slides": [
    {
      "slideNumber": 1,
      "title": "Título de la diapositiva",
      "subtitle": "Subtítulo breve",
      "bulletPoints": ["Punto clave 1", "Punto clave 2", "Punto clave 3"],
      "visualDirection": "Descripción de la imagen, colores (Obsidiana, Azul Eléctrico, Naranja/Oro) y composición para esta diapositiva en Canva",
      "speakerNotes": "Guion breve para exponer esta diapositiva"
    }
  ]
}
Genera exactamente ${slidesCount} diapositivas con tono "${styleTone}".`;

  let lastError = 'Error al conectar con Google AI Studio';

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
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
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
      const parsed = JSON.parse(cleaned) as GeneratedPresentationPayload;
      return { usedKeySlot: item.slot, presentation: parsed };
    }

    lastError = data.error?.message ?? `HTTP ${res.status}`;
  }

  throw new Error(lastError);
}

export async function GET() {
  const cookieStore = await cookies();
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

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      prompt?: string;
      slidesCount?: number;
      styleTone?: string;
    };

    const userPrompt = body.prompt?.trim();
    const slidesCount = Math.min(15, Math.max(3, Number(body.slidesCount ?? 6)));
    const styleTone = body.styleTone ?? 'Ejecutivo & Curatorial de Lujo';

    if (!userPrompt) {
      return NextResponse.json(
        { ok: false, error: 'Escribe por texto de qué deseas crear tu presentación.' },
        { status: 400 }
      );
    }

    // 1. Generar todas las diapositivas con tu API Key de Gemini
    const { usedKeySlot, presentation } = await generateSlidesWithGeminiFailover(
      userPrompt,
      slidesCount,
      styleTone
    );

    // 2. Si tu cuenta de Canva está conectada por OAuth, crear el archivo de Presentación 16:9 en tu Canva
    const cookieStore = await cookies();
    const canvaAccessToken = cookieStore.get('canva_access_token')?.value;

    let canvaDesign: {
      id: string;
      title: string;
      editUrl: string;
      viewUrl: string;
    } | null = null;
    let canvaMessage =
      'Estructura generada con Gemini. Conecta tu cuenta de Canva arriba para crear el archivo directo en tu Canva.';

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
          message?: string;
        };

        if (canvaRes.ok && canvaJson.design) {
          canvaDesign = {
            id: canvaJson.design.id ?? '',
            title: canvaJson.design.title ?? presentation.presentationTitle,
            editUrl: canvaJson.design.urls?.edit_url ?? 'https://www.canva.com',
            viewUrl: canvaJson.design.urls?.view_url ?? 'https://www.canva.com',
          };
          canvaMessage =
            '¡Presentación creada directamente en tu cuenta de Canva y estructurada por Gemini AI!';
        } else {
          canvaMessage = `Diapositivas creadas por Gemini. Aviso de Canva: ${
            canvaJson.message ?? 'Verifica permisos design:content:write en Canva.'
          }`;
        }
      } catch {
        canvaMessage = 'Diapositivas listas. Error de red al contactar API de Canva.';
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
      err instanceof Error ? err.message : 'Error generando la presentación.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
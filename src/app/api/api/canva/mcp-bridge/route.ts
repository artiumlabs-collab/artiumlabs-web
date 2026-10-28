// src/app/api/canva/mcp-bridge/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';

interface GeminiFunctionCall {
  name: string;
  args: Record<string, string | number | undefined>;
}

interface GeminiPart {
  text?: string;
  functionCall?: GeminiFunctionCall;
}

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: GeminiPart[];
    };
  }[];
  error?: { message?: string };
}

// Declaración de las herramientas del MCP de Canva para que Gemini las invoque automáticamente
const CANVA_MCP_TOOLS_FOR_GEMINI = [
  {
    functionDeclarations: [
      {
        name: 'canva_create_design',
        description:
          'Crea un nuevo diseño en Canva (presentación, documento, póster o post de redes sociales) con un título específico.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: {
              type: 'STRING',
              description: 'Título del diseño a crear en Canva.',
            },
            design_type: {
              type: 'STRING',
              description:
                'Tipo de formato en Canva: presentation, doc, whiteboard, poster.',
            },
          },
          required: ['title', 'design_type'],
        },
      },
      {
        name: 'canva_list_designs',
        description:
          'Busca y lista los diseños existentes en la cuenta de Canva del usuario.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: {
              type: 'STRING',
              description: 'Palabra clave opcional para buscar diseños en Canva.',
            },
          },
        },
      },
      {
        name: 'canva_get_profile',
        description: 'Obtiene el perfil y estado de la cuenta conectada en Canva.',
        parameters: {
          type: 'OBJECT',
          properties: {},
        },
      },
    ],
  },
];

async function callGeminiWithFailover(prompt: string): Promise<{
  usedKeySlot: string;
  response: GeminiResponse;
}> {
  const keys = [
    { slot: 'GEMINI_API_KEY (Principal)', key: process.env.GEMINI_API_KEY },
    { slot: 'GEMINI_API_KEY_2 (Respaldo)', key: process.env.GEMINI_API_KEY_2 },
  ].filter((k) => Boolean(k.key && k.key.trim() !== ''));

  if (keys.length === 0) {
    throw new Error(
      'No se encontró GEMINI_API_KEY ni GEMINI_API_KEY_2 en las variables de entorno de Vercel.'
    );
  }

  let lastError = 'Error desconocido en Gemini API';

  for (const item of keys) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${item.key}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: 'Eres el Orquestador Creativo de ArtiumLabs Studio conectado al servidor MCP de Canva. Si el usuario pide crear un diseño, presentación, catálogo, póster o certificado en Canva, invoca la herramienta canva_create_design. Si pide buscar o ver sus diseños de Canva, invoca canva_list_designs. Si pide verificar su perfil de Canva, invoca canva_get_profile.',
            },
          ],
        },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        tools: CANVA_MCP_TOOLS_FOR_GEMINI,
      }),
    });

    const data = (await res.json()) as GeminiResponse;
    if (res.ok && data.candidates) {
      return { usedKeySlot: item.slot, response: data };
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
    const body = (await request.json()) as { prompt?: string };
    const userPrompt = body.prompt?.trim();

    if (!userPrompt) {
      return NextResponse.json(
        { ok: false, error: 'Escribe una instrucción para Gemini + Canva MCP.' },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const canvaAccessToken = cookieStore.get('canva_access_token')?.value;

    // 1. Consultar a Gemini (con rotación automática entre GEMINI_API_KEY y GEMINI_API_KEY_2)
    const { usedKeySlot, response } = await callGeminiWithFailover(userPrompt);
    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const functionCallPart = parts.find((p) => Boolean(p.functionCall));
    const textPart = parts.find((p) => Boolean(p.text))?.text ?? '';

    // 2. Si Gemini decidió ejecutar una herramienta del MCP de Canva:
    if (functionCallPart?.functionCall) {
      const fn = functionCallPart.functionCall;

      if (!canvaAccessToken) {
        return NextResponse.json({
          ok: true,
          usedKeySlot,
          mcpToolTriggered: fn.name,
          mcpArgs: fn.args,
          requiresCanvaOAuth: true,
          assistantReply: `Gemini seleccionó la herramienta MCP "${fn.name}" con los parámetros ${JSON.stringify(
            fn.args
          )}. Haz clic en el botón "Conectar Mi Cuenta de Canva" arriba para autorizar la ejecución directa en tu Canva.`,
        });
      }

      // Ejecutar acción real en la API de Canva con el token OAuth activo
      if (fn.name === 'canva_create_design') {
        const title = String(fn.args.title ?? 'Diseño ArtiumLabs Studio');
        const rawType = String(fn.args.design_type ?? 'presentation').toLowerCase();
        const presetName =
          rawType === 'doc' || rawType === 'whiteboard' ? rawType : 'presentation';

        const canvaRes = await fetch('https://api.canva.com/rest/v1/designs', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${canvaAccessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            design_type: {
              type: 'preset',
              name: presetName,
            },
            title,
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
          return NextResponse.json({
            ok: true,
            usedKeySlot,
            mcpToolTriggered: fn.name,
            canvaDesign: {
              id: canvaJson.design.id ?? '',
              title: canvaJson.design.title ?? title,
              editUrl: canvaJson.design.urls?.edit_url ?? 'https://www.canva.com',
              viewUrl: canvaJson.design.urls?.view_url ?? 'https://www.canva.com',
            },
            assistantReply: `¡Diseño "${title}" creado directamente en tu cuenta de Canva mediante el puente Gemini + Canva MCP!`,
          });
        }

        return NextResponse.json({
          ok: true,
          usedKeySlot,
          mcpToolTriggered: fn.name,
          assistantReply: `Gemini invocó canva_create_design ("${title}"), pero Canva respondió: ${
            canvaJson.message ?? canvaRes.statusText
          }`,
        });
      }

      if (fn.name === 'canva_list_designs') {
        const query = fn.args.query ? `?query=${encodeURIComponent(String(fn.args.query))}` : '';
        const listRes = await fetch(`https://api.canva.com/rest/v1/designs${query}`, {
          headers: {
            Authorization: `Bearer ${canvaAccessToken}`,
          },
        });

        const listJson = (await listRes.json()) as {
          items?: {
            id: string;
            title?: string;
            urls?: { edit_url?: string };
          }[];
        };

        return NextResponse.json({
          ok: true,
          usedKeySlot,
          mcpToolTriggered: fn.name,
          designsList: listJson.items ?? [],
          assistantReply: `Se encontraron ${(listJson.items ?? []).length} diseños en tu cuenta de Canva.`,
        });
      }

      if (fn.name === 'canva_get_profile') {
        const profRes = await fetch('https://api.canva.com/rest/v1/users/me/profile', {
          headers: {
            Authorization: `Bearer ${canvaAccessToken}`,
          },
        });
        const profJson = (await profRes.json()) as {
          profile?: { display_name?: string };
        };

        return NextResponse.json({
          ok: true,
          usedKeySlot,
          mcpToolTriggered: fn.name,
          assistantReply: `Cuenta de Canva verificada exitosamente: ${
            profJson.profile?.display_name ?? 'Usuario Activo'
          }.`,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      usedKeySlot,
      mcpToolTriggered: null,
      assistantReply:
        textPart ||
        'Gemini procesó tu solicitud correctamente. Puedes pedirle crear una presentación, documento o buscar tus diseños en Canva.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error en el puente MCP.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
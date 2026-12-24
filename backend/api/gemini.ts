// Vercel Serverless Function — Secure Gemini AI Proxy with Rate Limiting
// Ensures GEMINI_API_KEY never leaks to the browser bundle.

export const config = { runtime: 'edge' };

// Simple in-memory sliding window rate limiter per client IP
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 20; // 20 queries / min / IP
const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const clientData = ipRequestCounts.get(ip);

  if (!clientData || now > clientData.resetTime) {
    ipRequestCounts.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (clientData.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  clientData.count++;
  return true;
}

export default async function handler(request: Request): Promise<Response> {
  // CORS Preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Rate Limiting by IP
  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anonymous';
  if (!checkRateLimit(clientIp)) {
    return new Response(
      JSON.stringify({
        error: 'Too many requests. Please wait a minute before asking more questions.',
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  // Determine Gemini API Key: Server env > Auth Header
  const authHeader = request.headers.get('Authorization')?.replace('Bearer ', '').trim();
  const apiKey = process.env.GEMINI_API_KEY || authHeader;

  if (!apiKey || apiKey === 'YOUR_GEMINI_KEY_HERE') {
    return new Response(
      JSON.stringify({
        error: 'GEMINI_KEY_MISSING',
        message: 'Server Gemini API key is not configured in Vercel environment variables.',
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  try {
    const { prompt, systemInstruction } = await request.json();

    if (!prompt || typeof prompt !== 'string') {
      return new Response(JSON.stringify({ error: 'Missing prompt in request body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const geminiPayload: any = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.4, // Keep factual and grounded
        maxOutputTokens: 1000,
      },
    };

    if (systemInstruction) {
      geminiPayload.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    // Try current Gemini Flash models in order; if 404, auto-discover an active generateContent model
    const candidateModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];
    let response: Response | null = null;
    let usedModel = candidateModels[0];
    let lastErrText = '';

    for (const modelName of candidateModels) {
      usedModel = modelName;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(geminiPayload),
      });
      if (res.ok) {
        response = res;
        break;
      }
      lastErrText = await res.text();
      response = res;
      if (res.status !== 404) break;
    }

    if (response?.status === 404) {
      const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (listRes.ok) {
        const listData = await listRes.json();
        const available = (listData.models || []).find((m: any) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          String(m.name || '').includes('gemini')
        );
        if (available?.name) {
          usedModel = String(available.name).replace(/^models\//, '');
          const retryRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${usedModel}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(geminiPayload),
            }
          );
          if (retryRes.ok) {
            response = retryRes;
          } else {
            lastErrText = await retryRes.text();
            response = retryRes;
          }
        }
      }
    }

    if (!response || !response.ok) {
      return new Response(
        JSON.stringify({
          error: `Gemini API returned HTTP ${response?.status ?? 502}`,
          details: lastErrText,
        }),
        {
          status: response?.status ?? 502,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return new Response(
      JSON.stringify({
        text: candidateText,
        source: `Google ${usedModel} (Server-Grounded API)`,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        error: 'AI Proxy processing error',
        message: err.message,
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}


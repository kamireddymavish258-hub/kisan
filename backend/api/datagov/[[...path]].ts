// Vercel Edge Function — Secure CORS & Key Proxy for data.gov.in AGMARKNET API
// Injects server-side DATAGOV_API_KEY so the API key is never exposed in the browser bundle.

export const config = { runtime: 'edge' };

export default async function handler(request: Request): Promise<Response> {
  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  const url = new URL(request.url);
  const params = new URLSearchParams(url.search);

  // Prefer server-side secret; allow explicit client override only if server key is unset
  const serverKey = process.env.DATAGOV_API_KEY?.trim();
  const clientKey = params.get('api-key')?.trim();
  const effectiveKey = serverKey || clientKey;

  if (!effectiveKey) {
    return new Response(
      JSON.stringify({
        error: 'DATAGOV_KEY_MISSING',
        message: 'data.gov.in API key is not configured on the server (DATAGOV_API_KEY).',
      }),
      {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  params.set('api-key', effectiveKey);

  // Strip the /api/datagov prefix to get the real path
  const upstreamPath = url.pathname.replace(/^\/api\/datagov/, '');
  const upstreamUrl = `https://api.data.gov.in${upstreamPath}?${params.toString()}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'KisanSethu/1.0 (Andhra Pradesh Farmer Portal)',
        Accept: 'application/json',
      },
    });

    const body = await upstream.text();

    return new Response(body, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        // Cache mandi prices for 5 min on Vercel edge CDN
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Upstream request failed', details: String(err) }),
      {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}


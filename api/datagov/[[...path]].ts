// Vercel Edge Function — CORS proxy for data.gov.in AGMARKNET API
// This replaces the Vite dev proxy in production on Vercel.
// Runs at the edge (globally fast) with 5-minute Vercel CDN cache.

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

  // Strip the /api/datagov prefix to get the real path
  const upstreamPath = url.pathname.replace(/^\/api\/datagov/, '');
  const upstreamUrl = `https://api.data.gov.in${upstreamPath}${url.search}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'KisanSethu/1.0 (Andhra Pradesh Farmer Portal; https://kisansethu.vercel.app)',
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


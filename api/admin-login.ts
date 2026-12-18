// Vercel Edge Function — Private Admin Authentication
// Admin credentials live exclusively in Vercel Environment Variables (ADMIN_MOBILE, ADMIN_PASSWORD)
// so they never appear in client bundles or source control.

export const config = { runtime: 'edge' };

export default async function handler(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const adminMobile = (process.env.ADMIN_MOBILE || '').trim();
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();

  if (!adminMobile || !adminPassword) {
    return new Response(
      JSON.stringify({ error: 'Admin authentication not configured on server.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { mobile, password } = await request.json();
    const cleanMobile = String(mobile || '').replace(/\D/g, '');
    const cleanPass = String(password || '').trim();

    if (cleanMobile === adminMobile && cleanPass === adminPassword) {
      return new Response(
        JSON.stringify({
          authenticated: true,
          profile: {
            id: 'admin-owner',
            name: 'KisanSethu Admin',
            nameTe: 'కిసాన్ సేతు అడ్మిన్',
            role: 'admin',
            mobile: adminMobile,
            state: 'Andhra Pradesh',
            district: 'Guntur',
            village: 'AP HQ',
            language: 'en',
            preferredMode: 'standard',
            avatarUrl: '',
          },
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    return new Response(JSON.stringify({ authenticated: false }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

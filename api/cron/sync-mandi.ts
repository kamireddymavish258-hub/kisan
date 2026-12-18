// Vercel Cron Job / Edge Function — Daily AP Mandi Snapshot Logger
// Persists daily AGMARKNET prices into Supabase `mandi_price_history`
// so real seasonal movement ranges can be computed empirically over time.

export const config = { runtime: 'edge' };

const DATAGOV_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

function mapCropType(commodity: string): string {
  const s = commodity.toLowerCase();
  if (s.includes('bengal gram') || (s.includes('gram') && s.includes('whole'))) return 'bengal_gram';
  if (s.includes('red gram') || s.includes('arhar') || (s.includes('tur') && !s.includes('turmeric'))) return 'red_gram';
  if (s.includes('black gram') || s.includes('urd') || s.includes('urad')) return 'black_gram';
  if (s.includes('green gram') || s.includes('moong') || s.includes('mung')) return 'green_gram';
  if (s.includes('paddy') || s.includes('rice') || s.includes('samba') || s.includes('sona')) return 'paddy';
  if (s.includes('maize') || s.includes('corn')) return 'maize';
  if (s.includes('jowar') || s.includes('sorghum')) return 'jowar';
  if (s.includes('bajra') || s.includes('pearl millet')) return 'bajra';
  if (s.includes('ragi') || s.includes('finger millet')) return 'ragi';
  if (s.includes('chilli') || s.includes('chili') || s.includes('mirchi')) return 'chilli';
  if (s.includes('groundnut') || s.includes('peanut')) return 'groundnut';
  if (s.includes('castor')) return 'castor';
  if (s.includes('cotton') || s.includes('kapas')) return 'cotton';
  if (s.includes('sugarcane') || s.includes('cane')) return 'sugarcane';
  if (s.includes('tomato')) return 'tomato';
  if (s.includes('onion')) return 'onion';
  if (s.includes('banana')) return 'banana';
  if (s.includes('mango')) return 'mango';
  return 'other';
}

function normalizeArrivalDate(rawDate?: string): string {
  if (!rawDate) return new Date().toISOString().split('T')[0];
  // AGMARKNET uses DD/MM/YYYY
  const ddmmyyyy = rawDate.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  }
  const parsed = new Date(rawDate);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().split('T')[0];
  return new Date().toISOString().split('T')[0];
}

export default async function handler(request: Request): Promise<Response> {
  // Optional bearer verification for Vercel Cron
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get('authorization');
    if (auth !== `Bearer ${cronSecret}`) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  const datagovKey = process.env.DATAGOV_API_KEY?.trim();
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!datagovKey || !supabaseUrl || !supabaseServiceKey) {
    return new Response(
      JSON.stringify({
        error: 'Missing required server env vars (DATAGOV_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const endpoint = `https://api.data.gov.in/resource/${DATAGOV_RESOURCE_ID}?api-key=${encodeURIComponent(
      datagovKey
    )}&format=json&limit=1000&filters%5Bstate%5D=Andhra%20Pradesh`;

    const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      return new Response(JSON.stringify({ error: `AGMARKNET HTTP ${res.status}` }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const payload = await res.json();
    const rawRecords = Array.isArray(payload.records) ? payload.records : [];
    const records = rawRecords.filter(
      (r: any) => String(r.state || '').trim().toLowerCase() === 'andhra pradesh'
    );

    const rows = records
      .map((r: any) => {
        const modal = Number(r.modal_price);
        if (!r.commodity || !r.market || isNaN(modal) || modal <= 0) return null;

        const min = Number(r.min_price);
        const max = Number(r.max_price);
        const arrivalDate = normalizeArrivalDate(r.arrival_date);
        const district = String(r.district || 'AP');
        const market = String(r.market);
        const commodity = String(r.commodity);
        const id = `${arrivalDate}_${district}_${market}_${commodity}`
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '-')
          .slice(0, 120);

        return {
          id,
          commodity,
          crop_type: mapCropType(commodity),
          district,
          market,
          arrival_date: arrivalDate,
          min_price: !isNaN(min) && min > 0 ? min : null,
          max_price: !isNaN(max) && max > 0 ? max : null,
          modal_price: modal,
          source: 'AGMARKNET (data.gov.in)',
        };
      })
      .filter(Boolean);

    if (rows.length === 0) {
      return new Response(JSON.stringify({ inserted: 0, message: 'No valid AP records returned today' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const insertRes = await fetch(`${supabaseUrl}/rest/v1/mandi_price_history`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(rows),
    });

    if (!insertRes.ok) {
      const errText = await insertRes.text();
      return new Response(JSON.stringify({ error: 'Supabase upsert failed', details: errText }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ inserted: rows.length, status: 'ok' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Cron execution failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}


import { MandiPrice, CropType, CommodityCategory } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface CommodityInfo {
  cropType: CropType;
  commodityTe: string;
  category: CommodityCategory;
}

function identifyCommodity(s: string, original: string): CommodityInfo {
  // Pulses
  if (s.includes('bengal gram') || s.includes('bengalgram') || s.includes('kabuli chana') || (s.includes('gram') && s.includes('whole'))) return { cropType: 'bengal_gram', commodityTe: 'శనగలు (బెంగాల్ గ్రామ్)', category: 'pulses' };
  if (s.includes('red gram') || s.includes('redgram') || s.includes('arhar') || (s.includes('tur') && !s.includes('turmeric') && !s.includes('turnip'))) return { cropType: 'red_gram', commodityTe: 'కంది పప్పు (రెడ్ గ్రామ్)', category: 'pulses' };
  if (s.includes('black gram') || s.includes('blackgram') || s.includes('urd') || s.includes('urad')) return { cropType: 'black_gram', commodityTe: 'మినుములు (బ్లాక్ గ్రామ్)', category: 'pulses' };
  if (s.includes('green gram') || s.includes('greengram') || s.includes('moong') || s.includes('mung')) return { cropType: 'green_gram', commodityTe: 'పెసలు (గ్రీన్ గ్రామ్)', category: 'pulses' };
  if (s.includes('lentil') || s.includes('masur')) return { cropType: 'other', commodityTe: 'మసూర్ పప్పు (లెంటిల్)', category: 'pulses' };
  // Cereals & Millets
  if (s.includes('paddy') || s.includes('rice') || s.includes('samba') || s.includes('sona')) return { cropType: 'paddy', commodityTe: 'వరి (ధాన్యం)', category: 'cereals' };
  if (s.includes('wheat')) return { cropType: 'other', commodityTe: 'గోధుమలు', category: 'cereals' };
  if (s.includes('barley') || s.includes('jau')) return { cropType: 'other', commodityTe: 'బార్లీ', category: 'cereals' };
  if (s.includes('kodo millet') || s.includes('varagu')) return { cropType: 'other', commodityTe: 'అరికెలు (కొడో మిల్లెట్)', category: 'cereals' };
  if (s.includes('quinoa')) return { cropType: 'other', commodityTe: 'క్వినోవా', category: 'cereals' };
  if (s.includes('maize') || s.includes('corn')) return { cropType: 'maize', commodityTe: 'మొక్కజొన్న', category: 'cereals' };
  if (s.includes('jowar') || s.includes('sorghum')) return { cropType: 'jowar', commodityTe: 'జొన్న', category: 'cereals' };
  if (s.includes('bajra') || s.includes('pearl millet') || s.includes('cumbu')) return { cropType: 'bajra', commodityTe: 'సజ్జలు (బజ్రా)', category: 'cereals' };
  if (s.includes('ragi') || s.includes('finger millet')) return { cropType: 'ragi', commodityTe: 'రాగులు (రాగి)', category: 'cereals' };
  // Spices & Condiments
  if (s.includes('chilli') || s.includes('chili') || s.includes('mirchi')) return { cropType: 'chilli', commodityTe: 'ఎర్ర మిరప', category: 'spices' };
  if (s.includes('turmeric') || s.includes('haldi')) return { cropType: 'other', commodityTe: 'పసుపు (హల్దీ)', category: 'spices' };
  if (s.includes('tamarind') || s.includes('imli')) return { cropType: 'other', commodityTe: 'చింతపండు', category: 'spices' };
  if (s.includes('garlic')) return { cropType: 'other', commodityTe: 'వెల్లుల్లి', category: 'spices' };
  if (s.includes('ginger')) return { cropType: 'other', commodityTe: 'అల్లం', category: 'spices' };
  if (s.includes('coriander')) return { cropType: 'other', commodityTe: 'కొత్తిమీర / ధనియాలు', category: 'spices' };
  if (s.includes('methi seed')) return { cropType: 'other', commodityTe: 'మెంతులు', category: 'spices' };
  // Oilseeds
  if (s.includes('groundnut') || s.includes('ground nut') || s.includes('peanut')) return { cropType: 'groundnut', commodityTe: 'వేరుశనగ', category: 'oilseeds' };
  if (s.includes('soyabean') || s.includes('soybean')) return { cropType: 'other', commodityTe: 'సోయాబీన్', category: 'oilseeds' };
  if (s.includes('mustard')) return { cropType: 'other', commodityTe: 'ఆవాలు', category: 'oilseeds' };
  if (s.includes('linseed')) return { cropType: 'other', commodityTe: 'అవిసె గింజలు', category: 'oilseeds' };
  if (s.includes('castor')) return { cropType: 'castor', commodityTe: 'ఆముదం విత్తనాలు', category: 'oilseeds' };
  if (s.includes('sesam') || s.includes('til') || s.includes('gingelly')) return { cropType: 'other', commodityTe: 'నువ్వులు (నల్లనువ్వులు)', category: 'oilseeds' };
  if (s.includes('sunflower')) return { cropType: 'other', commodityTe: 'పొద్దుతిరుగుడు గింజలు', category: 'oilseeds' };
  // Commercial
  if (s.includes('cotton') || s.includes('kapas')) return { cropType: 'cotton', commodityTe: 'పత్తి', category: 'commercial' };
  if (s.includes('sugarcane') || s.includes('cane')) return { cropType: 'sugarcane', commodityTe: 'చెరకు', category: 'commercial' };
  if (s.includes('jaggery') || s.includes('gur')) return { cropType: 'other', commodityTe: 'బెల్లం (గుడ్)', category: 'commercial' };
  if (s.includes('coconut')) return { cropType: 'other', commodityTe: 'కొబ్బరికాయ', category: 'commercial' };
  if (s.includes('cashew')) return { cropType: 'other', commodityTe: 'జీడిపప్పు', category: 'commercial' };
  if (s.includes('tobacco')) return { cropType: 'other', commodityTe: 'పొగాకు', category: 'commercial' };
  // Vegetables
  if (s.includes('tomato')) return { cropType: 'tomato', commodityTe: 'టమోటా', category: 'vegetables' };
  if (s.includes('onion')) return { cropType: 'onion', commodityTe: 'ఉల్లిపాయ', category: 'vegetables' };
  if (s.includes('brinjal') || s.includes('eggplant') || s.includes('baingan')) return { cropType: 'other', commodityTe: 'వంకాయ', category: 'vegetables' };
  if (s.includes('cauliflower')) return { cropType: 'other', commodityTe: 'కాలిఫ్లవర్', category: 'vegetables' };
  if (s.includes('cabbage')) return { cropType: 'other', commodityTe: 'క్యాబేజీ', category: 'vegetables' };
  if (s.includes('capsicum')) return { cropType: 'other', commodityTe: 'క్యాప్సికమ్ (బెంగళూరు మిర్చి)', category: 'vegetables' };
  if (s.includes('bhindi') || s.includes('ladies finger')) return { cropType: 'other', commodityTe: 'బెండకాయ', category: 'vegetables' };
  if (s.includes('carrot')) return { cropType: 'other', commodityTe: 'క్యారెట్', category: 'vegetables' };
  if (s.includes('raddish') || s.includes('radish')) return { cropType: 'other', commodityTe: 'ముల్లంగి', category: 'vegetables' };
  if (s.includes('spinach')) return { cropType: 'other', commodityTe: 'పాలకూర', category: 'vegetables' };
  if (s.includes('methi')) return { cropType: 'other', commodityTe: 'మెంతికూర', category: 'vegetables' };
  if (s.includes('pumpkin')) return { cropType: 'other', commodityTe: 'గుమ్మడికాయ', category: 'vegetables' };
  if (s.includes('cucumbar') || s.includes('cucumber')) return { cropType: 'other', commodityTe: 'దోసకాయ', category: 'vegetables' };
  if (s.includes('pea')) return { cropType: 'other', commodityTe: 'బఠానీలు', category: 'vegetables' };
  if (s.includes('potato')) return { cropType: 'other', commodityTe: 'బంగాళాదుంప', category: 'vegetables' };
  if (s.includes('sweet potato')) return { cropType: 'other', commodityTe: 'చిలగడదుంప', category: 'vegetables' };
  if (s.includes('bean') || s.includes('cluster')) return { cropType: 'other', commodityTe: 'బీన్స్', category: 'vegetables' };
  if (s.includes('drumstick') || s.includes('moringa')) return { cropType: 'other', commodityTe: 'మునగకాయ', category: 'vegetables' };
  if (s.includes('bitter gourd') || s.includes('karela')) return { cropType: 'other', commodityTe: 'కాకరకాయ', category: 'vegetables' };
  if (s.includes('bottle gourd')) return { cropType: 'other', commodityTe: 'సొరకాయ', category: 'vegetables' };
  if (s.includes('sponge gourd') || s.includes('ridge') || s.includes('snake gourd') || s.includes('gourd')) return { cropType: 'other', commodityTe: 'బీరకాయ / ఆనపకాయ', category: 'vegetables' };
  // Fruits
  if (s.includes('banana')) return { cropType: 'banana', commodityTe: 'అరటి', category: 'fruits' };
  if (s.includes('mango')) return { cropType: 'mango', commodityTe: 'మామిడిపండు', category: 'fruits' };
  if (s.includes('papaya')) return { cropType: 'other', commodityTe: 'బొప్పాయి', category: 'fruits' };
  if (s.includes('lime') || s.includes('lemon')) return { cropType: 'other', commodityTe: 'నిమ్మకాయ', category: 'fruits' };
  if (s.includes('mousambi') || s.includes('mosambi') || s.includes('sweet lime') || s.includes('orange') || s.includes('kinnow')) return { cropType: 'other', commodityTe: 'బత్తాయి / కమలాపండు', category: 'fruits' };
  if (s.includes('apple')) return { cropType: 'other', commodityTe: 'ఆపిల్', category: 'fruits' };
  if (s.includes('guava')) return { cropType: 'other', commodityTe: 'జామపండు', category: 'fruits' };
  if (s.includes('pomegranate') || s.includes('anar')) return { cropType: 'other', commodityTe: 'దానిమ్మ పండు', category: 'fruits' };
  if (s.includes('chikoo') || s.includes('sapota')) return { cropType: 'other', commodityTe: 'సపోటా', category: 'fruits' };
  if (s.includes('water melon') || s.includes('watermelon')) return { cropType: 'other', commodityTe: 'పుచ్చకాయ', category: 'fruits' };
  if (s.includes('amla')) return { cropType: 'other', commodityTe: 'ఉసిరికాయ', category: 'fruits' };
  // Fallback
  return { cropType: 'other', commodityTe: original || 'వ్యవసాయ ఉత్పత్తి', category: 'commercial' };
}

// data.gov.in AGMARKNET Resource ID for Daily Agricultural Commodity Prices
const DATAGOV_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

export interface MandiSyncInfo {
  isLive: boolean;
  status: 'live' | 'rate_limited' | 'unauthorized' | 'error' | 'fallback';
  message: string;
  messageTe: string;
  lastSyncTime: string;
  totalRecords: number;
  apiKeyUsed: string;
}

export function getStoredMandiApiKey(): string {
  if (typeof window !== 'undefined') {
    const userKey = localStorage.getItem('kisan_datagov_key');
    // If the stored key is the old public rate-limited demo key, clear it so the new .env key takes precedence
    if (userKey && userKey.trim() === '579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b') {
      localStorage.removeItem('kisan_datagov_key');
    } else if (userKey && userKey.trim()) {
      return userKey.trim();
    }
  }
  return import.meta.env.VITE_DATAGOV_API_KEY || '';
}

export function saveMandiApiKey(key: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('kisan_datagov_key', key.trim());
  }
}

export async function testDataGovApiKey(apiKey: string): Promise<{
  success: boolean;
  status?: number;
  message: string;
  count?: number;
}> {
  if (!apiKey || !apiKey.trim()) {
    return {
      success: false,
      message: 'API key is empty. Please enter your personal data.gov.in API key.'
    };
  }

  const cleanKey = apiKey.trim();

  try {
    const endpoint = `/api/datagov/resource/${DATAGOV_RESOURCE_ID}?api-key=${encodeURIComponent(cleanKey)}&format=json&limit=1000&filters%5Bstate%5D=Andhra%20Pradesh`;
    const response = await fetch(endpoint);

    if (response.status === 429) {
      return {
        success: false,
        status: 429,
        message: 'Rate limit exceeded (HTTP 429). The demo key in .env has reached its quota. Please sign up for a free personal key on data.gov.in.'
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        success: false,
        status: response.status,
        message: 'Unauthorized (HTTP 401/403). The API key is invalid or not activated on data.gov.in.'
      };
    }

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        message: `HTTP Error ${response.status} from data.gov.in server.`
      };
    }

    const data = await response.json();
    if (data.status === 'ok' || Array.isArray(data.records)) {
      const count = data.records?.length || 0;
      return {
        success: true,
        status: 200,
        message: `Successfully connected to AGMARKNET! Retrieved ${count} AP market records.`,
        count
      };
    }

    return {
      success: false,
      message: data.message || 'API responded, but records format could not be verified.'
    };
  } catch (err: any) {
    console.warn('API test error:', err);
    return {
      success: false,
      message: `Connection error: ${err.message || 'Check network connection or Vite proxy'}.`
    };
  }
}

export function filterAndhraPradeshRecords<T extends { state?: string }>(records: T[]): T[] {
  return records.filter(
    (r) => String(r.state || '').trim().toLowerCase() === 'andhra pradesh'
  );
}

export function computeMandiStatusLabel(arrivalDateStr: string | undefined, modalPrice: number | null): 'live' | 'delayed' | 'not_available' {
  if (modalPrice == null || modalPrice <= 0) return 'not_available';
  if (!arrivalDateStr) return 'delayed';

  // AGMARKNET arrival_date format is DD/MM/YYYY
  let parsed: Date | null = null;
  const ddmmyyyy = arrivalDateStr.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyy) {
    parsed = new Date(Number(ddmmyyyy[3]), Number(ddmmyyyy[2]) - 1, Number(ddmmyyyy[1]));
  } else {
    const d = new Date(arrivalDateStr);
    if (!isNaN(d.getTime())) parsed = d;
  }

  if (!parsed) return 'delayed';
  const diffDays = Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays <= 1 ? 'live' : 'delayed';
}

export async function fetchMandiPriceHistory(cropType: CropType): Promise<{ day: string; price: number; market: string }[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from('mandi_price_history')
      .select('arrival_date, modal_price, market')
      .eq('crop_type', cropType)
      .order('arrival_date', { ascending: true })
      .limit(60);

    if (error || !data || data.length === 0) return [];

    // Aggregate daily modal average across reporting AP yards
    const byDate = new Map<string, { sum: number; count: number; market: string }>();
    for (const row of data) {
      const price = Number(row.modal_price);
      if (isNaN(price) || price <= 0) continue;
      const key = String(row.arrival_date);
      const entry = byDate.get(key) || { sum: 0, count: 0, market: String(row.market || 'AP Yard') };
      entry.sum += price;
      entry.count += 1;
      byDate.set(key, entry);
    }

    return Array.from(byDate.entries()).map(([day, val]) => ({
      day,
      price: Math.round(val.sum / val.count),
      market: val.count > 1 ? `${val.count} AP Yards Avg` : val.market,
    }));
  } catch {
    return [];
  }
}

export async function fetchLiveMandiPricesWithStatus(): Promise<{
  prices: MandiPrice[];
  syncInfo: MandiSyncInfo;
}> {
  const apiKey = getStoredMandiApiKey();
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  try {
    // Request up to 1000 records (max page size on data.gov.in) so all AP districts and commodity auctions are covered.
    // If apiKey is absent in browser, /api/datagov proxy injects server-side DATAGOV_API_KEY.
    const keyParam = apiKey ? `&api-key=${encodeURIComponent(apiKey)}` : '';
    const endpoint = `/api/datagov/resource/${DATAGOV_RESOURCE_ID}?format=json&limit=1000&filters%5Bstate%5D=Andhra%20Pradesh${keyParam}`;
    const res = await fetch(endpoint);

    if (res.status === 401 || res.status === 403) {
      return {
        prices: [],
        syncInfo: {
          isLive: false,
          status: 'unauthorized',
          message: 'AGMARKNET API key missing or unauthorized. Configure DATAGOV_API_KEY in Vercel or check agmarknet.gov.in directly.',
          messageTe: 'AGMARKNET API కీ అందుబాటులో లేదు లేదా చెల్లుబాటు కాలేదు. అధికారిక ధరల కోసం agmarknet.gov.in చూడండి.',
          lastSyncTime: now,
          totalRecords: 0,
          apiKeyUsed: apiKey ? 'Configured' : 'Server Proxy'
        }
      };
    }

    if (res.status === 429) {
      return {
        prices: [], // Do NOT substitute sample rows as live data
        syncInfo: {
          isLive: false,
          status: 'rate_limited',
          message: 'AGMARKNET Live API rate limit reached (HTTP 429). To avoid misleading data, sample rows are not displayed as live prices. View official daily updates at agmarknet.gov.in.',
          messageTe: 'ప్రభుత్వ API రేట్ లిమిట్ దాటింది (HTTP 429). తప్పుడు సమాచారాన్ని నివారించడానికి నమూనా ధరలు చూపించబడవు. అధికారిక agmarknet.gov.in లో చూడండి.',
          lastSyncTime: now,
          totalRecords: 0,
          apiKeyUsed: apiKey ? 'Configured' : 'Server Proxy'
        }
      };
    }

    if (!res.ok) {
      return {
        prices: [],
        syncInfo: {
          isLive: false,
          status: 'error',
          message: `data.gov.in responded with HTTP ${res.status}. Live mandi feed is temporarily unreachable. Official portal: agmarknet.gov.in.`,
          messageTe: `ప్రభుత్వ పోర్టల్ నుండి HTTP ${res.status} వచ్చింది. లైవ్ డేటా తాత్కాలికంగా నిలిచిపోయింది.`,
          lastSyncTime: now,
          totalRecords: 0,
          apiKeyUsed: apiKey ? 'Configured' : 'Server Proxy'
        }
      };
    }

    const data = await res.json();
    const rawRecords = Array.isArray(data.records) ? data.records : [];
    const records = filterAndhraPradeshRecords(rawRecords);

    if (records.length === 0) {
      return {
        prices: [],
        syncInfo: {
          isLive: true,
          status: 'fallback',
          message: 'Connected to AGMARKNET Live. Today\'s mandi auction records have not been published yet for this query on data.gov.in.',
          messageTe: 'లైవ్ AGMARKNET తో అనుసంధానమైంది. నేటి వేలం రికార్డులు ఇంకా పోర్టల్‌లో నమోదు కాలేదు.',
          lastSyncTime: now,
          totalRecords: 0,
          apiKeyUsed: apiKey ? 'Configured' : 'Server Proxy'
        }
      };
    }

    // Map government API records strictly to real values without guessing
    const mappedPrices: MandiPrice[] = records.map((r: any, idx: number) => {
      const commStr = (r.commodity || '').toLowerCase();
      const identified = identifyCommodity(commStr, r.commodity || '');
      const cropType: CropType = identified.cropType;
      const commodityTe = identified.commodityTe;

      // Parse actual numerical values; if missing or invalid, record null (never invent ₹2,000)
      const rawModal = r.modal_price != null && r.modal_price !== '' ? Number(r.modal_price) : null;
      const rawMin = r.min_price != null && r.min_price !== '' ? Number(r.min_price) : null;
      const rawMax = r.max_price != null && r.max_price !== '' ? Number(r.max_price) : null;

      const modalPrice = rawModal != null && !isNaN(rawModal) && rawModal > 0 ? Math.round(rawModal) : null;
      const minPrice = rawMin != null && !isNaN(rawMin) && rawMin > 0 ? Math.round(rawMin) : null;
      const maxPrice = rawMax != null && !isNaN(rawMax) && rawMax > 0 ? Math.round(rawMax) : null;
      const statusLabel = computeMandiStatusLabel(r.arrival_date, modalPrice);

      return {
        id: `gov-mandi-${idx}`,
        commodity: r.commodity || 'Agricultural Commodity',
        commodityTe: commodityTe,
        cropType: cropType,
        category: identified.category,
        state: r.state || 'Andhra Pradesh',
        district: r.district || 'AP District',
        market: r.market || 'AP Agricultural Market Yard',
        marketTe: `${r.market || 'మార్కెట్'} యార్డ్`,
        variety: r.variety || 'Common / Standard',
        arrivalDate: r.arrival_date || 'Not Available',
        minPrice,
        maxPrice,
        modalPrice,
        prevModalPrice: null, // OGD single-day endpoint does not provide yesterday's price; do not fake it
        unit: '₹/Quintal',
        isLive: statusLabel === 'live',
        dataSource: 'AGMARKNET (DMI, Ministry of Agriculture & Farmers Welfare)',
        lastUpdated: r.arrival_date ? `Arrival: ${r.arrival_date}` : 'Live Sync',
        distanceKm: null, // Computed from real GPS coordinates only
        statusLabel
      };
    });

    return {
      prices: mappedPrices,
      syncInfo: {
        isLive: true,
        status: 'live',
        message: `Connected to AGMARKNET Live! Retrieved ${mappedPrices.length} verified AP market records.`,
        messageTe: `లైవ్ AGMARKNET తో అనుసంధానమైంది! ${mappedPrices.length} ఏపీ మార్కెట్ రికార్డులు నవీకరించబడ్డాయి.`,
        lastSyncTime: now,
        totalRecords: mappedPrices.length,
        apiKeyUsed: apiKey ? 'Configured' : 'Server Proxy'
      }
    };
  } catch (error: any) {
    console.warn('Live Mandi API error:', error);
    return {
      prices: [],
      syncInfo: {
        isLive: false,
        status: 'error',
        message: `Connection to AGMARKNET failed: ${error?.message || 'Network unreachable'}. Sample rows are not substituted as live data. Visit agmarknet.gov.in.`,
        messageTe: 'ప్రభుత్వ API అనుసంధాన లోపం. తప్పుడు సమాచారం నివారించడానికి నమూనా ధరలు చూపించబడవు.',
        lastSyncTime: now,
        totalRecords: 0,
        apiKeyUsed: apiKey ? 'Configured' : 'Server Proxy'
      }
    };
  }
}

export async function fetchLiveMandiPrices(): Promise<MandiPrice[]> {
  const result = await fetchLiveMandiPricesWithStatus();
  return result.prices;
}


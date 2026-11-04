// Web Speech API interface
interface SpeechRecognitionEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakText(text: string, lang: 'te' | 'en' = 'te'): Promise<void> {
  return new Promise((resolve) => {
    if (!isSpeechSynthesisSupported()) {
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Stop any ongoing speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN';
      utterance.rate = 0.95; // Slightly slower, very natural and easy for farmers to hear
      utterance.pitch = 1.0;

      // Try to find a Telugu or Indian English voice if available
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const preferredVoice = voices.find(v => 
          lang === 'te' ? (v.lang.includes('te') || v.lang.includes('tel')) : (v.lang.includes('en-IN') || v.lang.includes('en-GB'))
        );
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('SpeechSynthesis error:', e);
      resolve();
    }
  });
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      console.warn(e);
    }
  }
}

export interface DynamicVoiceContext {
  weather?: {
    district: string;
    currentTemp: number;
    rainProbability: number;
    condition?: string;
    conditionTe?: string;
  };
  mandiPrices?: {
    cropType: string;
    commodity: string;
    commodityTe: string;
    market: string;
    marketTe: string;
    modalPrice: number;
  }[];
  expenses?: { amount: number }[];
  sales?: { totalAmount: number }[];
  district?: string;
}

export interface VoiceQueryResult {
  matchedCategory: 'weather' | 'paddy' | 'chilli' | 'tomato' | 'expenses' | 'profit' | 'byproducts' | 'general';
  replyTe: string;
  replyEn: string;
  actionTab?: string;
}

export function answerVoiceQuery(query: string, ctx?: DynamicVoiceContext): VoiceQueryResult {
  const q = query.toLowerCase();

  // Dynamic values with live context
  const dist = ctx?.weather?.district || ctx?.district || 'గుంటూరు';
  const temp = ctx?.weather?.currentTemp ?? 31;
  const rain = ctx?.weather?.rainProbability ?? 20;

  const paddy = ctx?.mandiPrices?.find(m => m.cropType === 'paddy');
  const paddyPrice = paddy ? paddy.modalPrice : 2350;
  const paddyMkt = paddy ? (paddy.marketTe || paddy.market) : 'తెనాలి';

  const chilli = ctx?.mandiPrices?.find(m => m.cropType === 'chilli');
  const chilliPrice = chilli ? chilli.modalPrice : 20200;
  const chilliMkt = chilli ? (chilli.marketTe || chilli.market) : 'గుంటూరు';

  const tomato = ctx?.mandiPrices?.find(m => m.cropType === 'tomato');
  const tomatoPrice = tomato ? tomato.modalPrice : 1450;
  const tomatoMkt = tomato ? (tomato.marketTe || tomato.market) : 'మదనపల్లె';

  const totalExp = ctx?.expenses ? ctx.expenses.reduce((s, e) => s + e.amount, 0) : 52650;
  const totalRev = ctx?.sales ? ctx.sales.reduce((s, r) => s + r.totalAmount, 0) : 169800;
  const netProfit = totalRev - totalExp;

  if (q.includes('వాతావరణ') || q.includes('వర్షం') || q.includes('ఎండ') || q.includes('weather') || q.includes('rain')) {
    const sprayAdviceTe = rain > 40
      ? 'వర్ష సూచన ఉన్నందున మందుల పిచికారీని వాయిదా వేయండి.'
      : 'మందుల పిచికారీకి వాతావరణం అనుకూలంగా ఉంది.';
    const sprayAdviceEn = rain > 40
      ? 'Rain expected, postpone pesticide spray.'
      : 'Weather is favorable for pesticide spray.';

    return {
      matchedCategory: 'weather',
      replyTe: `నేడు ${dist} జిల్లాలో ఉష్ణోగ్రత ${temp}°C. వర్షం అవకాశం ${rain}%. ${sprayAdviceTe}`,
      replyEn: `Today in ${dist}, temperature is ${temp}°C with ${rain}% rain chance. ${sprayAdviceEn}`,
      actionTab: 'weather'
    };
  }

  if (q.includes('వరి') || q.includes('బియ్యం') || q.includes('paddy') || q.includes('rice')) {
    return {
      matchedCategory: 'paddy',
      replyTe: `నేడు ${paddyMkt} యార్డులో వరి సగటు ధర క్వింటాలుకు ₹${paddyPrice.toLocaleString('en-IN')}. ప్రభుత్వ కనీస మద్దతు ధర (MSP) కంటే లాభసాటిగా ఉంది.`,
      replyEn: `Today Paddy modal price at ${paddyMkt} yard is ₹${paddyPrice.toLocaleString('en-IN')}/quintal. Trading above MSP support.`,
      actionTab: 'mandi'
    };
  }

  if (q.includes('మిరప') || q.includes('మిర్చి') || q.includes('chilli') || q.includes('mirchi')) {
    return {
      matchedCategory: 'chilli',
      replyTe: `నేడు ${chilliMkt} మిర్చి యార్డులో తేజ ఎర్ర మిరప సగటు ధర క్వింటాలుకు ₹${chilliPrice.toLocaleString('en-IN')}. నాణ్యమైన సరుకుకు గరిష్ట డిమాండ్ ఉంది.`,
      replyEn: `Today Teja Red Chilli at ${chilliMkt} yard is ₹${chilliPrice.toLocaleString('en-IN')}/quintal with strong market demand.`,
      actionTab: 'mandi'
    };
  }

  if (q.includes('టమోటా') || q.includes('tomato')) {
    return {
      matchedCategory: 'tomato',
      replyTe: `నేడు ${tomatoMkt} మార్కెట్లో టమోటా ధర క్వింటాలుకు ₹${tomatoPrice.toLocaleString('en-IN')}. నిల్వ సౌకర్యం లేకపోతే వెంటనే అమ్మడం లాభదాయకం.`,
      replyEn: `Today Tomato at ${tomatoMkt} is ₹${tomatoPrice.toLocaleString('en-IN')}/quintal. Immediate sale recommended without cold storage.`,
      actionTab: 'advisor'
    };
  }

  if (q.includes('అమ్మాలా') || q.includes('wait') || q.includes('sell')) {
    return {
      matchedCategory: 'tomato',
      replyTe: `మురిగిపోయే టమోటా పంటను వెంటనే అమ్మండి. మిరప మరియు వరిని నిల్వ చేసి ధరలు పెరిగినప్పుడు విక్రయిస్తే అధిక లాభం పొందవచ్చు.`,
      replyEn: `Sell perishable tomatoes immediately. Dry chilli and paddy can be stored for upcoming market rallies.`,
      actionTab: 'advisor'
    };
  }

  if (q.includes('ఖర్చు') || q.includes('పెట్టుబడి') || q.includes('expense') || q.includes('investment')) {
    return {
      matchedCategory: 'expenses',
      replyTe: `మీ పొలం మొత్తం రికార్డైన ఖర్చులు ₹${totalExp.toLocaleString('en-IN')}. ఇందులో కూలీలు మరియు ఎరువుల ఖర్చులు ప్రధానమైనవి.`,
      replyEn: `Your total recorded farm expenses are ₹${totalExp.toLocaleString('en-IN')}, mainly seeds and labour.`,
      actionTab: 'finance'
    };
  }

  if (q.includes('లాభం') || q.includes('ఆదాయం') || q.includes('profit') || q.includes('income')) {
    return {
      matchedCategory: 'profit',
      replyTe: `మీ మొత్తం ఆదాయం ₹${totalRev.toLocaleString('en-IN')}, ఖర్చులు ₹${totalExp.toLocaleString('en-IN')} పోను ప్రస్తుత నికర లాభం ₹${netProfit.toLocaleString('en-IN')}.`,
      replyEn: `Your sales revenue is ₹${totalRev.toLocaleString('en-IN')}, giving a net profit of ₹${netProfit.toLocaleString('en-IN')} after expenses.`,
      actionTab: 'finance'
    };
  }

  if (q.includes('గడ్డి') || q.includes('ఊక') || q.includes('పొట్టు') || q.includes('straw') || q.includes('husk') || q.includes('byproduct')) {
    return {
      matchedCategory: 'byproducts',
      replyTe: `వరి గడ్డిని కాల్చకుండా బయోమాస్ లేదా డెయిరీ రైతులకు అమ్మితే ఎకరానికి సుమారు ₹4,000 అదనపు ఆదాయం పొందవచ్చు. 3 గుర్తింపు పొందిన కొనుగోలుదారులు అందుబాటులో ఉన్నారు.`,
      replyEn: `Monetize paddy straw with biomass and dairy buyers to earn ~₹4,000 extra per acre with zero burning.`,
      actionTab: 'byproducts'
    };
  }

  return {
    matchedCategory: 'general',
    replyTe: `కిసాన్ సేతు మిత్ర: మీరు ${dist} మార్కెట్ ధరలు, వర్షం సూచనలు, పంట అమ్మకాల సమయం లేదా పెట్టుబడి లెక్కల గురించి నేరుగా అడగవచ్చు!`,
    replyEn: `KisanSethu Mitra: Ask me about ${dist} market prices, weather updates, harvest selling timing, or farm profit!`,
    actionTab: 'dashboard'
  };
}

import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { MandiPrice, WeatherForecast } from '../types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isLoading?: boolean;
}

export interface AgentContext {
  mandiPrices: MandiPrice[];
  weather: WeatherForecast;
  district: string;
  farmerName: string;
  lang: 'te' | 'en';
}

/** Build a rich system prompt with live data context */
function buildSystemPrompt(ctx: AgentContext): string {
  // Summarize top 12 verified mandi prices (filtering out missing modal prices)
  const validPrices = ctx.mandiPrices.filter(p => p.modalPrice != null && p.modalPrice > 0);
  const topPrices = validPrices.length > 0
    ? validPrices
        .slice(0, 12)
        .map(p =>
          `${p.commodity} @ ${p.market}, ${p.district} (${p.arrivalDate}): Modal ₹${p.modalPrice}/qtl` +
          `${p.minPrice != null ? `, Min ₹${p.minPrice}` : ''}${p.maxPrice != null ? `, Max ₹${p.maxPrice}` : ''} [${p.dataSource}]`
        )
        .join('\n')
    : 'No live AGMARKNET auction records are currently available for today. Direct the farmer to agmarknet.gov.in or their local Rythu Bharosa Kendra (RBK).';

  const weatherSummary = `District: ${ctx.weather.district}, Temp: ${ctx.weather.currentTemp}°C, Rain Probability: ${ctx.weather.rainProbability}%, Humidity: ${ctx.weather.humidity}%, Wind: ${ctx.weather.windSpeed} km/h, Condition: ${ctx.weather.condition}`;

  return `You are "KisanAI" — an expert AI agricultural advisor for Andhra Pradesh farmers in India, working as a digital complement to Rythu Bharosa Kendras (RBKs) and the AP e-Crop portal.
Your primary role is to help farmers understand:
1. **What today's mandi price means for their personal CACP cost of cultivation (A2, A2+FL, C2) and break-even margin**
2. **Weather-based Crop Advice** — What to do based on current weather forecasts
3. **Expense Planning** — Cost optimization, input management, RBK subsidies & PM Fasal Bima / e-Crop alignment
4. **Crop Management** — Pest control, irrigation schedules, soil health tips

## LIVE CONTEXT DATA (Current):

### Live Mandi Prices (AGMARKNET, AP Markets):
${topPrices}

### Current Weather (${ctx.weather.district}):
${weatherSummary}

### Farmer Profile:
- Name: ${ctx.farmerName}
- District: ${ctx.district}
- Language preference: ${ctx.lang === 'te' ? 'Telugu (respond in Telugu)' : 'English'}

## RULES:
- ${ctx.lang === 'te' ? 'Always respond in Telugu language (తెలుగు). Use simple, conversational Telugu that farmers understand. Include ₹ prices in numbers.' : 'Always respond in clear, simple English that farmers can understand.'}
- ONLY cite the LIVE mandi prices above when answering price questions — NEVER invent, guess, or extrapolate prices if none are listed
- Cite the data source (e.g., AGMARKNET, CACP MSP 2024-25, Open-Meteo, or RBK/e-Crop guidelines) in your explanation
- Position advice as complementing local Rythu Bharosa Kendras (RBKs) and e-Crop records rather than replacing official crop registration
- Be concise (max 4-5 sentences per answer unless a detailed breakdown is needed)
- NEVER provide medical or legal advice; if asked something outside agriculture, politely redirect back to farming topics`;
}

class GeminiAgentService {
  private client: GoogleGenerativeAI | null = null;
  private apiKey: string = '';
  private chatHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

  init(apiKey: string) {
    if (apiKey && apiKey !== 'YOUR_GEMINI_KEY_HERE' && apiKey.length > 10) {
      this.apiKey = apiKey;
      this.client = new GoogleGenerativeAI(apiKey);
      return true;
    }
    return false;
  }

  isReady(): boolean {
    return this.client !== null && this.apiKey.length > 10;
  }

  getApiKey(): string {
    // Check localStorage first (user can set via Admin panel), then env
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kisan_gemini_key');
      if (saved && saved.trim() && saved !== 'YOUR_GEMINI_KEY_HERE') return saved.trim();
    }
    return import.meta.env.VITE_GEMINI_API_KEY || '';
  }

  saveApiKey(key: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('kisan_gemini_key', key.trim());
    }
    this.init(key.trim());
  }

  resetHistory() {
    this.chatHistory = [];
  }

  async chat(userMessage: string, ctx: AgentContext): Promise<string> {
    const systemPrompt = buildSystemPrompt(ctx);
    const localKey = this.getApiKey();

    // 1. Try Secure Server-Side Proxy (/api/gemini) first so keys stay off the browser
    try {
      const proxyRes = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localKey ? { Authorization: `Bearer ${localKey}` } : {}),
        },
        body: JSON.stringify({
          prompt: userMessage,
          systemInstruction: systemPrompt,
        }),
      });

      if (proxyRes.ok) {
        const data = await proxyRes.json();
        if (data.text) {
          this.chatHistory.push({ role: 'user', parts: [{ text: userMessage }] });
          this.chatHistory.push({ role: 'model', parts: [{ text: data.text }] });
          if (this.chatHistory.length > 20) {
            this.chatHistory = this.chatHistory.slice(this.chatHistory.length - 20);
          }
          return data.text;
        }
      }
    } catch (proxyErr) {
      console.warn('[GeminiAgent] Server proxy unreachable, checking local key...', proxyErr);
    }

    // 2. Fallback to direct client SDK only if user supplied a personal key
    if (!localKey || localKey === 'YOUR_GEMINI_KEY_HERE') {
      throw new Error('GEMINI_KEY_MISSING');
    }

    if (!this.isReady() || this.apiKey !== localKey) {
      this.init(localKey);
    }

    if (!this.client) throw new Error('Gemini client not initialized');

    const candidateModels = [
      'gemini-1.5-flash',
      'gemini-2.0-flash',
      'gemini-flash-latest'
    ];

    let lastError: any = null;

    for (const modelName of candidateModels) {
      try {
        const model = this.client.getGenerativeModel({
          model: modelName,
          systemInstruction: systemPrompt,
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
          ]
        });

        const chat = model.startChat({ history: this.chatHistory });
        const result = await chat.sendMessage(userMessage);
        const response = result.response.text();

        // Keep rolling history (max 10 turns to avoid token limits)
        this.chatHistory.push({ role: 'user', parts: [{ text: userMessage }] });
        this.chatHistory.push({ role: 'model', parts: [{ text: response }] });
        if (this.chatHistory.length > 20) {
          this.chatHistory = this.chatHistory.slice(this.chatHistory.length - 20);
        }

        return response;
      } catch (err: any) {
        lastError = err;
        console.warn(`Model ${modelName} failed, attempting next fallback...`, err.message);
      }
    }

    throw lastError || new Error('All Gemini model endpoints failed');
  }
}

export const geminiAgent = new GeminiAgentService();

/** Quick-fire suggested questions based on current context */
export function getSuggestedQuestions(lang: 'te' | 'en', district: string): string[] {
  if (lang === 'te') {
    return [
      `${district} లో ఈరోజు మిరప ధర ఎంత? అమ్మాలా?`,
      'వరిని ఇప్పుడు అమ్మడం లాభసాటిగా ఉంటుందా?',
      'వర్షం వస్తే పురుగు మందులు పిచికారీ చేయాలా?',
      'వేరుశనగ నిల్వ చేయడానికి ఎంత ఖర్చవుతుంది?',
      'ప్రభుత్వం MSP ధర ఎంత ఇస్తోంది?',
      'ఈ వారం టమోటా ధర ఎలా ఉంటుంది?',
      'మొక్కజొన్న పంటకు ఎరువులు ఎంత వేయాలి?',
      'ఆంధ్రప్రదేశ్ లో ఏ మండిలో ధర ఎక్కువ?',
    ];
  }
  return [
    `What is today's chilli price in ${district}? Should I sell?`,
    'Is it profitable to sell paddy now or wait?',
    'Should I spray pesticides if rain is coming?',
    'How much does groundnut storage cost per quintal?',
    'What is the current MSP for paddy?',
    'What will tomato prices be like this week?',
    'How much fertilizer should I apply to maize?',
    'Which AP mandi has the highest price today?',
  ];
}

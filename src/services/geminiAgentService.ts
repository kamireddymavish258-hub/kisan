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
  // Summarize top 10 mandi prices
  const topPrices = ctx.mandiPrices
    .slice(0, 12)
    .map(p =>
      `${p.commodity} @ ${p.market}, ${p.district}: Modal ₹${p.modalPrice}/qtl (Min ₹${p.minPrice}, Max ₹${p.maxPrice})`
    )
    .join('\n');

  const weatherSummary = `District: ${ctx.weather.district}, Temp: ${ctx.weather.currentTemp}°C, Rain Probability: ${ctx.weather.rainProbability}%, Humidity: ${ctx.weather.humidity}%, Wind: ${ctx.weather.windSpeed} km/h, Condition: ${ctx.weather.condition}`;

  return `You are "KisanAI" — an expert AI agricultural advisor for Andhra Pradesh farmers in India.
Your primary role is to help farmers make smart decisions about:
1. **Market Prices & Selling Timing** — When to sell crops, which mandis offer better prices, price trend analysis
2. **Weather-based Crop Advice** — What to do based on current weather forecasts
3. **Expense Planning** — Cost optimization, input management, government schemes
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
- Always reference the LIVE mandi prices above when answering price questions — never make up prices
- Give specific, actionable advice — not vague suggestions
- Be concise (max 4-5 sentences per answer unless a detailed breakdown is needed)
- When recommending selling decisions, factor in storage costs, perishability, and transport
- Mention government schemes (PM Fasal Bima, MSP, e-NAM, APMC) when relevant
- For weather advice, always tie back to specific crop impacts
- Start responses with a friendly acknowledgment in ${ctx.lang === 'te' ? 'Telugu' : 'English'}
- Use emojis sparingly to make responses more engaging (🌾 💰 🌧️ 📊)
- NEVER provide medical or legal advice
- If asked something outside agriculture, politely redirect back to farming topics`;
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
    const key = this.getApiKey();
    if (!key || key === 'YOUR_GEMINI_KEY_HERE') {
      throw new Error('GEMINI_KEY_MISSING');
    }

    if (!this.isReady() || this.apiKey !== key) {
      this.init(key);
    }

    if (!this.client) throw new Error('Gemini client not initialized');

    const systemPrompt = buildSystemPrompt(ctx);
    const candidateModels = [
      'gemini-3.5-flash',
      'gemini-3.7-flash',
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-3.8-flash'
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
        // If 404 or 503, try next candidate model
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

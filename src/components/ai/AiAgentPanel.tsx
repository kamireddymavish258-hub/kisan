import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Bot,
  User,
  RefreshCw,
  Sparkles,
  TrendingUp,
  CloudRain,
  Wallet,
  Sprout,
  ChevronRight,
  Copy,
  Volume2,
  RotateCcw,
} from 'lucide-react';
import { Language, MandiPrice, WeatherForecast, UserProfile } from '../../types';
import { translations } from '../../i18n/translations';
import { geminiAgent, ChatMessage, getSuggestedQuestions } from '../../services/geminiAgentService';
import { speakText } from '../../services/speechService';

interface AiAgentPanelProps {
  mandiPrices: MandiPrice[];
  weather: WeatherForecast;
  currentProfile: UserProfile;
  lang: Language;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  market: <TrendingUp className="w-4 h-4" />,
  weather: <CloudRain className="w-4 h-4" />,
  finance: <Wallet className="w-4 h-4" />,
  crop: <Sprout className="w-4 h-4" />,
};

function formatMessage(text: string): React.ReactNode {
  // Convert **bold** markdown and newlines to JSX
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={i}>
        {parts.map((part, j) =>
          part.startsWith('**') && part.endsWith('**')
            ? <strong key={j} className="font-black">{part.slice(2, -2)}</strong>
            : <span key={j}>{part}</span>
        )}
        {i < lines.length - 1 && <br />}
      </span>
    );
  });
}

export const AiAgentPanel: React.FC<AiAgentPanelProps> = ({
  mandiPrices,
  weather,
  currentProfile,
  lang,
}) => {
  const t = translations[lang];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasKey, setHasKey] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const suggestedQs = getSuggestedQuestions(lang, currentProfile.district || 'Guntur');

  // Check if API key is available
  useEffect(() => {
    const key = geminiAgent.getApiKey();
    setHasKey(!!key && key !== 'YOUR_GEMINI_KEY_HERE' && key.length > 10);
  }, []);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Show welcome message on first load
  useEffect(() => {
    if (hasKey && messages.length === 0) {
      const welcome: ChatMessage = {
        id: 'welcome',
        role: 'model',
        timestamp: new Date(),
        text: lang === 'te'
          ? `నమస్కారం ${currentProfile.name} గారు! 🌾 నేను KisanAI — మీ వ్యక్తిగత వ్యవసాయ సలహాదారుడిని.\n\nప్రస్తుత మండి ధరలు, వాతావరణ పరిస్థితులు మరియు మీ పంట నిర్ణయాల గురించి నన్ను అడగండి. నేను **తెలుగులో** సమాధానమిస్తాను! 💬`
          : `Namaste ${currentProfile.name}! 🌾 I'm KisanAI — your personal farming advisor.\n\nAsk me about **live mandi prices**, weather-based crop advice, when to sell, government schemes, or any farming question. I have access to today's AGMARKNET data for Andhra Pradesh! 📊`
      };
      setMessages([welcome]);
    }
  }, [hasKey]);

  const handleSend = useCallback(async (text?: string) => {
    const messageText = (text || input).trim();
    if (!messageText || isLoading) return;

    setInput('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: messageText,
      timestamp: new Date(),
    };

    const loadingMsg: ChatMessage = {
      id: `loading-${Date.now()}`,
      role: 'model',
      text: '',
      timestamp: new Date(),
      isLoading: true,
    };

    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setIsLoading(true);

    try {
      const response = await geminiAgent.chat(messageText, {
        mandiPrices,
        weather,
        district: currentProfile.district || 'Guntur',
        farmerName: currentProfile.name,
        lang,
      });

      setMessages(prev => {
        const filtered = prev.filter(m => !m.isLoading);
        return [...filtered, {
          id: `model-${Date.now()}`,
          role: 'model',
          text: response,
          timestamp: new Date(),
        }];
      });
    } catch (err: any) {
      const errorText = err.message === 'GEMINI_KEY_MISSING'
        ? (lang === 'te'
          ? '⚠️ Gemini API కీ సెట్ చేయబడలేదు. దయచేసి కింది "API కీ సెట్ చేయండి" బటన్ నొక్కండి.'
          : '⚠️ Gemini API key not set. Please click "Set API Key" below to configure it.')
        : (lang === 'te'
          ? `❌ లోపం: ${err.message}. తర్వాత మళ్ళీ ప్రయత్నించండి.`
          : `❌ Error: ${err.message}. Please try again.`);

      setMessages(prev => {
        const filtered = prev.filter(m => !m.isLoading);
        return [...filtered, {
          id: `error-${Date.now()}`,
          role: 'model',
          text: errorText,
          timestamp: new Date(),
        }];
      });
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }, [input, isLoading, mandiPrices, weather, currentProfile, lang]);

  // Check for pending query from Dashboard
  useEffect(() => {
    if (hasKey) {
      const pending = localStorage.getItem('kisan_pending_ai_query');
      if (pending) {
        localStorage.removeItem('kisan_pending_ai_query');
        handleSend(pending);
      }
    }
  }, [hasKey, handleSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleReset = () => {
    geminiAgent.resetHistory();
    setMessages([]);
    setTimeout(() => {
      const welcome: ChatMessage = {
        id: 'welcome-reset',
        role: 'model',
        timestamp: new Date(),
        text: lang === 'te'
          ? '🔄 సంభాషణ రీసెట్ చేయబడింది. కొత్త ప్రశ్న అడగండి!'
          : '🔄 Conversation reset. Ask a new question!'
      };
      setMessages([welcome]);
    }, 100);
  };

  return (
    <div className="max-w-6xl mx-auto pb-14 space-y-6">

      {/* Header */}
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-violet-900/30">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-emerald-950 flex items-center gap-2">
              KisanAI
              <span className="text-xs font-black px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 border border-violet-300">
                Gemini 1.5 Flash
              </span>
            </h2>
            <p className="text-sm text-slate-500 font-semibold">
              {lang === 'te'
                ? 'మీ వ్యక్తిగత AI వ్యవసాయ సలహాదారు — లైవ్ మండి ధరలు & వాతావరణం తెలిసిన'
                : 'Your AI farming advisor — knows live mandi prices & weather'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-black text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {lang === 'te' ? 'AI సజీవం' : 'AI Active'}
          </div>
          <button onClick={handleReset} title="Reset conversation" className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="glass-panel shadow-md flex flex-col" style={{ height: '520px' }}>

        {/* Chat Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin scrollbar-thumb-emerald-200 scrollbar-track-transparent">

          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>

              {/* Avatar */}
              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-emerald-600 to-emerald-800'
                  : 'bg-gradient-to-br from-violet-600 to-indigo-700'
              }`}>
                {msg.role === 'user'
                  ? <User className="w-4 h-4 text-white" />
                  : <Bot className="w-4 h-4 text-white" />
                }
              </div>

              {/* Bubble */}
              <div className={`max-w-[75%] group relative ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-xs ${
                  msg.role === 'user'
                    ? 'bg-emerald-900 text-white rounded-tr-sm'
                    : msg.isLoading
                    ? 'bg-white border border-violet-100 text-slate-400'
                    : 'bg-white border border-slate-100 text-slate-800 rounded-tl-sm shadow-sm'
                }`}>
                  {msg.isLoading
                    ? (
                      <div className="flex items-center gap-2">
                        <RefreshCw className="w-3.5 h-3.5 text-violet-500 animate-spin" />
                        <span className="font-semibold text-violet-500">
                          {lang === 'te' ? 'KisanAI ఆలోచిస్తోంది...' : 'KisanAI is thinking...'}
                        </span>
                      </div>
                    )
                    : <div className="font-medium">{formatMessage(msg.text)}</div>
                  }
                </div>

                {/* Actions */}
                {!msg.isLoading && msg.role === 'model' && msg.id !== 'welcome' && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => speakText(msg.text, lang)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-violet-50 hover:border-violet-300 text-slate-500 hover:text-violet-700 transition-all shadow-2xs cursor-pointer"
                      title="Listen"
                    >
                      <Volume2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 text-slate-500 hover:text-emerald-700 transition-all shadow-2xs cursor-pointer"
                      title="Copy"
                    >
                      {copiedId === msg.id
                        ? <span className="text-[10px] font-black text-emerald-600">✓</span>
                        : <Copy className="w-3 h-3" />
                      }
                    </button>
                  </div>
                )}

                <span className="text-[10px] text-slate-400 font-semibold px-1">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Suggested Questions */}
        {hasKey && messages.length <= 1 && (
          <div className="px-4 pb-3 border-t border-slate-100">
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider py-2">
              {lang === 'te' ? '💡 ఈ ప్రశ్నలు అడగవచ్చు:' : '💡 Try asking:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedQs.slice(0, 4).map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q)}
                  disabled={isLoading}
                  className="text-xs font-semibold px-3 py-1.5 bg-violet-50 hover:bg-violet-100 border border-violet-200 hover:border-violet-400 text-violet-800 rounded-xl transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50 shadow-2xs"
                >
                  <ChevronRight className="w-3 h-3 flex-shrink-0" />
                  <span className="max-w-[160px] truncate">{q}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 border-t border-slate-100 bg-white/50 backdrop-blur-sm rounded-b-2xl">
          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder={
                isLoading
                  ? (lang === 'te' ? 'KisanAI జవాబిస్తోంది...' : 'KisanAI is responding...')
                  : (lang === 'te' ? 'మీ ప్రశ్న ఇక్కడ టైప్ చేయండి... (Enter పంపించు)' : 'Type your farming question... (Enter to send)')
              }
              rows={1}
              className="flex-1 resize-none bg-white border border-slate-200 focus:border-violet-400 text-slate-900 font-medium text-sm px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-violet-300 transition-all placeholder:text-slate-400 shadow-xs disabled:bg-slate-50 disabled:text-slate-400"
              style={{ maxHeight: '120px', overflowY: 'auto' }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 hover:from-violet-500 hover:to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-900/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 flex-shrink-0 cursor-pointer"
            >
              {isLoading
                ? <RefreshCw className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />
              }
            </button>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-2 px-1">
            {lang === 'te'
              ? '⚡ Shift+Enter కొత్త లైన్ • Enter పంపించు • AI సమాధానాలు సాధారణ సమాచారం మాత్రమే'
              : '⚡ Shift+Enter for new line • Enter to send • AI responses are for guidance only'}
          </p>
        </div>
      </div>

      {/* Live Context Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: '📊', label: lang === 'te' ? 'మండి ధరలు' : 'Mandi Prices', value: `${mandiPrices.length} records`, color: 'emerald' },
          { icon: '🌡️', label: lang === 'te' ? 'వాతావరణం' : 'Weather', value: `${weather.currentTemp}°C, ${weather.district}`, color: 'sky' },
          { icon: '💧', label: lang === 'te' ? 'వర్షం అవకాశం' : 'Rain Chance', value: `${weather.rainProbability}%`, color: 'blue' },
          { icon: '🤖', label: lang === 'te' ? 'AI మోడల్' : 'AI Model', value: 'Gemini 1.5 Flash', color: 'violet' },
        ].map((item, i) => (
          <div key={i} className={`glass-panel p-4 text-center shadow-xs border border-${item.color}-100`}>
            <div className="text-xl mb-1">{item.icon}</div>
            <div className="text-[11px] font-black text-slate-500 uppercase tracking-wide">{item.label}</div>
            <div className="text-xs font-black text-slate-800 mt-0.5 truncate">{item.value}</div>
          </div>
        ))}
      </div>

    </div>
  );
};

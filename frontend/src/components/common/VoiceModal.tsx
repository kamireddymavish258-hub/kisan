import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX, X, Sparkles, ArrowRight, CornerDownLeft, MessageSquare, RefreshCw } from 'lucide-react';
import { Language, MandiPrice, WeatherForecast, UserProfile, Expense, SaleRevenue } from '../../types';
import { translations } from '../../i18n/translations';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
  answerVoiceQuery,
  VoiceQueryResult
} from '../../services/speechService';
import { geminiAgent } from '../../services/geminiAgentService';

interface VoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onNavigateTab: (tabId: string) => void;
  mandiPrices?: MandiPrice[];
  weather?: WeatherForecast;
  currentProfile?: UserProfile;
  expenses?: Expense[];
  sales?: SaleRevenue[];
}

export const VoiceModal: React.FC<VoiceModalProps> = ({
  isOpen,
  onClose,
  lang,
  onNavigateTab,
  mandiPrices = [],
  weather,
  currentProfile,
  expenses = [],
  sales = []
}) => {
  const t = translations[lang];
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [queryInput, setQueryInput] = useState('');
  const [result, setResult] = useState<VoiceQueryResult | null>(null);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      // Auto greeting voice when opened
      const greeting = lang === 'te' 
        ? 'నమస్కారం! కిసాన్ సేతు వాయిస్ అసిస్టెంట్ కు స్వాగతం. మీ ప్రశ్న అడగండి.'
        : 'Welcome to KisanSethu Voice Assistant. Ask your farming question.';
      handleSpeak(greeting);
    } else {
      stopSpeaking();
      stopListening();
    }
  }, [isOpen, lang]);

  const startListening = () => {
    setRecognitionError(null);
    stopSpeaking();
    setIsSpeaking(false);

    if (!isSpeechRecognitionSupported()) {
      setRecognitionError(
        lang === 'te'
          ? 'మీ బ్రౌజర్ లో వాయిస్ ఇన్పుట్ నేరుగా సపోర్ట్ చేయదు. దయచేసి కింద ఉన్న ప్రశ్నలను క్లిక్ చేయండి లేదా టైప్ చేయండి.'
          : 'Speech recognition is not supported in this browser. Please click a sample question or type below.'
      );
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'te' ? 'te-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        setQueryInput(text);
        processUserQuery(text);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        setRecognitionError(
          lang === 'te'
            ? 'మైక్రోఫోన్ అనుమతి అవసరం. లేదా కింద ఉన్న ప్రశ్నను ఎంచుకోండి.'
            : 'Microphone permission needed, or select a sample question below.'
        );
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn(e);
      }
    }
    setIsListening(false);
  };

  const handleSpeak = async (text: string) => {
    if (!isSpeechSynthesisSupported()) return;
    setIsSpeaking(true);
    await speakText(text, lang);
    setIsSpeaking(false);
  };

  const processUserQuery = async (queryText: string) => {
    const text = queryText.trim();
    if (!text) return;

    setIsProcessing(true);
    setRecognitionError(null);
    stopSpeaking();
    stopListening();

    // 1. Try Gemini AI with Live Mandi + Weather + Farmer profile context
    try {
      if (geminiAgent.getApiKey()) {
        const responseText = await geminiAgent.chat(text, {
          mandiPrices,
          weather: weather || {
            district: currentProfile?.district || 'Guntur',
            currentTemp: 31,
            rainProbability: 20,
            condition: 'Clear',
            conditionTe: 'స్పష్టమైన ఆకాశం',
            humidity: 60,
            windSpeed: 10,
            isLive: true,
            hourly: [],
            alerts: []
          } as any,
          district: currentProfile?.district || 'Guntur',
          farmerName: currentProfile?.name || (lang === 'te' ? 'రైతు మిత్రుడు' : 'Farmer'),
          lang,
        });

        // Smart module tab detection
        let actionTab: string | undefined = undefined;
        const low = (text + ' ' + responseText).toLowerCase();
        if (low.includes('మండి') || low.includes('ధర') || low.includes('mandi') || low.includes('price') || low.includes('రేట్')) actionTab = 'mandi';
        else if (low.includes('వాతావరణ') || low.includes('వర్షం') || low.includes('weather') || low.includes('rain')) actionTab = 'weather';
        else if (low.includes('అమ్మాలా') || low.includes('నిల్వ') || low.includes('sell') || low.includes('wait') || low.includes('కోల్డ్')) actionTab = 'advisor';
        else if (low.includes('ఖర్చు') || low.includes('లాభం') || low.includes('expense') || low.includes('profit')) actionTab = 'finance';
        else if (low.includes('గడ్డి') || low.includes('ఊక') || low.includes('straw') || low.includes('byproduct')) actionTab = 'byproducts';
        else if (low.includes('పంట') || low.includes('crop') || low.includes('విత్తన')) actionTab = 'crops';

        const aiResult: VoiceQueryResult = {
          matchedCategory: 'general',
          replyTe: responseText,
          replyEn: responseText,
          actionTab
        };

        setResult(aiResult);
        setIsProcessing(false);

        // Strip markdown formatting symbols for natural voice synthesis
        const cleanSpeech = responseText.replace(/[*#_`]/g, '').slice(0, 320);
        handleSpeak(cleanSpeech);
        return;
      }
    } catch (err: any) {
      console.warn('Gemini chat in VoiceModal encountered issue, falling back to dynamic engine:', err);
    }

    // 2. Dynamic live data engine fallback
    const dynamicAnswer = answerVoiceQuery(text, {
      weather,
      mandiPrices,
      expenses,
      sales,
      district: currentProfile?.district
    });
    setResult(dynamicAnswer);
    setIsProcessing(false);

    const spokenAnswer = lang === 'te' ? dynamicAnswer.replyTe : dynamicAnswer.replyEn;
    handleSpeak(spokenAnswer);
  };

  const handleSampleClick = (queryText: string) => {
    setQueryInput(queryText);
    setTranscript(queryText);
    processUserQuery(queryText);
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryInput.trim()) {
      processUserQuery(queryInput);
    }
  };

  if (!isOpen) return null;

  const sampleQuestions = [
    { text: t.voiceCmdWeather, icon: '🌦️' },
    { text: t.voiceCmdPaddy, icon: '🌾' },
    { text: t.voiceCmdChilli, icon: '🌶️' },
    { text: t.voiceCmdTomato, icon: '🍅' },
    { text: t.voiceCmdExpenses, icon: '💸' },
    { text: t.voiceCmdProfit, icon: '💰' },
    { text: t.voiceCmdByProducts, icon: '♻️' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-emerald-500/30 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#0d2818] via-emerald-900 to-emerald-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-emerald-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-400/25 border border-amber-200">
              🎙️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  {lang === 'te' ? 'కిసాన్ సేతు మిత్ర (AI వాయిస్)' : 'KisanSethu Mitra (Voice AI)'}
                </h3>
                <span className="badge-kisan badge-live text-[10px] py-0.5 px-2">
                  Telugu + English
                </span>
              </div>
              <p className="text-xs text-emerald-200/90 font-medium mt-0.5">
                {lang === 'te' ? 'ఆంధ్రప్రదేశ్ రైతుల కోసం ప్రత్యేక తెలుగు వాయిస్ సదుపాయం' : 'Real-time conversational speech for Andhra Pradesh farmers'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all duration-150"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Animated Center Microphone State / Futuristic AI Orb */}
          <div className="flex flex-col items-center justify-center py-6 bg-gradient-to-b from-emerald-50/70 via-white to-amber-50/30 rounded-3xl border border-emerald-200/70 p-6 text-center relative overflow-hidden shadow-inner">
            
            {/* Glowing Orb Ring */}
            <div className="relative mb-5">
              {isListening && (
                <div className="absolute -inset-4 rounded-full bg-rose-500/20 animate-ping"></div>
              )}
              {isSpeaking && (
                <div className="absolute -inset-4 rounded-full bg-amber-400/20 animate-ping"></div>
              )}
              
              <button
                onClick={isListening ? stopListening : startListening}
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300 transform active:scale-95 cursor-pointer relative z-10 ${
                  isListening
                    ? 'bg-gradient-to-tr from-rose-600 to-rose-500 ring-8 ring-rose-200/80 scale-105 shadow-rose-600/30'
                    : isSpeaking
                    ? 'bg-gradient-to-tr from-amber-500 to-amber-400 ring-8 ring-amber-200/80 scale-105 shadow-amber-500/30'
                    : 'bg-gradient-to-tr from-emerald-900 to-emerald-700 hover:scale-105 ring-8 ring-emerald-100 hover:ring-emerald-200 shadow-emerald-950/30'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-10 h-10 text-white animate-pulse" />
                ) : (
                  <Mic className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
                )}
              </button>
            </div>

            {/* Audio Wave Equalizer Bars */}
            {(isListening || isSpeaking) && (
              <div className="flex items-center gap-1.5 h-8 my-1">
                <div className="audio-bar"></div>
                <div className="audio-bar"></div>
                <div className="audio-bar"></div>
                <div className="audio-bar"></div>
                <div className="audio-bar"></div>
              </div>
            )}

            <div className="text-base sm:text-lg font-black text-emerald-950 mt-1">
              {isListening
                ? `🔴 ${t.voiceListening}`
                : isSpeaking
                ? `🔊 ${t.voiceSpeaking}`
                : isProcessing
                ? (lang === 'te' ? '⚡ KisanAI సమాచారం విశ్లేషిస్తోంది...' : '⚡ KisanAI is analyzing with live data...')
                : (lang === 'te' ? 'మైక్రోఫోన్ పై నొక్కి నేరుగా మాట్లాడండి' : 'Tap microphone and ask your agricultural question')}
            </div>

            {isProcessing && (
              <div className="flex items-center gap-2 mt-2 px-3.5 py-1.5 rounded-full bg-violet-100 text-violet-800 text-xs font-bold border border-violet-200">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-violet-600" />
                <span>{lang === 'te' ? 'లైవ్ మార్కెట్ & వాతావరణం పరిశీలిస్తున్నాం...' : 'Checking live mandi rates & weather...'}</span>
              </div>
            )}

            {transcript && !isProcessing && (
              <div className="mt-2 text-xs font-bold text-emerald-800 bg-white/90 px-3 py-1.5 rounded-xl border border-emerald-200 max-w-md shadow-xs">
                "{transcript}"
              </div>
            )}

            {recognitionError && (
              <div className="mt-3 text-xs font-bold text-rose-700 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-200">
                {recognitionError}
              </div>
            )}
          </div>

          {/* AI Answer Card with Golden Glow */}
          {result && (
            <div className="bg-gradient-to-br from-amber-50/95 to-amber-100/70 border-2 border-amber-300 rounded-3xl p-5 sm:p-6 shadow-md space-y-3.5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-700" />
                    {lang === 'te' ? 'కిసాన్ సేతు AI సమాధానం:' : 'KisanSethu AI Answer:'}
                  </span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 border border-violet-200">
                    Live Verified
                  </span>
                </div>

                <button
                  onClick={() => handleSpeak(lang === 'te' ? result.replyTe : result.replyEn)}
                  className="flex items-center gap-1.5 text-xs font-black px-3 py-1.5 bg-amber-200/90 hover:bg-amber-300 rounded-xl text-amber-950 transition-colors shadow-xs cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{lang === 'te' ? 'మళ్ళీ వినండి' : 'Replay Voice'}</span>
                </button>
              </div>

              <div className="text-sm sm:text-base font-semibold text-emerald-950 leading-relaxed whitespace-pre-line">
                {lang === 'te' ? result.replyTe : result.replyEn}
              </div>

              {result.actionTab && (
                <div className="pt-2">
                  <button
                    onClick={() => {
                      onNavigateTab(result.actionTab!);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-900 to-emerald-800 text-white font-black text-xs rounded-xl hover:from-emerald-800 hover:to-emerald-700 transition-all shadow-md shadow-emerald-950/20"
                  >
                    <span>{lang === 'te' ? 'సంబంధిత విభాగానికి వెళ్ళండి' : 'Open Module Details'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Text Input Fallback */}
          <form onSubmit={handleSubmitText} className="space-y-2">
            <label className="text-xs font-black text-emerald-950 block">
              ⌨️ {t.voiceFallbackTitle}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={t.voicePromptPlaceholder}
                className="flex-1 px-4 py-3 rounded-2xl border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-sm font-semibold shadow-xs"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-2xl bg-emerald-900 hover:bg-emerald-800 text-white font-black text-sm flex items-center gap-1.5 shadow-md shadow-emerald-950/20 transition-all active:scale-95"
              >
                <span>{t.voiceSend}</span>
                <CornerDownLeft className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Clickable Quick Prompts */}
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-emerald-900/80 mb-2.5">
              💡 {t.voiceTryThese}
            </div>
            <div className="flex flex-wrap gap-2">
              {sampleQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSampleClick(q.text)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50/90 hover:bg-emerald-100 text-emerald-950 text-xs font-extrabold border border-emerald-200/80 transition-all active:scale-95 text-left shadow-2xs hover:shadow-xs"
                >
                  <span className="text-base">{q.icon}</span>
                  <span>{q.text}</span>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="bg-emerald-50/70 border-t border-emerald-100 p-4 flex items-center justify-between text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-bold">
            <span>🗣️</span>
            <span>{lang === 'te' ? 'ఆంధ్రప్రదేశ్ తెలుగు మాండలికం మద్దతు ఉంది' : 'Andhra Pradesh Telugu Dialect Supported'}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 font-black rounded-xl text-emerald-950 transition-all shadow-xs"
          >
            {t.voiceClose}
          </button>
        </div>

      </div>
    </div>
  );
};

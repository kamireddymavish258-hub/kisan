import React, { useState } from 'react';
import {
  CloudSun,
  TrendingUp,
  BrainCircuit,
  Sprout,
  Wallet,
  Recycle,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Layers,
  ChevronRight,
  ShieldCheck,
  Volume2,
  Sparkles,
  ArrowRight,
  Bot,
  Send
} from 'lucide-react';
import {
  Language,
  UserProfile,
  WeatherForecast,
  Crop,
  MandiPrice,
  Expense,
  SaleRevenue,
  AgriculturalAnnouncement
} from '../../types';
import { translations } from '../../i18n/translations';
import { speakText } from '../../services/speechService';

interface StandardDashboardProps {
  user: UserProfile;
  weather: WeatherForecast;
  crops: Crop[];
  mandiPrices: MandiPrice[];
  expenses: Expense[];
  sales: SaleRevenue[];
  announcements: AgriculturalAnnouncement[];
  lang: Language;
  onNavigateTab: (tabId: string) => void;
  onOpenVoiceModal: () => void;
}

export const StandardDashboard: React.FC<StandardDashboardProps> = ({
  user,
  weather,
  crops,
  mandiPrices,
  expenses,
  sales,
  announcements,
  lang,
  onNavigateTab,
  onOpenVoiceModal
}) => {
  const t = translations[lang];

  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalRev = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const netProfit = totalRev - totalExpense;
  const margin = totalRev > 0 ? ((netProfit / totalRev) * 100).toFixed(1) : '0';

  const totalAcres = crops.reduce((sum, c) => sum + c.cultivationArea, 0);

  const handleSpeak = (text: string) => {
    speakText(text, lang);
  };

  const [quickQuery, setQuickQuery] = useState('');

  const handleAskAi = (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    localStorage.setItem('kisan_pending_ai_query', q);
    onNavigateTab('ai-agent');
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">

      {/* Urgent Announcements Banner (If active) */}
      {announcements.filter(a => a.active).map((ann) => (
        <div
          key={ann.id}
          className={`p-4 sm:p-5 rounded-2xl border flex items-start gap-3.5 shadow-md ${ann.severity === 'urgent'
              ? 'bg-rose-50/95 border-rose-300 text-rose-950'
              : 'bg-amber-50/95 border-amber-300 text-amber-950'
            }`}
        >
          <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${ann.severity === 'urgent' ? 'text-rose-600' : 'text-amber-600'
            }`} />
          <div className="flex-1">
            <div className="font-black text-sm sm:text-base">
              {lang === 'te' ? ann.titleTe : ann.title}
            </div>
            <p className="text-xs sm:text-sm mt-0.5 leading-relaxed font-semibold">
              {lang === 'te' ? ann.contentTe : ann.content}
            </p>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white border border-slate-200 shadow-2xs">
            {ann.severity}
          </span>
        </div>
      ))}

      {/* Main KPI Row: Weather, Farm Acreage, Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* 1. Live Weather Summary Card */}
        <div
          onClick={() => onNavigateTab('weather')}
          className="glass-card p-6 border-2 border-emerald-100 hover:border-emerald-600 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-600 flex items-center gap-1.5">
              <span>🌦️</span> {weather.district} {lang === 'te' ? 'వాతావరణం' : 'Weather'}
            </span>
            <span className="badge-kisan badge-live text-[10px]">
              ● {weather.isLive ? 'LIVE' : 'CACHED'}
            </span>
          </div>

          <div className="flex items-center gap-4 my-3">
            <span className="text-5xl group-hover:scale-105 transition-transform">☀️</span>
            <div>
              <div className="text-3xl sm:text-4xl font-black text-emerald-950">{weather.currentTemp}°C</div>
              <div className="text-xs font-black text-emerald-700">
                {lang === 'te' ? weather.conditionTe : weather.condition}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 text-center py-2.5 border-t border-slate-100 text-xs font-bold text-slate-600 bg-slate-50/60 rounded-xl mt-1">
            <div>💧 {weather.rainProbability}%</div>
            <div>💨 {weather.windSpeed} km/h</div>
            <div>🌡️ {weather.maxTemp}°/{weather.minTemp}°</div>
          </div>
        </div>

        {/* 2. Farm & Crops Overview */}
        <div
          onClick={() => onNavigateTab('crops')}
          className="glass-card p-6 border-2 border-emerald-100 hover:border-emerald-600 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-600 flex items-center gap-1.5">
              <span>🌾</span> {lang === 'te' ? 'సాగు విస్తీర్ణం' : 'Cultivation Overview'}
            </span>
            <span className="text-xs font-black text-emerald-900 bg-emerald-100/70 px-2.5 py-0.5 rounded-md">
              {crops.length} {lang === 'te' ? 'పంటలు' : 'Crops'}
            </span>
          </div>

          <div className="my-3">
            <div className="text-3xl sm:text-4xl font-black text-emerald-950">
              {totalAcres} <span className="text-sm font-bold text-emerald-800">{t.cropsAcres}</span>
            </div>
            <div className="text-xs text-slate-500 font-semibold mt-1 truncate">
              {crops.length > 0
                ? crops.slice(0, 3).map(c => `${lang === 'te' ? c.nameTe.split(' ')[0] : c.cropType} (${c.cultivationArea} ac)`).join(', ')
                : (lang === 'te' ? 'పంటలు నమోదు కాలేదు' : 'No active crops registered')}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs font-black text-emerald-900">
            <span>
              {(() => {
                const readyCrop = crops.find(c => c.stage === 'harvesting');
                if (!readyCrop) return lang === 'te' ? 'పంటల స్థితి చూడండి' : 'Manage Cultivation Stages';
                return lang === 'te' ? `కోతకు సిద్ధంగా: ${readyCrop.nameTe.split(' ')[0]}` : `Harvest Ready: ${readyCrop.name.split(' ')[0]}`;
              })()}
            </span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* 3. Financial KPI Overview */}
        <div
          onClick={() => onNavigateTab('finance')}
          className="glass-card p-6 border-2 border-emerald-100 hover:border-emerald-600 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-600 flex items-center gap-1.5">
              <span>💰</span> {lang === 'te' ? 'నికర లాభం' : 'Net Farm Profit'}
            </span>
            <span className="text-xs font-black text-emerald-900 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Margin {margin}%
            </span>
          </div>

          <div className="my-3">
            <div className={`text-3xl sm:text-4xl font-black ${netProfit >= 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
              {netProfit >= 0 ? `+₹${netProfit.toLocaleString('en-IN')}` : `-₹${Math.abs(netProfit).toLocaleString('en-IN')}`}
            </div>
            <div className="text-xs text-slate-500 font-semibold mt-1">
              ఆదాయం: ₹{totalRev.toLocaleString('en-IN')} • ఖర్చు: ₹{totalExpense.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs font-black text-emerald-900">
            <span>{lang === 'te' ? 'ఖాతా వివరాలు చూడండి' : 'View Financial Ledger'}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

      </div>

      {/* Mandi Rates Ticker Strip */}
      <div className="glass-panel p-6 shadow-md">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <span className="text-xl">📊</span>
            <h3 className="text-base font-black text-emerald-950">
              {lang === 'te' ? 'నేటి మార్కెట్ రేట్లు (AP Mandi Rates)' : "Today's Mandi Price Ticker"}
            </h3>
          </div>
          <button
            onClick={() => onNavigateTab('mandi')}
            className="text-xs font-black text-emerald-800 hover:text-emerald-950 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200 transition-colors"
          >
            {lang === 'te' ? 'అన్ని మార్కెట్లు' : 'View All Yards'} →
          </button>
        </div>

        {mandiPrices.length === 0 ? (
          <div className="p-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center text-xs font-semibold text-slate-500">
            {lang === 'te'
              ? 'ప్రస్తుతం లైవ్ AGMARKNET ధరలు అందుబాటులో లేవు. దయచేసి మండి విభాగంలో సింక్ చేయండి.'
              : 'No live AGMARKNET mandi rates currently loaded. Open Mandi Rates to sync or check agmarknet.gov.in.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {mandiPrices.slice(0, 4).map((m) => (
              <div
                key={m.id}
                onClick={() => onNavigateTab('mandi')}
                className="p-4 rounded-2xl bg-white border border-emerald-100 hover:border-emerald-500 cursor-pointer transition-all shadow-xs hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="text-xs font-bold text-slate-500 truncate">
                    {lang === 'te' ? m.commodityTe : m.commodity}
                  </div>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {m.statusLabel === 'live' ? 'LIVE' : m.statusLabel === 'delayed' ? 'DELAYED' : 'N/A'}
                  </span>
                </div>
                <div className="text-xl font-black text-emerald-950 mt-1">
                  {m.modalPrice != null ? `₹${m.modalPrice.toLocaleString('en-IN')}` : 'Not Available'}
                </div>
                <div className="text-[11px] text-emerald-700 font-bold truncate mt-0.5">
                  {lang === 'te' ? m.marketTe : m.market} • {m.arrivalDate}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* KisanAI Real-Time Market & Farming Advisory Panel */}
      <div className="glass-panel p-6 sm:p-7 shadow-lg border-2 border-violet-200 bg-gradient-to-br from-violet-50/80 via-white to-emerald-50/40 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-violet-900/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900">
                  {lang === 'te' ? 'KisanAI వ్యవసాయ & మార్కెట్ సలహాదారు' : 'KisanAI Market & Crop Advisory'}
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 border border-violet-200">
                  Gemini 1.5 Flash
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {lang === 'te'
                  ? 'లైవ్ మండి ధరలు, వర్ష సూచనలు మరియు మార్కెట్ ట్రెండ్స్ ఆధారంగా స్మార్ట్ నిర్ణయాలు తీసుకోండి'
                  : 'Get personalized selling advice, price trend predictions, and weather-based crop suggestions'}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('ai-agent')}
            className="flex items-center gap-1.5 text-xs font-black text-violet-800 hover:text-violet-950 bg-violet-100 hover:bg-violet-200 px-4 py-2 rounded-xl transition-colors self-start sm:self-auto cursor-pointer border border-violet-200"
          >
            <span>{lang === 'te' ? 'పూర్తి చాట్ తెరవండి' : 'Open Full Agent'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            {
              text: lang === 'te' ? `ఈరోజు ${weather.district} లో మిరప ధర ఎంత? అమ్మాలా?` : `What is chilli price in ${weather.district}? Should I sell?`,
              icon: '🌶️'
            },
            {
              text: lang === 'te' ? 'టమోటా కోత పూర్తయింది, నిల్వ చేయాలా?' : 'Should I store tomatoes or sell immediately?',
              icon: '🍅'
            },
            {
              text: lang === 'te' ? `వర్షం (${weather.rainProbability}%) సూచన ఉంది, పురుగు మందులు చల్లవచ్చా?` : `Rain chance is ${weather.rainProbability}%, safe to spray?`,
              icon: '🌧️'
            },
            {
              text: lang === 'te' ? 'వరికి MSP కనీస మద్దతు ధర ఎంత?' : 'What is the government MSP for Paddy?',
              icon: '🌾'
            }
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => handleAskAi(item.text)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-violet-200 hover:border-violet-400 text-violet-950 hover:bg-violet-50 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer group text-left"
            >
              <span>{item.icon}</span>
              <span>{item.text}</span>
              <ArrowRight className="w-3 h-3 text-violet-400 group-hover:translate-x-0.5 transition-transform" />
            </button>
          ))}
        </div>

        {/* Quick Question Input */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAskAi(quickQuery);
                }
              }}
              placeholder={
                lang === 'te'
                  ? 'ఏదైనా మార్కెట్ లేదా పంట సలహా అడగండి... (ఉదా: మిరప ఎప్పుడు అమ్మాలి?)'
                  : 'Ask any market or farming question... (e.g. When is the best time to sell chilli?)'
              }
              className="w-full bg-white border border-slate-200 focus:border-violet-400 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-300 shadow-xs"
            />
          </div>
          <button
            onClick={() => handleAskAi(quickQuery)}
            disabled={!quickQuery.trim()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-700 hover:from-violet-700 hover:to-indigo-800 text-white font-black text-sm flex items-center gap-1.5 shadow-md shadow-violet-900/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{lang === 'te' ? 'అడగండి' : 'Ask AI'}</span>
          </button>
        </div>
      </div>

      {/* Two Column Section: Active Crops Progress & AI Quick Advisor Highlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">

        {/* Active Crops Lifecycle Tracker (7 cols) */}
        <div className="lg:col-span-7 glass-panel p-6 sm:p-7 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-emerald-950 flex items-center gap-2">
              <Sprout className="w-5 h-5 text-emerald-700" />
              <span>{t.cropsTitle}</span>
            </h3>
            <button
              onClick={() => onNavigateTab('crops')}
              className="text-xs font-black text-emerald-800"
            >
              {lang === 'te' ? 'నిర్వహణ' : 'Manage'} →
            </button>
          </div>

          <div className="space-y-4">
            {crops.map((crop) => (
              <div
                key={crop.id}
                onClick={() => onNavigateTab('crops')}
                className="p-4 rounded-2xl border border-emerald-100 hover:border-emerald-500 cursor-pointer transition-all flex items-center gap-4 bg-white shadow-2xs hover:shadow-xs group"
              >
                <img
                  src={crop.imageUrl}
                  alt={crop.name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-200 flex-shrink-0 group-hover:scale-105 transition-transform"
                />
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm sm:text-base text-emerald-950 truncate">
                      {lang === 'te' ? crop.nameTe : crop.name}
                    </span>
                    <span className="text-xs font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                      {crop.stageProgress}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 font-semibold mt-0.5">
                    {crop.cultivationArea} {t.cropsAcres} • కోత: {crop.expectedHarvestDate}
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 mt-2.5 overflow-hidden border border-slate-200/60">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-emerald-700 h-2.5 rounded-full transition-all duration-500"
                      style={{ width: `${crop.stageProgress}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Selling Recommendation & By-Product Promo (5 cols) */}
        <div className="lg:col-span-5 space-y-6">

          {/* AI Sell Advisor Callout */}
          <div
            onClick={() => onNavigateTab('advisor')}
            className="glass-panel p-6 border-2 border-amber-300 bg-gradient-to-br from-amber-50/60 to-white hover:border-amber-500 cursor-pointer transition-all shadow-md group"
          >
            <div className="flex items-center gap-2 text-xs font-black text-amber-950 uppercase tracking-wider mb-2">
              <BrainCircuit className="w-4 h-4 text-amber-600" />
              <span>AI Sell-Now-or-Wait Advisory</span>
            </div>

            <h4 className="text-lg font-black text-emerald-950">
              {lang === 'te' ? 'టమోటా కోత: ఇప్పుడే అమ్మడం మంచిది' : 'Tomato Harvest: Recommendation - Sell Now'}
            </h4>
            <p className="text-xs text-slate-600 font-semibold mt-1.5 leading-relaxed">
              {lang === 'te'
                ? 'కోల్డ్ స్టోరేజ్ లేకపోవడం మరియు అధిక మురిగిపోయే స్వభావం దృష్ట్యా, మార్కెట్ ధరలు తరుగుదలకు గురికాకముందే విక్రయించండి.'
                : 'Due to perishability and zero cold chain storage on farm, immediate sale yields higher net returns.'}
            </p>

            <div className="mt-4 pt-3 border-t border-amber-200 flex items-center justify-between text-xs font-black text-amber-950">
              <span>వివరాలు చూడండి →</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-200/80 border border-amber-300 shadow-2xs">88% Confidence</span>
            </div>
          </div>

          {/* By-Product Monetization Callout */}
          <div
            onClick={() => onNavigateTab('byproducts')}
            className="glass-panel p-6 border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/50 to-white hover:border-emerald-600 cursor-pointer transition-all shadow-md group"
          >
            <div className="flex items-center gap-2 text-xs font-black text-emerald-950 uppercase tracking-wider mb-2">
              <Recycle className="w-4 h-4 text-emerald-700" />
              <span>By-Product Revenue Opportunity</span>
            </div>

            <h4 className="text-lg font-black text-emerald-950">
              {lang === 'te' ? 'వరి గడ్డి కాల్చకండి • ₹16,000 అదనపు ఆదాయం' : 'Monetize 7 Tons Rice Straw for ₹16,000'}
            </h4>
            <p className="text-xs text-slate-600 font-semibold mt-1.5 leading-relaxed">
              {lang === 'te'
                ? 'మీ 4 ఎకరాల వరి పంట నుండి వచ్చే గడ్డిని బయోమాస్ పవర్ ప్లాంట్లు మరియు విజయ డెయిరీ రైతులకు అమ్మవచ్చు.'
                : 'Connect with verified AP biomass and fodder buyers in Tenali and Guntur.'}
            </p>

            <div className="mt-4 pt-3 border-t border-emerald-200 flex items-center justify-between text-xs font-black text-emerald-950">
              <span>కొనుగోలుదారులను సంప్రదించండి →</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 shadow-2xs">3 Verified Buyers</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

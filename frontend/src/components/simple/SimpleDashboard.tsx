import React from 'react';
import {
  TrendingUp,
  BrainCircuit,
  Volume2,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Layers,
  Sprout,
  CheckCircle2,
  Calendar,
  DollarSign
} from 'lucide-react';
import { Language, UserProfile, Crop, MandiPrice, WeatherForecast } from '../../types';
import { translations } from '../../i18n/translations';
import { speakText } from '../../services/speechService';

function getInitialsColor(name: string): string {
  const colors = [
    'from-emerald-600 to-emerald-800',
    'from-teal-600 to-teal-800',
    'from-cyan-600 to-cyan-800',
    'from-amber-500 to-amber-700',
    'from-orange-500 to-orange-700',
    'from-rose-600 to-rose-800',
    'from-violet-600 to-violet-800',
    'from-indigo-600 to-indigo-800',
    'from-sky-600 to-sky-800'
  ];
  return colors[(name.charCodeAt(0) || 0) % colors.length];
}

function getInitials(name: string): string {
  return name.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '🌾';
}

interface SimpleDashboardProps {
  lang: Language;
  user: UserProfile;
  weather: WeatherForecast;
  crops: Crop[];
  mandiPrices: MandiPrice[];
  onNavigateTab: (tabId: string) => void;
  onOpenAddExpense: () => void;
  onOpenAddSale: () => void;
  onOpenVoiceModal: () => void;
}

export const SimpleDashboard: React.FC<SimpleDashboardProps> = ({
  lang,
  user,
  weather,
  crops,
  mandiPrices,
  onNavigateTab,
  onOpenAddExpense,
  onOpenAddSale,
  onOpenVoiceModal
}) => {
  const t = translations[lang];

  const handleSpeak = (text: string) => {
    speakText(text, lang);
  };

  // Top commodities for quick glance — never guess missing prices
  const paddyRecord = mandiPrices.find(m => m.cropType === 'paddy' && m.modalPrice != null);
  const chilliRecord = mandiPrices.find(m => m.cropType === 'chilli' && m.modalPrice != null);
  const tomatoRecord = mandiPrices.find(m => m.cropType === 'tomato' && m.modalPrice != null);
  const paddyPrice = paddyRecord?.modalPrice ?? null;
  const chilliPrice = chilliRecord?.modalPrice ?? null;
  const tomatoPrice = tomatoRecord?.modalPrice ?? null;

  return (
    <div className="space-y-7 max-w-5xl mx-auto pb-14">
      
      {/* 1. Farmer Welcome Hero Banner */}
      <div className="kisan-hero-card p-6 sm:p-9 text-white relative overflow-hidden shadow-2xl">
        {/* Ambient Decorative Agricultural Patterns */}
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-6 select-none">
          <span className="text-[140px] leading-none">🌾</span>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br ${getInitialsColor(user.name)} border-4 border-amber-400 shadow-xl flex items-center justify-center font-black text-white text-3xl sm:text-4xl select-none`}>
                {getInitials(user.name)}
              </div>
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-[10px] font-black shadow-md">
                ✓
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-300 text-emerald-950 font-black text-xs uppercase tracking-wider shadow-xs">
                  {lang === 'te' ? 'రైతు మిత్రుడు' : 'Verified AP Farmer'}
                </span>
                <span className="text-xs font-semibold text-emerald-200/90 bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15">
                  📍 {user.district} ({user.village})
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {lang === 'te' ? `నమస్కారం, ${user.nameTe} గారు!` : `Welcome, ${user.name}!`}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/85 mt-1 max-w-lg font-medium leading-relaxed">
                {lang === 'te'
                  ? 'కిసాన్ సేతు సులభ శైలికి స్వాగతం. మీ వ్యవసాయ పనుల కోసం కింద ఉన్న పెద్ద ఫోటో కార్డులపై నొక్కండి.'
                  : 'Welcome to KisanSethu visual simple mode. Tap any high-contrast card below to take action.'}
              </p>
            </div>
          </div>

          {/* Spoken Audio Readout Capsule */}
          <button
            onClick={() => {
              const ratePartsTe: string[] = [];
              const ratePartsEn: string[] = [];
              if (paddyPrice != null) {
                ratePartsTe.push(`వరి ధర ${paddyPrice} రూపాయలు`);
                ratePartsEn.push(`Paddy rate is ${paddyPrice} rupees`);
              }
              if (chilliPrice != null) {
                ratePartsTe.push(`మిరప ధర ${chilliPrice} రూపాయలు`);
                ratePartsEn.push(`Chilli is ${chilliPrice} rupees`);
              }
              const ratesSentenceTe = ratePartsTe.length > 0 ? ratePartsTe.join(', ') + '.' : 'లైవ్ మార్కెట్ ధరలు అప్‌డేట్ అవుతున్నాయి.';
              const ratesSentenceEn = ratePartsEn.length > 0 ? ratePartsEn.join(', ') + '.' : 'Live mandi rates are syncing from AGMARKNET.';
              const msg = lang === 'te'
                ? `నమస్కారం ${user.nameTe} గారు. నేడు ${weather.district} లో ఉష్ణోగ్రత ${weather.currentTemp} డిగ్రీలు. ${ratesSentenceTe}`
                : `Hello ${user.name}. Today temperature in ${weather.district} is ${weather.currentTemp} degrees. ${ratesSentenceEn}`;
              handleSpeak(msg);
            }}
            className="flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-400 text-emerald-950 font-black text-sm shadow-xl shadow-amber-400/20 transition-all duration-200 transform hover:scale-[1.03] active:scale-95 self-stretch sm:self-auto justify-center border border-amber-200"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-950/10 flex items-center justify-center">
              <Volume2 className="w-5 h-5 text-emerald-950" />
            </div>
            <div className="text-left">
              <div className="text-[10px] uppercase tracking-wider text-emerald-900/80 font-extrabold leading-none">
                {lang === 'te' ? 'ఆడియో సాయం' : 'Audio Readout'}
              </div>
              <div className="text-sm font-black leading-tight">
                {lang === 'te' ? 'నేటి నివేదిక వినండి' : 'Listen Daily Summary'}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* 2. Visual Weather Highlight Card */}
      <div 
        onClick={() => onNavigateTab('weather')}
        className="glass-panel p-5 sm:p-6 border-2 border-emerald-500/20 hover:border-emerald-500 flex flex-col md:flex-row items-center justify-between gap-6 cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl group"
      >
        <div className="flex items-center gap-5 w-full md:w-auto">
          <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-3xl bg-gradient-to-tr from-amber-100 to-amber-200 border-2 border-amber-300/80 flex items-center justify-center text-4xl sm:text-5xl shadow-md group-hover:scale-105 transition-transform flex-shrink-0">
            ☀️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="badge-kisan badge-live text-[11px] shadow-xs">
                ● {weather.isLive ? 'LIVE AP METEO' : 'VERIFIED'}
              </span>
              <span className="text-xs font-black text-emerald-900">
                {weather.district} {lang === 'te' ? 'వాతావరణం' : 'Weather'}
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-950 mt-1 flex items-baseline gap-2">
              {weather.currentTemp}°C
              <span className="text-sm sm:text-base font-extrabold text-emerald-700">
                ({lang === 'te' ? weather.conditionTe : weather.condition})
              </span>
            </div>
            <div className="text-xs text-slate-700 mt-1.5 flex flex-wrap gap-2.5 font-bold">
              <span className="bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-xl border border-emerald-200/60">
                🌧️ {t.weatherRainProb}: {weather.rainProbability}%
              </span>
              <span className="bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-xl border border-emerald-200/60">
                💨 {t.weatherWind}: {weather.windSpeed} km/h
              </span>
              <span className="bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-xl border border-emerald-200/60">
                💧 {t.weatherHumidity}: {weather.humidity}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-emerald-100">
          <div className="text-left md:text-right">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 block">
              {lang === 'te' ? 'రైతు సాగు సూచన:' : 'Agricultural Spray Advisory:'}
            </span>
            <span className="text-xs font-extrabold text-emerald-950 bg-emerald-100/70 px-2.5 py-1 rounded-lg inline-block mt-0.5 border border-emerald-300/60">
              {lang === 'te' ? 'మందుల పిచికారీకి అనుకూల సమయం ✓' : 'Ideal time for field spraying ✓'}
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpeak(
                lang === 'te'
                  ? `ప్రస్తుత ఉష్ణోగ్రత ${weather.currentTemp} డిగ్రీలు. వర్షం అవకాశం ${weather.rainProbability} శాతం. మందుల పిచికారీకి అనుకూల సమయం.`
                  : `Current temperature is ${weather.currentTemp} degrees with ${weather.rainProbability}% rain probability.`
              );
            }}
            className="w-12 h-12 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-950 flex items-center justify-center transition-colors shadow-xs"
            title="Read aloud"
          >
            <Volume2 className="w-5 h-5 text-emerald-900" />
          </button>
        </div>
      </div>

      {/* KisanAI Visual Assistant Banner */}
      <div
        onClick={() => onNavigateTab('ai-agent')}
        className="p-5 sm:p-6 border-2 border-violet-400/50 hover:border-violet-400 bg-gradient-to-r from-violet-950 via-indigo-950 to-slate-900 text-white flex flex-col md:flex-row items-center justify-between gap-5 cursor-pointer transition-all duration-300 shadow-xl hover:shadow-2xl group rounded-3xl"
      >
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-300 flex items-center justify-center text-3xl shadow-lg flex-shrink-0 group-hover:scale-105 transition-transform text-slate-900">
            🤖
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Google Gemini AI
              </span>
              <span className="text-xs font-bold text-violet-200">
                {lang === 'te' ? 'రైతు మార్కెట్ సలహాదారు' : 'Smart Farming Advisor'}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white mt-1">
              {lang === 'te' ? 'KisanAI ని ఏదైనా అడగండి' : 'Ask KisanAI Anything'}
            </h3>
            <p className="text-xs text-violet-200/90 font-medium mt-0.5">
              {lang === 'te'
                ? 'మార్కెట్ ధరలు, ఎప్పుడు అమ్మాలి, వర్షానికి ఎలాంటి జాగ్రత్తలు తీసుకోవాలి — తెలుగులో సలహాలు!'
                : 'Market trends, best selling dates, weather impact & crop advice in plain language!'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <span className="px-4 py-2.5 rounded-xl bg-white text-violet-950 font-black text-xs group-hover:bg-amber-400 transition-colors flex items-center gap-1.5 shadow-md">
            <span>{lang === 'te' ? 'సలహా అడగండి' : 'Chat with AI'}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </div>

      {/* 3. 4 Jumbo Photographic Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: Mandi Market Prices */}
        <div
          onClick={() => onNavigateTab('mandi')}
          className="jumbo-card group"
        >
          <div className="relative h-48 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80"
              alt="Mandi Prices"
              className="jumbo-card-img"
            />
            <div className="jumbo-card-scrim"></div>
            
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="badge-kisan badge-gold shadow-md">
                📊 {lang === 'te' ? 'నేటి మార్కెట్ ధరలు' : 'AGMARKNET LIVE'}
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
              <h3 className="text-2xl font-black tracking-tight drop-shadow-md">
                {t.simpleActionMandi}
              </h3>
              <p className="text-xs text-emerald-100 font-semibold drop-shadow-sm mt-0.5">
                {t.simpleActionMandiSub}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between flex-1 bg-white">
            {/* Commodity Price Ticker Strip (Null-safe, zero fake numbers) */}
            <div className="grid grid-cols-3 gap-2.5 py-1">
              <div className="bg-emerald-50/80 p-2.5 rounded-2xl border border-emerald-200/60 text-center">
                <div className="text-[11px] font-black text-emerald-900">{lang === 'te' ? 'వరి' : 'Paddy'}</div>
                <div className="text-base font-black text-emerald-950 mt-0.5">
                  {paddyPrice != null ? `₹${paddyPrice.toLocaleString('en-IN')}` : (lang === 'te' ? 'లేవు' : 'N/A')}
                </div>
                <div className="text-[10px] text-emerald-700 font-bold">{paddyPrice != null ? '/క్వింటాల్' : 'AGMARKNET'}</div>
              </div>
              <div className="bg-rose-50/80 p-2.5 rounded-2xl border border-rose-200/60 text-center">
                <div className="text-[11px] font-black text-rose-900">{lang === 'te' ? 'మిరప' : 'Chilli'}</div>
                <div className="text-base font-black text-rose-950 mt-0.5">
                  {chilliPrice != null ? `₹${chilliPrice.toLocaleString('en-IN')}` : (lang === 'te' ? 'లేవు' : 'N/A')}
                </div>
                <div className="text-[10px] text-rose-700 font-bold">{chilliPrice != null ? '/క్వింటాల్' : 'AGMARKNET'}</div>
              </div>
              <div className="bg-amber-50/80 p-2.5 rounded-2xl border border-amber-200/60 text-center">
                <div className="text-[11px] font-black text-amber-900">{lang === 'te' ? 'టమోటా' : 'Tomato'}</div>
                <div className="text-base font-black text-amber-950 mt-0.5">
                  {tomatoPrice != null ? `₹${tomatoPrice.toLocaleString('en-IN')}` : (lang === 'te' ? 'లేవు' : 'N/A')}
                </div>
                <div className="text-[10px] text-amber-700 font-bold">{tomatoPrice != null ? '/క్వింటాల్' : 'AGMARKNET'}</div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-emerald-100/80">
              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                {lang === 'te' ? 'గుంటూరు, విజయవాడ యార్డులు' : 'Guntur & AP Yards'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 group-hover:bg-emerald-900 text-emerald-900 group-hover:text-white font-black text-xs transition-colors duration-200">
                <span>{lang === 'te' ? 'ధరలు చూడండి' : 'View Rates'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: AI Sell-or-Wait Advisor */}
        <div
          onClick={() => onNavigateTab('advisor')}
          className="jumbo-card group"
        >
          <div className="relative h-48 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80"
              alt="AI Sell Advisor"
              className="jumbo-card-img"
            />
            <div className="jumbo-card-scrim"></div>
            
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="badge-kisan badge-gold shadow-md flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-800" />
                {lang === 'te' ? 'AI వ్యవసాయ సలహా' : 'AI DECISION ENGINE'}
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
              <h3 className="text-2xl font-black tracking-tight drop-shadow-md">
                {t.simpleActionAdvisor}
              </h3>
              <p className="text-xs text-amber-100 font-semibold drop-shadow-sm mt-0.5">
                {t.simpleActionAdvisorSub}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between flex-1 bg-white">
            <div className="bg-gradient-to-r from-amber-50 to-amber-100/60 border border-amber-300/80 rounded-2xl p-3.5 flex items-start gap-3">
              <span className="text-2xl flex-shrink-0">💡</span>
              <div className="text-xs leading-snug font-bold text-amber-950">
                {lang === 'te'
                  ? 'టమోటా కోత పూర్తయిందా? వెంటనే అమ్మాలా లేదా కోల్డ్ స్టోరేజ్ లో ఉంచాలా? లాభనష్టాల AI విశ్లేషణ చూడండి.'
                  : 'Harvested crops? Compare immediate mandi payout vs warehousing appreciation before selling.'}
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-amber-100">
              <span className="text-xs font-bold text-amber-900">
                {lang === 'te' ? 'ఖర్చు & నిల్వ కాలిక్యులేటర్' : 'Cost & Storage Matrix'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 group-hover:bg-amber-400 text-amber-950 font-black text-xs transition-colors duration-200">
                <span>{lang === 'te' ? 'సలహా పొందండి' : 'Check Decision'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Record Farm Expense */}
        <div
          onClick={onOpenAddExpense}
          className="jumbo-card group"
        >
          <div className="relative h-48 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80"
              alt="Farm Expenses"
              className="jumbo-card-img"
            />
            <div className="jumbo-card-scrim"></div>
            
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="badge-kisan badge-live shadow-md">
                ✍️ {lang === 'te' ? 'పెట్టుబడి లెక్క' : 'EXPENSE RECORDER'}
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
              <h3 className="text-2xl font-black tracking-tight drop-shadow-md">
                {t.simpleActionAddExpense}
              </h3>
              <p className="text-xs text-emerald-100 font-semibold drop-shadow-sm mt-0.5">
                {t.simpleActionAddExpenseSub}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between flex-1 bg-white">
            <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
              <span className="px-3 py-1.5 bg-emerald-50 rounded-xl text-xs font-black text-emerald-900 border border-emerald-200/60 whitespace-nowrap">
                🌱 విత్తనాలు
              </span>
              <span className="px-3 py-1.5 bg-emerald-50 rounded-xl text-xs font-black text-emerald-900 border border-emerald-200/60 whitespace-nowrap">
                🧪 ఎరువులు
              </span>
              <span className="px-3 py-1.5 bg-emerald-50 rounded-xl text-xs font-black text-emerald-900 border border-emerald-200/60 whitespace-nowrap">
                🚜 ట్రాక్టర్
              </span>
              <span className="px-3 py-1.5 bg-emerald-50 rounded-xl text-xs font-black text-emerald-900 border border-emerald-200/60 whitespace-nowrap">
                👥 కూలీలు
              </span>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-emerald-100/80">
              <span className="text-xs font-bold text-emerald-800">
                {lang === 'te' ? 'సులువుగా ఒక్క ట్యాప్‌తో నమోదు' : 'One-tap visual recording'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 group-hover:bg-emerald-900 text-emerald-900 group-hover:text-white font-black text-xs transition-colors duration-200">
                <span>+ {lang === 'te' ? 'ఖర్చు రాయండి' : 'Add Expense'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: By-Product Extra Income */}
        <div
          onClick={() => onNavigateTab('byproducts')}
          className="jumbo-card group"
        >
          <div className="relative h-48 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=900&q=80"
              alt="By Product Income"
              className="jumbo-card-img"
            />
            <div className="jumbo-card-scrim"></div>
            
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="badge-kisan badge-gold shadow-md">
                💰 {lang === 'te' ? 'అదనపు సంపాదన' : 'EXTRA VALUE RECOVERY'}
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
              <h3 className="text-2xl font-black tracking-tight drop-shadow-md">
                {t.simpleActionByProducts}
              </h3>
              <p className="text-xs text-amber-100 font-semibold drop-shadow-sm mt-0.5">
                {t.simpleActionByProductsSub}
              </p>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between flex-1 bg-white">
            <div className="bg-emerald-50/90 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🌾</span>
                <div>
                  <div className="text-xs font-black text-emerald-950">
                    {lang === 'te' ? 'వరి గడ్డి & ఊక విలువ' : 'Paddy Straw & Husk Monetization'}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-bold">
                    {lang === 'te' ? 'ఎకరానికి సుమారు ₹4,000 అదనపు ఆదాయం' : 'Earn ~₹4,000 extra per acre'}
                  </div>
                </div>
              </div>
              <span className="text-xs font-black text-emerald-900 bg-white px-2.5 py-1 rounded-xl border border-emerald-300 shadow-xs">
                3 AP Buyers
              </span>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-emerald-100/80">
              <span className="text-xs font-bold text-emerald-800">
                {lang === 'te' ? 'కాలుష్యం వద్దు - లాభం పొందండి' : 'Zero burning - higher profits'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 group-hover:bg-emerald-900 text-emerald-900 group-hover:text-white font-black text-xs transition-colors duration-200">
                <span>{lang === 'te' ? 'కొనుగోలుదారులు' : 'Buyers Directory'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* 4. Active Crops Showcase */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🌱</span>
              <h3 className="text-xl font-black text-emerald-950">
                {t.simpleActionCrops}
              </h3>
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {t.simpleActionCropsSub}
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('crops')}
            className="text-xs font-black text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-200 transition-colors flex items-center gap-1"
          >
            {lang === 'te' ? 'అన్ని పంటలు' : 'Manage All'} →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {crops.length === 0 ? (
            <div
              onClick={() => onNavigateTab('crops')}
              className="col-span-full p-8 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-center cursor-pointer transition-colors"
            >
              <div className="text-3xl mb-2">🌱</div>
              <p className="font-extrabold text-emerald-950 text-sm">
                {lang === 'te' ? 'ఇంకా పంటలు నమోదు కాలేదు. మొదటి పంటను నమోదు చేసుకోండి' : 'No crops registered yet. Tap to add your first crop!'}
              </p>
              <span className="inline-block mt-2 text-xs font-black text-white bg-emerald-800 px-3.5 py-1.5 rounded-xl shadow-xs">
                + {lang === 'te' ? 'కొత్త పంట నమోదు' : 'Add First Crop'}
              </span>
            </div>
          ) : (
            crops.map((c) => (
              <div
                key={c.id}
                onClick={() => onNavigateTab('crops')}
                className="rounded-2xl border border-emerald-200/80 p-3.5 hover:border-emerald-600 transition-all duration-200 cursor-pointer bg-white hover:bg-emerald-50/40 flex items-center gap-3.5 shadow-xs hover:shadow-md group"
              >
                <img
                  src={c.imageUrl}
                  alt={c.name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-200 group-hover:scale-105 transition-transform"
                />
                <div className="flex-1 overflow-hidden">
                  <div className="font-black text-emerald-950 text-sm truncate">
                    {lang === 'te' ? c.nameTe : c.name}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500 mt-0.5">
                    📍 {c.cultivationArea} {t.cropsAcres}
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden border border-slate-200/60">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-emerald-700 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${c.stageProgress}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};

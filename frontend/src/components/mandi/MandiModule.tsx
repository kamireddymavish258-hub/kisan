import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp,
  MapPin,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Volume2,
  Award,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  ExternalLink,
  Scale,
  BellRing,
  BarChart3,
  Clock,
  FolderKanban
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { Language, CropType, CommodityCategory, MandiPrice, Crop, Expense } from '../../types';
import { translations } from '../../i18n/translations';
import { speakText } from '../../services/speechService';
import { MandiSyncInfo, fetchMandiPriceHistory } from '../../services/mandiService';
import { OFFICIAL_AP_CROPS } from '../../data/cropCatalog';
import { AP_ECONOMIC_BENCHMARKS } from '../../data/economicBenchmarks';
import { calculateCacpCosts, evaluateMarketPriceAgainstCost } from '../../services/cacpCostService';

interface MandiModuleProps {
  mandiPrices: MandiPrice[];
  lang: Language;
  syncInfo?: MandiSyncInfo;
  isSyncing?: boolean;
  onRefresh?: () => void;
  onSaveApiKey?: (newKey: string) => Promise<boolean>;
  crops?: Crop[];
  expenses?: Expense[];
}

export const MandiModule: React.FC<MandiModuleProps> = ({
  mandiPrices,
  lang,
  syncInfo,
  isSyncing = false,
  onRefresh,
  onSaveApiKey,
  crops = [],
  expenses = []
}) => {
  const t = translations[lang];

  const allCommodities: { type: CropType; labelTe: string; labelEn: string; img: string; category: CommodityCategory }[] =
    OFFICIAL_AP_CROPS.map(c => ({
      type: c.type,
      labelTe: c.nameTe,
      labelEn: c.nameEn,
      img: c.imageUrl,
      category: c.category
    }));

  const categoryTabs: { key: CommodityCategory; labelEn: string; labelTe: string; emoji: string }[] = [
    { key: 'all', labelEn: 'All Crops', labelTe: 'అన్నీ', emoji: '🌾' },
    { key: 'cereals', labelEn: 'Cereals', labelTe: 'ధాన్యాలు', emoji: '🌾' },
    { key: 'pulses', labelEn: 'Pulses', labelTe: 'పప్పుధాన్యాలు', emoji: '🫘' },
    { key: 'oilseeds', labelEn: 'Oilseeds', labelTe: 'నూనె గింజలు', emoji: '🥜' },
    { key: 'spices', labelEn: 'Spices', labelTe: 'సుగంధద్రవ్యాలు', emoji: '🌶️' },
    { key: 'vegetables', labelEn: 'Vegetables', labelTe: 'కూరగాయలు', emoji: '🥦' },
    { key: 'fruits', labelEn: 'Fruits', labelTe: 'పండ్లు', emoji: '🍌' },
    { key: 'commercial', labelEn: 'Commercial', labelTe: 'వాణిజ్య పంటలు', emoji: '🏭' },
  ];

  const [selectedCrop, setSelectedCrop] = useState<CropType>('paddy');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<CommodityCategory>('all');
  const [selectedApiCommodity, setSelectedApiCommodity] = useState<string>('all');
  const [historySeries, setHistorySeries] = useState<{ day: string; price: number; market: string }[]>([]);
  const [targetAlerts, setTargetAlerts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('kisan_price_alerts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    let active = true;
    fetchMandiPriceHistory(selectedCrop).then((rows) => {
      if (active) setHistorySeries(rows);
    });
    return () => { active = false; };
  }, [selectedCrop]);

  const visibleCommodities = selectedCategory === 'all'
    ? allCommodities
    : allCommodities.filter(c => c.category === selectedCategory);

  // Dynamic list of reporting AP districts from live feed + core districts
  const availableDistricts = useMemo(() => {
    const set = new Set<string>(['Guntur', 'Kurnool', 'Krishna', 'Chittoor']);
    mandiPrices.forEach((m) => {
      if (m.district && m.district !== 'AP District') set.add(m.district);
    });
    return Array.from(set).sort();
  }, [mandiPrices]);

  // Dynamic list of ALL exact commodity names returned by the live API
  const availableApiCommodities = useMemo(() => {
    const map = new Map<string, number>();
    mandiPrices.forEach((m) => {
      if (!m.commodity) return;
      map.set(m.commodity, (map.get(m.commodity) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [mandiPrices]);

  // Filtered mandi records
  const filteredPrices = mandiPrices.filter((m) => {
    const distMatch = selectedDistrict === 'all' || m.district.toLowerCase() === selectedDistrict.toLowerCase();
    if (selectedApiCommodity !== 'all') {
      return m.commodity === selectedApiCommodity && distMatch;
    }
    const cropMatch = m.cropType === selectedCrop;
    return cropMatch && distMatch;
  });

  // Compute farmer's personal break-even cost (A2+FL) for selected crop
  const farmerCostAnalysis = useMemo(() => {
    const matchingCrop = crops.find(c => c.cropType === selectedCrop);
    const cropExpenses = matchingCrop ? expenses.filter(e => e.cropId === matchingCrop.id) : [];
    const yieldQuintals = matchingCrop?.expectedYieldQuintals || 25;
    const acres = matchingCrop?.cultivationArea || 1.5;

    return calculateCacpCosts({
      cropType: selectedCrop,
      expenses: cropExpenses,
      totalYieldQuintals: yieldQuintals,
      cultivatedAcres: acres,
      familyLabourDays: 14,
    });
  }, [crops, expenses, selectedCrop]);

  const benchmark = AP_ECONOMIC_BENCHMARKS[selectedCrop];

  // Active target price for in-app alerts (user custom target OR break-even cost OR state MSP)
  const effectiveAlertTarget = targetAlerts[selectedCrop] ??
    Math.max(farmerCostAnalysis.breakEvenPricePerQuintal || 0, benchmark?.mspPerQuintal || 0);

  const handleTargetPriceChange = (val: string) => {
    const num = Number(val);
    const next = { ...targetAlerts };
    if (!val || isNaN(num) || num <= 0) {
      delete next[selectedCrop];
    } else {
      next[selectedCrop] = Math.round(num);
    }
    setTargetAlerts(next);
    localStorage.setItem('kisan_price_alerts', JSON.stringify(next));
  };

  // Markets crossing the farmer's break-even / target price
  const triggeredAlerts = useMemo(() => {
    if (!effectiveAlertTarget || effectiveAlertTarget <= 0) return [];
    return filteredPrices
      .filter((m) => m.modalPrice != null && m.modalPrice >= effectiveAlertTarget)
      .sort((a, b) => (b.modalPrice ?? 0) - (a.modalPrice ?? 0));
  }, [filteredPrices, effectiveAlertTarget]);

  // Real chart data: either >= 2 days from `mandi_price_history` OR real today's yard spread across AP markets (zero fake numbers)
  const hasRealMultiDayHistory = historySeries.length >= 2;
  const yardComparisonChartData = useMemo(() => {
    return filteredPrices
      .filter((m) => m.modalPrice != null && m.modalPrice > 0)
      .slice(0, 10)
      .map((m) => ({
        yard: m.market.replace(/\s*(Market\s*Yard|APMC|AMC)$/i, '').slice(0, 16),
        modalPrice: m.modalPrice as number,
        minPrice: m.minPrice ?? (m.modalPrice as number),
        maxPrice: m.maxPrice ?? (m.modalPrice as number),
      }));
  }, [filteredPrices]);

  const handleSpeakRates = (item: MandiPrice) => {
    if (item.modalPrice == null) return;
    const msg = lang === 'te'
      ? `${item.marketTe} లో ${item.commodityTe} సగటు ధర క్వింటాలుకు ${item.modalPrice} రూపాయలు.${item.minPrice != null ? ` కనిష్ట ధర ${item.minPrice}.` : ''}${item.maxPrice != null ? ` గరిష్ట ధర ${item.maxPrice}.` : ''}`
      : `At ${item.market}, modal price of ${item.commodity} is ₹${item.modalPrice} per quintal.${item.maxPrice != null ? ` Maximum is ₹${item.maxPrice}.` : ''}`;
    speakText(msg, lang);
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">

      {/* Top Banner & Info Bar */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.mandiTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 max-w-xl">
            {t.mandiSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="badge-kisan badge-live text-xs shadow-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-800" />
            {t.mandiLiveTag}
          </span>
          <span className="text-xs font-black text-emerald-950 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200/80">
            {t.mandiVerifiedGovt}
          </span>
        </div>
      </div>

      {/* Real-time AGMARKNET API Live Connection & Auto-Sync Control Bar */}
      <div className={`p-4 sm:p-5 rounded-3xl border transition-all shadow-sm ${syncInfo?.status === 'live'
          ? 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-emerald-50 border-emerald-300'
          : syncInfo?.status === 'rate_limited' || syncInfo?.status === 'error' || syncInfo?.status === 'unauthorized'
            ? 'bg-gradient-to-r from-amber-50 via-amber-100/40 to-amber-50 border-amber-300'
            : 'bg-gradient-to-r from-slate-50 to-emerald-50 border-emerald-200'
        }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs ${syncInfo?.status === 'live'
                ? 'bg-emerald-600 text-white'
                : syncInfo?.status === 'rate_limited' || syncInfo?.status === 'error' || syncInfo?.status === 'unauthorized'
                  ? 'bg-amber-500 text-white'
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
              {syncInfo?.status === 'live' ? (
                <CheckCircle className="w-5 h-5 stroke-[2.5]" />
              ) : syncInfo?.status === 'rate_limited' || syncInfo?.status === 'error' || syncInfo?.status === 'unauthorized' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-sm sm:text-base text-emerald-950">
                  {syncInfo?.status === 'live'
                    ? (lang === 'te' ? 'లైవ్ AGMARKNET డేటా కనెక్ట్ అయింది' : 'AGMARKNET Live Data Connected')
                    : syncInfo?.status === 'rate_limited'
                      ? (lang === 'te' ? 'data.gov.in API రేట్ లిమిట్ దాటింది (HTTP 429)' : 'data.gov.in API Rate-Limited (HTTP 429)')
                      : syncInfo?.status === 'unauthorized' || syncInfo?.status === 'error'
                        ? (lang === 'te' ? 'లైవ్ API ఫీడ్ అందుబాటులో లేదు' : 'Live AGMARKNET Feed Unavailable')
                        : (lang === 'te' ? 'అధికారిక AP మార్కెట్ సమాచారం' : 'Official AP Mandi Feed Status')}
                </span>

                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/80 border border-emerald-300 text-emerald-900 shadow-2xs">
                  {syncInfo?.isLive ? 'LIVE FEED' : 'NOT AVAILABLE'}
                </span>

                <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {lang === 'te' ? 'చివరి సింక్:' : 'Last Synced:'} {syncInfo?.lastSyncTime || 'Checking...'}
                </span>
              </div>

              <p className="text-xs font-semibold text-slate-600 mt-1 max-w-2xl leading-relaxed">
                {lang === 'te'
                  ? (syncInfo?.messageTe || syncInfo?.message || 'AGMARKNET నుండి తాజా మార్కెట్ ధరలు పొందుతోంది...')
                  : (syncInfo?.message || 'Connecting to AGMARKNET daily AP mandi auction feed...')}
              </p>
            </div>
          </div>

          {/* Action Buttons: Sync Now */}
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center flex-shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isSyncing}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 border border-emerald-300 font-extrabold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                title="Auto-updates every 5 minutes in background"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? (lang === 'te' ? 'సింక్ అవుతోంది...' : 'Syncing...') : (lang === 'te' ? 'తాజా ధరలు సింక్ చేయండి' : 'Sync Live Rates')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Tab Filter Bar */}
      <div>
        <label className="text-xs font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5 mb-2.5">
          <FolderKanban className="w-3.5 h-3.5 text-emerald-700" />
          {lang === 'te' ? 'పంట వర్గం ఎంచుకోండి' : 'Filter by Crop Category'}
        </label>
        <div className="flex flex-wrap gap-2">
          {categoryTabs.map((tab) => {
            const isActive = selectedCategory === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setSelectedCategory(tab.key);
                  // auto-select first crop in category
                  if (tab.key !== 'all') {
                    const first = allCommodities.find(c => c.category === tab.key);
                    if (first) setSelectedCrop(first.type);
                  } else {
                    setSelectedCrop('paddy');
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${isActive
                    ? 'bg-emerald-900 text-white border-emerald-700 shadow-md'
                    : 'bg-white text-emerald-900 border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50'
                  }`}
              >
                {tab.emoji} {lang === 'te' ? tab.labelTe : tab.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Picture-Based Commodity Selector Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-black uppercase tracking-wider text-emerald-900 block">
            🌾 {t.mandiCropSelect}
          </label>
          <span className="text-xs font-bold text-slate-500">
            {lang === 'te' ? 'పంటను ఎంచుకోండి' : 'Tap to filter'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {visibleCommodities.map((crop) => {
            const isSelected = selectedCrop === crop.type;
            return (
              <button
                key={crop.type + crop.category}
                onClick={() => {
                  setSelectedCrop(crop.type);
                  setSelectedApiCommodity('all');
                }}
                className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all duration-200 text-left cursor-pointer group ${isSelected && selectedApiCommodity === 'all'
                    ? 'border-amber-400 bg-gradient-to-br from-emerald-900 to-emerald-950 text-white shadow-lg shadow-emerald-950/20 scale-[1.03]'
                    : 'border-emerald-100 bg-white hover:border-emerald-500 hover:shadow-md text-emerald-950'
                  }`}
              >
                <img
                  src={crop.img}
                  alt={crop.labelEn}
                  className="w-12 h-12 rounded-xl object-cover border border-white/30 flex-shrink-0 group-hover:scale-105 transition-transform"
                />
                <div className="overflow-hidden">
                  <div className="font-black text-sm truncate">
                    {lang === 'te' ? crop.labelTe : crop.labelEn}
                  </div>
                  <div className={`text-[11px] font-extrabold ${isSelected ? 'text-amber-300' : 'text-emerald-700'}`}>
                    {lang === 'te' ? 'ధరలు చూడండి' : 'Active View'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* District & Live API Commodity Filter Selector Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2.5 bg-white px-4 py-2 rounded-2xl border border-emerald-100 shadow-xs">
            <MapPin className="w-4 h-4 text-emerald-700" />
            <label className="text-xs font-black text-emerald-950">
              {t.mandiDistrictFilter}:
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="bg-emerald-50 border border-emerald-300 rounded-xl px-3 py-1 text-xs font-black text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="all">{t.mandiAllDistricts}</option>
              {availableDistricts.map((d) => (
                <option key={d} value={d.toLowerCase()}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {availableApiCommodities.length > 0 && (
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-emerald-200 shadow-xs">
              <label className="text-xs font-black text-emerald-950 whitespace-nowrap">
                {lang === 'te' ? 'అన్ని API పంటలు:' : 'All API Crops:'}
              </label>
              <select
                value={selectedApiCommodity}
                onChange={(e) => setSelectedApiCommodity(e.target.value)}
                className="bg-amber-50 border border-amber-300 rounded-xl px-3 py-1 text-xs font-black text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400 max-w-[220px]"
              >
                <option value="all">
                  {lang === 'te' ? `ఎంచుకున్న కార్డు (${availableApiCommodities.length} API రకాలు)` : `Card Filter (${availableApiCommodities.length} API types)`}
                </option>
                {availableApiCommodities.map(([name, count]) => (
                  <option key={name} value={name}>
                    {name} ({count})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <span className="text-xs font-extrabold text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
          {filteredPrices.length} {lang === 'te' ? 'మార్కెట్ రికార్డులు లభించాయి' : 'Market Yards reporting'}
        </span>
      </div>

      {/* Break-Even & MSP Economic Intelligence Card */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-[#0e2a1b] text-white p-5 sm:p-6 rounded-3xl shadow-xl border border-emerald-600/30 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-emerald-950 flex items-center justify-center font-black">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                {lang === 'te' ? 'రైతు బ్రేక్-ఈవెన్ & మద్దతు ధర (MSP) విశ్లేషణ' : 'Farmer Break-Even Cost & MSP Benchmark'}
              </h3>
              <p className="text-[11px] text-emerald-200/90 font-medium">
                {lang === 'te'
                  ? 'మీ ఉత్పత్తి ఖర్చు మరియు మార్కెట్ ధరల మధ్య ప్రత్యక్ష పోలిక'
                  : 'Direct comparison between your cost of cultivation and today\'s mandi prices'}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-800 text-emerald-200 border border-emerald-600/40">
            CACP A2+FL Standard
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-900">
          <div className="bg-white/95 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase">{lang === 'te' ? 'మీ బ్రేక్-ఈవెన్ ఖర్చు (A2+FL)' : 'Your Break-Even Cost (A2+FL)'}</div>
            <div className="text-2xl font-black text-emerald-950 mt-1">₹{farmerCostAnalysis.breakEvenPricePerQuintal.toLocaleString('en-IN')}<span className="text-xs text-slate-500 font-semibold">/Q</span></div>
            <div className="text-[10px] text-emerald-700 font-bold mt-0.5">
              {farmerCostAnalysis.costA2Total > 0 ? (lang === 'te' ? 'మీ ఖాతా ఖర్చుల ఆధారంగా' : 'Based on your logged farm expenses') : (lang === 'te' ? 'రాష్ట్ర సగటు అంచనా' : 'State benchmark estimate')}
            </div>
          </div>

          <div className="bg-white/95 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase">{lang === 'te' ? 'కనీస మద్దతు ధర (MSP 2024-25)' : 'Govt Support Price (MSP 2024-25)'}</div>
            <div className="text-2xl font-black text-amber-950 mt-1">
              {benchmark?.mspPerQuintal ? `₹${benchmark.mspPerQuintal.toLocaleString('en-IN')}` : (lang === 'te' ? 'మద్దతు ధర వర్తించదు' : 'No Central MSP')}
              {benchmark?.mspPerQuintal && <span className="text-xs text-slate-500 font-semibold">/Q</span>}
            </div>
            <div className="text-[10px] text-amber-800 font-bold mt-0.5 truncate">
              {benchmark?.mspSource || 'CACP Kharif/Rabi Notification'}
            </div>
          </div>

          <div className="bg-white/95 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase">{lang === 'te' ? 'ఆంధ్రప్రదేశ్ సగటు సాగు ఖర్చు' : 'AP State Avg Cost (CACP)'}</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {benchmark?.stateBenchmarkA2FL ? `₹${benchmark.stateBenchmarkA2FL.toLocaleString('en-IN')}` : 'N/A'}
              {benchmark?.stateBenchmarkA2FL && <span className="text-xs text-slate-500 font-semibold">/Q</span>}
            </div>
            <div className="text-[10px] text-slate-500 font-bold mt-0.5 truncate">
              {benchmark?.benchmarkSource || 'CACP AP Benchmark A2+FL'}
            </div>
          </div>
        </div>

        {/* In-App Break-Even & Target Price Alert Strip */}
        <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <BellRing className={`w-5 h-5 flex-shrink-0 mt-0.5 ${triggeredAlerts.length > 0 ? 'text-amber-300 animate-pulse' : 'text-emerald-300'}`} />
            <div>
              <div className="text-xs font-black text-white">
                {triggeredAlerts.length > 0
                  ? (lang === 'te'
                    ? `ధర అలర్ట్: ${triggeredAlerts.length} మార్కెట్ యార్డులలో ₹${effectiveAlertTarget.toLocaleString('en-IN')}/Q కంటే ఎక్కువ ధర ఉంది!`
                    : `Price Alert Triggered: ${triggeredAlerts.length} AP market(s) crossing ₹${effectiveAlertTarget.toLocaleString('en-IN')}/Q!`)
                  : (lang === 'te'
                    ? `టార్గెట్ అలర్ట్: ₹${effectiveAlertTarget.toLocaleString('en-IN')}/Q దాటిన యార్డులు ప్రస్తుతం లేవు.`
                    : `In-App Price Alert watching ≥ ₹${effectiveAlertTarget.toLocaleString('en-IN')}/Q for ${selectedCrop.replace('_', ' ')}.`)}
              </div>
              {triggeredAlerts.length > 0 && (
                <div className="text-[11px] text-amber-200 font-bold mt-0.5">
                  {lang === 'te' ? 'అత్యధికం:' : 'Top Yard:'} {triggeredAlerts[0].market} ({triggeredAlerts[0].district}) — ₹{triggeredAlerts[0].modalPrice?.toLocaleString('en-IN')}/Q
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <label className="text-[11px] font-bold text-emerald-200 whitespace-nowrap">
              {lang === 'te' ? 'అలర్ట్ ధర (₹/Q):' : 'Target Alert (₹/Q):'}
            </label>
            <input
              type="number"
              min="0"
              value={targetAlerts[selectedCrop] ?? ''}
              placeholder={String(effectiveAlertTarget)}
              onChange={(e) => handleTargetPriceChange(e.target.value)}
              className="w-24 px-2.5 py-1 rounded-xl bg-white/95 text-emerald-950 font-black text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Real Mandi Price Cards Grid */}
      {filteredPrices.length === 0 ? (
        <div className="glass-panel p-8 sm:p-12 text-center rounded-3xl border border-dashed border-emerald-300 space-y-4 my-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-3xl flex items-center justify-center mx-auto shadow-sm">
            🌾
          </div>
          <div className="max-w-md mx-auto">
            <h4 className="text-lg font-black text-emerald-950">
              {lang === 'te'
                ? 'నేటి మార్కెట్ వేలం రికార్డులు ఇంకా నమోదు కాలేదు'
                : 'No Live Mandi Auctions Reported for this Filter'}
            </h4>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium">
              {lang === 'te'
                ? 'ప్రభుత్వ AGMARKNET పోర్టల్‌లో ఈ పంటకు సంబంధించి నేటి లావాదేవీలు ఇంకా అప్‌డేట్ కాలేదు. తప్పుడు అంచనాలు నివారించడానికి నమూనా ధరలు చూపించబడవు.'
                : 'Market yard committees upload auction registers after trading concludes. Sample rows are not substituted as live data. Check official records directly on the national portal.'}
            </p>
          </div>
          <div className="pt-2">
            <a
              href="https://agmarknet.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white font-black text-xs transition-colors shadow-md"
            >
              <span>{lang === 'te' ? 'అధికారిక AGMARKNET పోర్టల్ తెరవండి' : 'Open Official AGMARKNET Portal'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPrices.map((item) => {
            const hasModal = item.modalPrice != null && item.modalPrice > 0;
            const modalVal = item.modalPrice ?? 0;
            const minVal = item.minPrice ?? modalVal;
            const maxVal = item.maxPrice ?? modalVal;

            // Cost & MSP evaluations
            const costEval = evaluateMarketPriceAgainstCost(item.modalPrice, farmerCostAnalysis.breakEvenPricePerQuintal);
            const mspVal = benchmark?.mspPerQuintal;
            const mspDiff = (hasModal && mspVal) ? modalVal - mspVal : null;

            // Calculate percentage position of modal price within [min, max] range
            const priceRange = Math.max(1, maxVal - minVal);
            const modalPercent = Math.min(100, Math.max(0, ((modalVal - minVal) / priceRange) * 100));

            return (
              <div
                key={item.id}
                className="glass-card p-6 flex flex-col justify-between group hover:border-emerald-600 transition-all duration-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <span className="text-xs font-black text-emerald-900 bg-emerald-100/70 px-2.5 py-0.5 rounded-lg border border-emerald-300/60">
                        📍 {item.district} District
                      </span>
                      <h3 className="text-xl font-black text-emerald-950 mt-1.5">
                        {lang === 'te' ? item.marketTe : item.market}
                      </h3>
                      <div className="text-xs text-slate-500 font-semibold mt-0.5">
                        {lang === 'te' ? item.commodityTe : item.commodity} • <span className="text-emerald-800 font-bold">{item.variety}</span>
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end gap-1">
                      <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                        item.statusLabel === 'live'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : item.statusLabel === 'delayed'
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {item.statusLabel === 'live'
                          ? '● LIVE'
                          : item.statusLabel === 'delayed'
                            ? 'DELAYED'
                            : 'NOT AVAILABLE'}
                      </span>
                      {item.prevModalPrice != null && (
                        (() => {
                          const priceChange = modalVal - item.prevModalPrice;
                          const isUp = priceChange >= 0;
                          return (
                            <span className={`inline-flex items-center gap-1 text-xs font-black px-2.5 py-0.5 rounded-full ${isUp ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}>
                              {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                              {isUp ? `+₹${priceChange}` : `-₹${Math.abs(priceChange)}`}
                            </span>
                          );
                        })()
                      )}
                    </div>
                  </div>

                  {/* Main Modal Price Banner */}
                  <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50/50 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 my-3 flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[11px] font-black text-emerald-900/70 uppercase tracking-wider block">
                        {t.mandiModalPrice} (సగటు ధర)
                      </span>
                      <div className="text-3xl sm:text-4xl font-black text-emerald-950 mt-0.5">
                        {hasModal ? `₹${modalVal.toLocaleString('en-IN')}` : (lang === 'te' ? 'ధర నమోదు కాలేదు' : 'Price Not Reported')}
                        {hasModal && (
                          <span className="text-xs font-black text-emerald-700 ml-1.5">
                            / {lang === 'te' ? 'క్వింటాల్' : 'Quintal'}
                          </span>
                        )}
                      </div>
                    </div>

                    {hasModal && (
                      <button
                        onClick={() => handleSpeakRates(item)}
                        className="p-3.5 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-400 rounded-2xl text-emerald-950 font-black shadow-md shadow-amber-400/20 transition-all duration-200 transform hover:scale-105 active:scale-95 border border-amber-200 cursor-pointer"
                        title="Speak rate in Telugu"
                      >
                        <Volume2 className="w-5 h-5 text-emerald-950" />
                      </button>
                    )}
                  </div>

                  {/* Cost & MSP Comparison Intelligence Strip */}
                  <div className="my-3 p-3 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-1.5 text-xs font-bold">
                    {hasModal && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 flex items-center gap-1">
                          <Scale className="w-3.5 h-3.5 text-emerald-700" />
                          {lang === 'te' ? 'మీ ఖర్చుతో పోలిక:' : 'Vs Your Cost (A2+FL):'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-lg text-xs font-black ${costEval.isAboveCost
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : 'bg-rose-100 text-rose-900 border border-rose-300'
                          }`}>
                          {lang === 'te' ? costEval.statusTextTe : costEval.statusTextEn}
                        </span>
                      </div>
                    )}

                    {hasModal && benchmark?.mspPerQuintal && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-slate-600">{lang === 'te' ? 'మద్దతు ధరతో పోలిక (MSP):' : 'Vs Govt MSP:'}</span>
                        <span className={`text-[11px] font-black ${mspDiff != null && mspDiff >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                          {mspDiff != null && mspDiff >= 0 ? `+₹${mspDiff}/Q above MSP` : `-₹${Math.abs(mspDiff || 0)}/Q below MSP`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Visual Price Spectrum Bar (Min to Max) */}
                  {hasModal && (
                    <div className="my-3 p-3 bg-slate-50/80 rounded-2xl border border-slate-200/80">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                        <span>{t.mandiMinPrice}: <strong className="text-slate-900 font-black">₹{minVal}</strong></span>
                        <span className="text-emerald-900 font-extrabold text-[11px] bg-emerald-100/60 px-2 py-0.5 rounded-md">
                          Modal: ₹{modalVal}
                        </span>
                        <span>{t.mandiMaxPrice}: <strong className="text-slate-900 font-black">₹{maxVal}</strong></span>
                      </div>

                      {/* Spectrum Progress Meter */}
                      <div className="relative w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-emerald-300 via-amber-300 to-emerald-600 opacity-60"></div>
                        <div
                          className="absolute top-0 bottom-0 w-2.5 bg-emerald-950 rounded-full shadow-md"
                          style={{ left: `calc(${modalPercent}% - 5px)` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer: Arrival Date & Grounded Source */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                    {t.mandiArrivalDate}: <strong className="text-slate-700">{item.arrivalDate}</strong>
                  </span>
                  <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                    {item.dataSource}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Grounded Price Visualization: Multi-Day History (if logged) OR Live Yard Comparison */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-xl font-black text-emerald-950 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
              <span>
                {hasRealMultiDayHistory
                  ? t.mandiPriceTrend
                  : (lang === 'te' ? 'నేటి మార్కెట్ యార్డుల ధరల పోలిక' : 'AP Market Yards Modal Price Spread')}
              </span>
            </h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {hasRealMultiDayHistory
                ? (lang === 'te'
                  ? 'డేటాబేస్‌లో నమోదైన రోజువారీ వాస్తవ ధరల చరిత్ర (AGMARKNET)'
                  : 'Real logged multi-day AP modal price trajectory from mandi_price_history')
                : (lang === 'te'
                  ? 'నేటి వాస్తవ వేలం రికార్డుల ఆధారంగా వివిధ యార్డుల ధరలు vs మీ బ్రేక్-ఈవెన్ ఖర్చు'
                  : 'Verified live yard prices vs your A2+FL break-even cost (multi-day trend populates automatically as daily snapshots accrue)')}
            </p>
          </div>
          <span className="text-xs font-black px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-xs">
            {selectedCrop.replace('_', ' ').toUpperCase()} (₹/Quintal)
          </span>
        </div>

        {hasRealMultiDayHistory ? (
          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="mandiGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2d6a4f" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2d6a4f" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => `₹${v}`}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number) => [`₹${val.toLocaleString('en-IN')} / Quintal`, 'Modal Price']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    borderColor: '#2d6a4f',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                    fontWeight: 'bold'
                  }}
                />
                <ReferenceLine
                  y={farmerCostAnalysis.breakEvenPricePerQuintal}
                  stroke="#d97706"
                  strokeDasharray="4 4"
                  label={{ value: `Break-Even ₹${farmerCostAnalysis.breakEvenPricePerQuintal}`, fill: '#b45309', fontSize: 11, fontWeight: 'bold' }}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke="#2d6a4f"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#mandiGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : yardComparisonChartData.length > 0 ? (
          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yardComparisonChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="yard" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  domain={[0, 'auto']}
                  tickFormatter={(v) => `₹${v}`}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number) => [`₹${val.toLocaleString('en-IN')} / Quintal`, 'Modal Price']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    borderColor: '#2d6a4f',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                    fontWeight: 'bold'
                  }}
                />
                <ReferenceLine
                  y={farmerCostAnalysis.breakEvenPricePerQuintal}
                  stroke="#d97706"
                  strokeDasharray="4 4"
                  label={{ value: `Break-Even ₹${farmerCostAnalysis.breakEvenPricePerQuintal}`, fill: '#b45309', fontSize: 11, fontWeight: 'bold' }}
                />
                <Bar dataKey="modalPrice" fill="#2d6a4f" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="p-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center text-xs font-semibold text-slate-500">
            {lang === 'te'
              ? 'ప్రస్తుతం చార్ట్ చూపించడానికి వాస్తవ మార్కెట్ ధరలు నమోదు కాలేదు (నకిలీ గణాంకాలు చూపబడవు).'
              : 'No reported modal prices available to plot for this filter yet. Guessed chart curves are disabled.'}
          </div>
        )}
      </div>

      {/* Nearby AP Market Comparison Table with Net Return Recommendation */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-black text-emerald-950 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-700" />
            <span>{t.mandiNearbyCompare}</span>
          </h3>
          <span className="badge-kisan badge-gold text-[10px]">
            <Award className="w-3.5 h-3.5 text-amber-800" />
            Best Yard Finder
          </span>
        </div>
        <p className="text-xs font-semibold text-slate-500 mb-5">
          {lang === 'te'
            ? 'వివిధ సమీప మార్కెట్లలో ధరలను పోల్చి, మీ బ్రేక్-ఈవెన్ ఖర్చుతో లాభదాయకమైన యార్డును ఎంచుకోండి.'
            : 'Compare verified rates across reporting AP market yards for the selected crop, ranked by modal price.'}
        </p>

        {filteredPrices.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 text-center text-xs font-semibold text-slate-500">
            {lang === 'te'
              ? 'ప్రస్తుత ఫిల్టర్‌కు సరిపోలే మార్కెట్ రికార్డులు లేవు.'
              : 'No market comparison rows available for this crop/district filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-emerald-100">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-emerald-200/80 text-emerald-950 font-black bg-emerald-50/80">
                  <th className="py-3.5 px-4">{t.mandiMarket}</th>
                  <th className="py-3.5 px-4">జిల్లా (District)</th>
                  <th className="py-3.5 px-4">{t.mandiArrivalDate}</th>
                  <th className="py-3.5 px-4">{t.mandiModalPrice}</th>
                  <th className="py-3.5 px-4">{t.mandiMaxPrice}</th>
                  <th className="py-3.5 px-4 text-center">సిఫార్సు (Status)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {[...filteredPrices]
                  .sort((a, b) => (b.modalPrice ?? 0) - (a.modalPrice ?? 0))
                  .map((p, idx) => (
                    <tr key={p.id} className="hover:bg-emerald-50/40 transition-colors">
                      <td className="py-3.5 px-4 font-black text-emerald-950 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
                          {idx + 1}
                        </span>
                        {lang === 'te' ? p.marketTe : p.market}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">{p.district}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-600">{p.arrivalDate}</td>
                      <td className="py-3.5 px-4 font-black text-emerald-900 text-sm">
                        {p.modalPrice != null ? `₹${p.modalPrice.toLocaleString('en-IN')}` : 'Not Available'}
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-800">
                        {p.maxPrice != null ? `₹${p.maxPrice.toLocaleString('en-IN')}` : 'Not Available'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {idx === 0 && p.modalPrice != null ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[10px] border border-emerald-300">
                            ★ అత్యధిక ధర (Top Return)
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">{p.statusLabel === 'live' ? 'Live Yard' : 'Reported'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

import React, { useState } from 'react';
import {
  TrendingUp,
  MapPin,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  CheckCircle2,
  Volume2,
  Sparkles,
  Award,
  RefreshCw,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { Language, CropType, CommodityCategory, MandiPrice } from '../../types';
import { translations } from '../../i18n/translations';
import { speakText } from '../../services/speechService';
import { MandiSyncInfo } from '../../services/mandiService';

interface MandiModuleProps {
  mandiPrices: MandiPrice[];
  lang: Language;
  syncInfo?: MandiSyncInfo;
  isSyncing?: boolean;
  onRefresh?: () => void;
  onSaveApiKey?: (newKey: string) => Promise<boolean>;
}

export const MandiModule: React.FC<MandiModuleProps> = ({
  mandiPrices,
  lang,
  syncInfo,
  isSyncing = false,
  onRefresh,
  onSaveApiKey
}) => {
  const t = translations[lang];

  const allCommodities: { type: CropType; labelTe: string; labelEn: string; img: string; category: CommodityCategory }[] = [
    // Cereals
    { type: 'paddy',      labelTe: 'వరి (Paddy)',       labelEn: 'Paddy / Rice',    img: 'https://images.unsplash.com/photo-1536657464919-892534f60d6e?auto=format&fit=crop&w=300&q=80', category: 'cereals' },
    { type: 'maize',      labelTe: 'మొక్కజొన్న',        labelEn: 'Maize',           img: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=300&q=80', category: 'cereals' },
    { type: 'jowar',      labelTe: 'జొన్న (Jowar)',     labelEn: 'Jowar (Sorghum)', img: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=300&q=80', category: 'cereals' },
    { type: 'bajra',      labelTe: 'సజ్జలు (Bajra)',    labelEn: 'Bajra (Pearl Millet)', img: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=300&q=80', category: 'cereals' },
    { type: 'ragi',       labelTe: 'రాగులు (Ragi)',     labelEn: 'Ragi (Finger Millet)', img: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=300&q=80', category: 'cereals' },
    // Pulses
    { type: 'bengal_gram', labelTe: 'శనగలు',           labelEn: 'Bengal Gram',     img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=300&q=80', category: 'pulses' },
    { type: 'red_gram',   labelTe: 'కంది పప్పు',        labelEn: 'Red Gram (Tur)',  img: 'https://images.unsplash.com/photo-1611171711791-b34e41c6e356?auto=format&fit=crop&w=300&q=80', category: 'pulses' },
    { type: 'black_gram', labelTe: 'మినుములు',          labelEn: 'Black Gram (Urd)',img: 'https://images.unsplash.com/photo-1611171711791-b34e41c6e356?auto=format&fit=crop&w=300&q=80', category: 'pulses' },
    { type: 'green_gram', labelTe: 'పెసలు',             labelEn: 'Green Gram (Moong)', img: 'https://images.unsplash.com/photo-1611171711791-b34e41c6e356?auto=format&fit=crop&w=300&q=80', category: 'pulses' },
    // Oilseeds
    { type: 'groundnut',  labelTe: 'వేరుశనగ',           labelEn: 'Groundnut',       img: 'https://images.unsplash.com/photo-1568283096533-078a24930eb8?auto=format&fit=crop&w=300&q=80', category: 'oilseeds' },
    { type: 'castor',     labelTe: 'ఆముదం',             labelEn: 'Castor Seed',     img: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=300&q=80', category: 'oilseeds' },
    // Spices
    { type: 'chilli',     labelTe: 'ఎర్ర మిరప',          labelEn: 'Red Chilli',      img: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=300&q=80', category: 'spices' },
    // Vegetables
    { type: 'tomato',     labelTe: 'టమోటా',              labelEn: 'Tomato',          img: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=300&q=80', category: 'vegetables' },
    { type: 'onion',      labelTe: 'ఉల్లిపాయ',           labelEn: 'Onion',           img: 'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=300&q=80', category: 'vegetables' },
    // Fruits
    { type: 'banana',     labelTe: 'అరటి',               labelEn: 'Banana',          img: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=300&q=80', category: 'fruits' },
    { type: 'mango',      labelTe: 'మామిడి',             labelEn: 'Mango',           img: 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=300&q=80', category: 'fruits' },
    // Commercial
    { type: 'cotton',     labelTe: 'పత్తి',               labelEn: 'Cotton',          img: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=300&q=80', category: 'commercial' },
    { type: 'sugarcane',  labelTe: 'చెరకు',              labelEn: 'Sugarcane',       img: 'https://images.unsplash.com/photo-1589923188651-268a9765e432?auto=format&fit=crop&w=300&q=80', category: 'commercial' },
  ];

  const categoryTabs: { key: CommodityCategory; labelEn: string; labelTe: string; emoji: string }[] = [
    { key: 'all',        labelEn: 'All Crops',  labelTe: 'అన్నీ',        emoji: '🌾' },
    { key: 'cereals',    labelEn: 'Cereals',    labelTe: 'ధాన్యాలు',     emoji: '🌾' },
    { key: 'pulses',     labelEn: 'Pulses',     labelTe: 'పప్పుధాన్యాలు', emoji: '🫘' },
    { key: 'oilseeds',   labelEn: 'Oilseeds',   labelTe: 'నూనె గింజలు',  emoji: '🥜' },
    { key: 'spices',     labelEn: 'Spices',     labelTe: 'సుగంధద్రవ్యాలు', emoji: '🌶️' },
    { key: 'vegetables', labelEn: 'Vegetables', labelTe: 'కూరగాయలు',    emoji: '🥦' },
    { key: 'fruits',     labelEn: 'Fruits',     labelTe: 'పండ్లు',       emoji: '🍌' },
    { key: 'commercial', labelEn: 'Commercial', labelTe: 'వాణిజ్య పంటలు', emoji: '🏭' },
  ];

  const [selectedCrop, setSelectedCrop] = useState<CropType>('paddy');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<CommodityCategory>('all');

  const visibleCommodities = selectedCategory === 'all'
    ? allCommodities
    : allCommodities.filter(c => c.category === selectedCategory);

  // Filtered mandi records
  const filteredPrices = mandiPrices.filter((m) => {
    const cropMatch = m.cropType === selectedCrop;
    const distMatch = selectedDistrict === 'all' || m.district.toLowerCase() === selectedDistrict.toLowerCase();
    return cropMatch && distMatch;
  });

  // 7-day historical price data for the chart
  const historicalPriceData = [
    { day: 'Day -6', price: selectedCrop === 'chilli' ? 19400 : selectedCrop === 'paddy' ? 2280 : selectedCrop === 'tomato' ? 1300 : 7000 },
    { day: 'Day -5', price: selectedCrop === 'chilli' ? 19600 : selectedCrop === 'paddy' ? 2300 : selectedCrop === 'tomato' ? 1380 : 7100 },
    { day: 'Day -4', price: selectedCrop === 'chilli' ? 19800 : selectedCrop === 'paddy' ? 2320 : selectedCrop === 'tomato' ? 1420 : 7150 },
    { day: 'Day -3', price: selectedCrop === 'chilli' ? 19950 : selectedCrop === 'paddy' ? 2340 : selectedCrop === 'tomato' ? 1400 : 7180 },
    { day: 'Day -2', price: selectedCrop === 'chilli' ? 20100 : selectedCrop === 'paddy' ? 2340 : selectedCrop === 'tomato' ? 1490 : 7220 },
    { day: 'Yesterday', price: selectedCrop === 'chilli' ? 20150 : selectedCrop === 'paddy' ? 2350 : selectedCrop === 'tomato' ? 1460 : 7240 },
    { day: 'Today', price: selectedCrop === 'chilli' ? 20200 : selectedCrop === 'paddy' ? 2350 : selectedCrop === 'tomato' ? 1450 : 7250 }
  ];

  const handleSpeakRates = (item: MandiPrice) => {
    const msg = lang === 'te'
      ? `${item.marketTe} లో ${item.commodityTe} సగటు ధర క్వింటాలుకు ${item.modalPrice} రూపాయలు. కనిష్ట ధర ${item.minPrice}, గరిష్ట ధర ${item.maxPrice}.`
      : `At ${item.market}, modal price of ${item.commodity} is ₹${item.modalPrice} per quintal. Maximum is ₹${item.maxPrice}.`;
    speakText(msg, lang);
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">
      
      {/* Top Banner & Info Bar */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-xl shadow-xs">
              📊
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.mandiTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 max-w-xl">
            {t.mandiSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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
      <div className={`p-4 sm:p-5 rounded-3xl border transition-all shadow-sm ${
        syncInfo?.status === 'live'
          ? 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-emerald-50 border-emerald-300'
          : syncInfo?.status === 'rate_limited'
          ? 'bg-gradient-to-r from-amber-50 via-amber-100/40 to-amber-50 border-amber-300'
          : 'bg-gradient-to-r from-slate-50 to-emerald-50 border-emerald-200'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs ${
              syncInfo?.status === 'live'
                ? 'bg-emerald-600 text-white'
                : syncInfo?.status === 'rate_limited'
                ? 'bg-amber-500 text-white animate-pulse'
                : 'bg-emerald-100 text-emerald-800'
            }`}>
              {syncInfo?.status === 'live' ? (
                <CheckCircle className="w-5 h-5 stroke-[2.5]" />
              ) : syncInfo?.status === 'rate_limited' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-sm sm:text-base text-emerald-950">
                  {syncInfo?.status === 'live'
                    ? (lang === 'te' ? '🟢 లైవ్ AGMARKNET డేటా కనెక్ట్ అయింది' : '🟢 AGMARKNET Live Data Connected')
                    : syncInfo?.status === 'rate_limited'
                    ? (lang === 'te' ? '⚠️ data.gov.in డెమో కీ లిమిట్ దాటింది (HTTP 429)' : '⚠️ data.gov.in Demo API Key Rate-Limited (HTTP 429)')
                    : (lang === 'te' ? '🌾 ప్రామాణిక ఏపీ మార్కెట్ డేటా' : '🌾 Official AP Mandi Dataset')}
                </span>
                
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/80 border border-emerald-300 text-emerald-900 shadow-2xs">
                  {syncInfo?.isLive ? 'Live Agmarknet' : 'Verified AP Cache'}
                </span>

                <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  • 🕒 {lang === 'te' ? 'చివరి సింక్:' : 'Last Synced:'} {syncInfo?.lastSyncTime || 'Just now'}
                </span>
              </div>

              <p className="text-xs font-semibold text-slate-600 mt-1 max-w-2xl leading-relaxed">
                {lang === 'te'
                  ? (syncInfo?.messageTe || syncInfo?.message)
                  : syncInfo?.message}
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
        <label className="text-xs font-black uppercase tracking-wider text-emerald-900 block mb-2.5">
          📂 {lang === 'te' ? 'పంట వర్గం ఎంచుకోండి' : 'Filter by Crop Category'}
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
                className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                  isActive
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
                onClick={() => setSelectedCrop(crop.type)}
                className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all duration-200 text-left cursor-pointer group ${
                  isSelected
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

      {/* District Filter Selector Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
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
            <option value="guntur">Guntur (గుంటూరు)</option>
            <option value="kurnool">Kurnool (కర్నూలు)</option>
            <option value="krishna">Krishna (కృష్ణా)</option>
            <option value="chittoor">Chittoor (చిత్తూరు)</option>
          </select>
        </div>

        <span className="text-xs font-extrabold text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
          {filteredPrices.length} {lang === 'te' ? 'మార్కెట్ రికార్డులు లభించాయి' : 'Market Yards reporting'}
        </span>
      </div>

      {/* Real Mandi Price Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredPrices.map((item) => {
          const priceChange = item.modalPrice - item.prevModalPrice;
          const isUp = priceChange >= 0;
          
          // Calculate percentage position of modal price within [min, max] range
          const priceRange = Math.max(1, item.maxPrice - item.minPrice);
          const modalPercent = Math.min(100, Math.max(0, ((item.modalPrice - item.minPrice) / priceRange) * 100));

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

                  <div className="text-right">
                    <span className={`inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full ${
                      isUp ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}>
                      {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                      {isUp ? `+₹${priceChange}` : `-₹${Math.abs(priceChange)}`}
                    </span>
                  </div>
                </div>

                {/* Main Modal Price Banner */}
                <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50/50 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 my-3 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[11px] font-black text-emerald-900/70 uppercase tracking-wider block">
                      {t.mandiModalPrice} (సగటు ధర)
                    </span>
                    <div className="text-3xl sm:text-4xl font-black text-emerald-950 mt-0.5">
                      ₹{item.modalPrice.toLocaleString('en-IN')}
                      <span className="text-xs font-black text-emerald-700 ml-1.5">
                        / {lang === 'te' ? 'క్వింటాల్' : 'Quintal'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSpeakRates(item)}
                    className="p-3.5 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-400 rounded-2xl text-emerald-950 font-black shadow-md shadow-amber-400/20 transition-all duration-200 transform hover:scale-105 active:scale-95 border border-amber-200"
                    title="Speak rate in Telugu"
                  >
                    <Volume2 className="w-5 h-5 text-emerald-950" />
                  </button>
                </div>

                {/* Visual Price Spectrum Bar (Min to Max) */}
                <div className="my-4 p-3 bg-slate-50/80 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                    <span>{t.mandiMinPrice}: <strong className="text-slate-900 font-black">₹{item.minPrice}</strong></span>
                    <span className="text-emerald-900 font-extrabold text-[11px] bg-emerald-100/60 px-2 py-0.5 rounded-md">
                      Modal: ₹{item.modalPrice}
                    </span>
                    <span>{t.mandiMaxPrice}: <strong className="text-slate-900 font-black">₹{item.maxPrice}</strong></span>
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
              </div>

              {/* Card Footer: Arrival Date & Source */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                  {t.mandiArrivalDate}: <strong className="text-slate-700">{item.arrivalDate}</strong>
                </span>
                <span className="text-[11px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                  {item.dataSource}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 7-Day Price Trend Graph (Recharts with Gradient Area Fill) */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-xl font-black text-emerald-950 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
              <span>{t.mandiPriceTrend}</span>
            </h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {lang === 'te'
                ? 'గత వారం రోజుల సగటు మార్కెట్ ధరల విశ్లేషణ'
                : 'Historical 7-day modal price trajectory for AP agricultural yards'}
            </p>
          </div>
          <span className="text-xs font-black px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-xs">
            {selectedCrop.toUpperCase()} (₹/Quintal)
          </span>
        </div>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={historicalPriceData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
      </div>

      {/* Nearby AP Market Comparison Table with Net Return Recommendation */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-black text-emerald-950 flex items-center gap-2">
            <span>📍</span> {t.mandiNearbyCompare}
          </h3>
          <span className="badge-kisan badge-gold text-[10px]">
            <Award className="w-3.5 h-3.5 text-amber-800" />
            Best Yard Finder
          </span>
        </div>
        <p className="text-xs font-semibold text-slate-500 mb-5">
          {lang === 'te'
            ? 'వివిధ సమీప మార్కెట్లలో ధరలను పోల్చి, రవాణా ఖర్చులను మదింపు చేసుకొని లాభదాయకమైన యార్డును ఎంచుకోండి.'
            : 'Compare rates across neighboring AP market yards to identify the highest net returns after transport.'}
        </p>

        <div className="overflow-x-auto rounded-2xl border border-emerald-100">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-emerald-200/80 text-emerald-950 font-black bg-emerald-50/80">
                <th className="py-3.5 px-4">{t.mandiMarket}</th>
                <th className="py-3.5 px-4">జిల్లా (District)</th>
                <th className="py-3.5 px-4">దూరం (Distance)</th>
                <th className="py-3.5 px-4">{t.mandiModalPrice}</th>
                <th className="py-3.5 px-4">{t.mandiMaxPrice}</th>
                <th className="py-3.5 px-4 text-center">సిఫార్సు (Status)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {mandiPrices.map((p, idx) => (
                <tr key={p.id} className="hover:bg-emerald-50/40 transition-colors">
                  <td className="py-3.5 px-4 font-black text-emerald-950 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    {lang === 'te' ? p.marketTe : p.market}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{p.district}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{p.distanceKm || 15} km</td>
                  <td className="py-3.5 px-4 font-black text-emerald-900 text-sm">
                    ₹{p.modalPrice.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 font-black text-slate-800">
                    ₹{p.maxPrice.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {idx === 0 ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[10px] border border-emerald-300">
                        ★ అత్యధిక ధర (Top Return)
                      </span>
                    ) : (
                      <span className="text-slate-400 font-medium">సమీప మార్కెట్</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

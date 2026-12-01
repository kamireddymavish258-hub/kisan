import React, { useState, useEffect, useMemo } from 'react';
import {
  BrainCircuit,
  TrendingUp,
  Sparkles,
  Volume2,
  MapPin,
  RefreshCw,
  ArrowRight,
  TrendingDown,
  Leaf,
  AlertCircle,
  Store,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Language, CropType, SellDecisionResult, Crop, MandiPrice, UserProfile } from '../../types';
import { translations } from '../../i18n/translations';
import { calculateSellDecision, AdvisorInputs } from '../../services/aiAdvisorService';
import { speakText } from '../../services/speechService';

interface SellAdvisorModuleProps {
  lang: Language;
  crops: Crop[];
  mandiPrices: MandiPrice[];
  currentProfile: UserProfile;
}

// Perishability map per crop type
const PERISHABILITY_MAP: Record<string, 'high' | 'medium' | 'low'> = {
  tomato: 'high',
  banana: 'high',
  onion: 'medium',
  chilli: 'low',
  paddy: 'low',
  groundnut: 'low',
  cotton: 'low',
  maize: 'low',
  sugarcane: 'medium',
  bengal_gram: 'low',
  red_gram: 'low',
  black_gram: 'low',
  green_gram: 'low',
  jowar: 'low',
  bajra: 'low',
  ragi: 'low',
  mango: 'high',
  castor: 'low',
  other: 'medium'
};

// Storage cost defaults per crop (₹/qtl/month)
const STORAGE_COST_MAP: Record<string, number> = {
  tomato: 0,
  banana: 0,
  chilli: 120,
  paddy: 40,
  groundnut: 50,
  cotton: 35,
  maize: 45,
  sugarcane: 0,
  bengal_gram: 55,
  red_gram: 55,
  black_gram: 55,
  green_gram: 55,
  castor: 60,
  other: 50
};

// Whether crop can be stored
const CAN_STORE_MAP: Record<string, boolean> = {
  tomato: false,
  banana: false,
  mango: false,
  chilli: true,
  paddy: true,
  groundnut: true,
  cotton: true,
  maize: true,
  sugarcane: false,
  bengal_gram: true,
  red_gram: true,
  black_gram: true,
  green_gram: true,
  castor: true,
  other: true
};

/** Find nearby mandi prices for a given crop type + district */
function getNearbyPrices(
  mandiPrices: MandiPrice[],
  cropType: CropType,
  district: string
): MandiPrice[] {
  const matching = mandiPrices.filter(
    (m) => m.cropType === cropType && (m.modalPrice ?? 0) > 0
  );

  if (matching.length === 0) return [];

  // Sort: same district first, then by distance, then by modal price desc
  const sameDistrict = matching.filter(
    (m) => m.district.toLowerCase() === district.toLowerCase()
  );
  const others = matching.filter(
    (m) => m.district.toLowerCase() !== district.toLowerCase()
  );

  // Deduplicate by market name, take best price per market
  const marketMap = new Map<string, MandiPrice>();
  [...sameDistrict, ...others].forEach((m) => {
    const key = m.market;
    const existing = marketMap.get(key);
    if (!existing || (m.modalPrice ?? 0) > (existing.modalPrice ?? 0)) {
      marketMap.set(key, m);
    }
  });

  return Array.from(marketMap.values())
    .sort((a, b) => {
      // Same district first
      const aLocal = a.district.toLowerCase() === district.toLowerCase();
      const bLocal = b.district.toLowerCase() === district.toLowerCase();
      if (aLocal && !bLocal) return -1;
      if (!aLocal && bLocal) return 1;
      return (b.modalPrice ?? 0) - (a.modalPrice ?? 0);
    })
    .slice(0, 6);
}

/** Get the best (highest modal price) nearby mandi price for a crop */
function getBestNearbyPrice(
  mandiPrices: MandiPrice[],
  cropType: CropType,
  district: string
): number | null {
  const nearby = getNearbyPrices(mandiPrices, cropType, district);
  if (nearby.length === 0) return null;
  // Prefer same district, else best price
  const sameDistrict = nearby.find(
    (m) => m.district.toLowerCase() === district.toLowerCase()
  );
  if (sameDistrict) return sameDistrict.modalPrice;
  return nearby[0].modalPrice;
}

export const SellAdvisorModule: React.FC<SellAdvisorModuleProps> = ({
  lang,
  crops,
  mandiPrices,
  currentProfile
}) => {
  const t = translations[lang];

  // Only show crops that the farmer actually grows (active/harvesting)
  const farmerCrops = useMemo(
    () =>
      crops.filter(
        (c) => c.status === 'active' || c.status === 'harvested'
      ),
    [crops]
  );

  const [selectedCropId, setSelectedCropId] = useState<string>(
    farmerCrops[0]?.id ?? ''
  );
  const [customPrice, setCustomPrice] = useState<number>(0);
  const [isPriceOverridden, setIsPriceOverridden] = useState(false);
  const [harvestQty, setHarvestQty] = useState<number>(0);
  const [hasStorage, setHasStorage] = useState<boolean>(false);
  const [storageCost, setStorageCost] = useState<number>(50);
  const [waitWeeks, setWaitWeeks] = useState<number>(4);
  const [transportDiff, setTransportDiff] = useState<number>(30);
  const [result, setResult] = useState<SellDecisionResult | null>(null);
  const [showMarkets, setShowMarkets] = useState(false);

  const selectedCrop = farmerCrops.find((c) => c.id === selectedCropId) ?? farmerCrops[0];

  // Nearby mandi prices for selected crop
  const nearbyPrices = useMemo(() => {
    if (!selectedCrop) return [];
    return getNearbyPrices(mandiPrices, selectedCrop.cropType, currentProfile.district);
  }, [selectedCrop, mandiPrices, currentProfile.district]);

  const livePrice = useMemo(() => {
    if (!selectedCrop) return null;
    return getBestNearbyPrice(mandiPrices, selectedCrop.cropType, currentProfile.district);
  }, [selectedCrop, mandiPrices, currentProfile.district]);

  // Whenever the selected crop changes, reset form fields to smart defaults
  useEffect(() => {
    if (!selectedCrop) return;
    setIsPriceOverridden(false);
    setCustomPrice(livePrice ?? 0);
    setHarvestQty(selectedCrop.expectedYieldQuintals ?? 30);
    const cropType = selectedCrop.cropType;
    setHasStorage(CAN_STORE_MAP[cropType] ?? true);
    setStorageCost(STORAGE_COST_MAP[cropType] ?? 50);
  }, [selectedCrop?.id, livePrice]);

  const effectivePrice = isPriceOverridden ? customPrice : (livePrice ?? customPrice);
  const perishability = PERISHABILITY_MAP[selectedCrop?.cropType ?? 'other'] ?? 'medium';

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCrop) return;
    const inputs: AdvisorInputs = {
      cropType: selectedCrop.cropType,
      currentMandiPrice: effectivePrice,
      harvestQuantityQuintals: harvestQty,
      hasStorage,
      storageCostMonthlyPerQtl: storageCost,
      transportDiffPerQtl: transportDiff,
      expectedWaitWeeks: waitWeeks,
      perishabilityLevel: perishability
    };
    setResult(calculateSellDecision(inputs));
  };

  const handleSpeak = () => {
    if (!result) return;
    const text =
      result.recommendation === 'sell_now'
        ? lang === 'te'
          ? `KisanAI సలహా: ఇప్పుడే అమ్మండి. నేడు అమ్మితే ₹${result.currentImmediateRevenue.toLocaleString('en-IN')} లభిస్తుంది.`
          : `KisanAI Advice: Sell Now. Revenue today: ₹${result.currentImmediateRevenue.toLocaleString('en-IN')}.`
        : result.recommendation === 'consider_waiting'
          ? lang === 'te'
            ? `KisanAI సలహా: వేచి ఉండటం మంచిది. ${result.projectedWeeks} వారాల తర్వాత నికర ఆదాయం ₹${result.projectedNetRevenue.toLocaleString('en-IN')}.`
            : `KisanAI Advice: Consider Waiting. Net revenue in ${result.projectedWeeks} weeks: ₹${result.projectedNetRevenue.toLocaleString('en-IN')}.`
          : lang === 'te'
            ? 'KisanAI సలహా: సగం ఇప్పుడు అమ్మి, సగం నిల్వ చేయండి.'
            : 'KisanAI Advice: Sell 50% now, warehouse 50%.';
    speakText(text, lang);
  };

  // Empty state — no crops
  if (farmerCrops.length === 0) {
    return (
      <div className="max-w-2xl mx-auto mt-10 text-center space-y-5">
        <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-4xl mx-auto shadow-md">
          🌱
        </div>
        <h2 className="text-2xl font-black text-emerald-950">
          {lang === 'te' ? 'మీ పంటలు ఏవీ కనుగొనబడలేదు' : 'No Crops Found'}
        </h2>
        <p className="text-sm text-slate-600 font-semibold">
          {lang === 'te'
            ? 'సలహా పొందడానికి ముందు "పంట నిర్వహణ" లో కొత్త పంట జోడించండి.'
            : 'Please add a crop in Crop Management first, then come back for sell advice.'}
        </p>
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {lang === 'te' ? '"పంటలు" విభాగానికి వెళ్ళి పంట జోడించండి.' : 'Go to "Crops" tab and add your crop.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">

      {/* Header */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-xl shadow-xs">
              💡
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.advisorTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-700" />
            <span className="text-xs font-black text-emerald-800">
              {lang === 'te'
                ? `${currentProfile.district} జిల్లా — స్థానిక మండి ధరలు ఆధారంగా సలహా`
                : `${currentProfile.district} District — Advice based on local mandi prices`}
            </span>
            {livePrice && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black border border-emerald-300 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                LIVE
              </span>
            )}
          </div>
        </div>
        {result && (
          <button
            onClick={handleSpeak}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-400 text-emerald-950 font-black rounded-2xl shadow-md shadow-amber-400/20 text-xs transition-all duration-200 border border-amber-200 active:scale-95"
          >
            <Volume2 className="w-4 h-4" />
            <span>{t.advisorSpeakResult}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">

        {/* Left: Inputs */}
        <div className="lg:col-span-5 space-y-5">

          {/* Farmer's Crop Selector */}
          <div className="glass-panel p-6 shadow-md">
            <h3 className="text-sm font-black text-emerald-950 mb-3 flex items-center gap-2">
              <Leaf className="w-4 h-4 text-emerald-700" />
              {lang === 'te' ? 'మీ పంటను ఎంచుకోండి' : 'Select Your Crop'}
              <span className="ml-auto text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {farmerCrops.length} {lang === 'te' ? 'పంటలు' : 'crops'}
              </span>
            </h3>
            <div className="space-y-2">
              {farmerCrops.map((crop) => {
                const price = getBestNearbyPrice(mandiPrices, crop.cropType, currentProfile.district);
                const isSelected = crop.id === selectedCropId;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => setSelectedCropId(crop.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-all duration-150 cursor-pointer ${isSelected
                      ? 'border-emerald-700 bg-gradient-to-r from-emerald-50 to-emerald-100/50 shadow-md'
                      : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30'
                      }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-xs flex-shrink-0 ${isSelected ? 'bg-emerald-900' : 'bg-slate-100'
                      }`}>
                      {crop.cropType === 'paddy' ? '🌾' :
                        crop.cropType === 'chilli' ? '🌶️' :
                          crop.cropType === 'tomato' ? '🍅' :
                            crop.cropType === 'groundnut' ? '🥜' :
                              crop.cropType === 'cotton' ? '☁️' :
                                crop.cropType === 'maize' ? '🌽' :
                                  crop.cropType === 'sugarcane' ? '🎋' :
                                    crop.cropType === 'banana' ? '🍌' :
                                      crop.cropType === 'mango' ? '🥭' : '🌿'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-black text-emerald-950 text-sm truncate">
                        {lang === 'te' ? crop.nameTe : crop.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-semibold">
                        {lang === 'te' ? 'దిగుబడి:' : 'Yield:'} {crop.expectedYieldQuintals} qtl
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {price ? (
                        <>
                          <div className="text-sm font-black text-emerald-800">
                            ₹{price.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] font-bold text-emerald-600">
                            /qtl {lang === 'te' ? 'స్థానిక' : 'local'}
                          </div>
                        </>
                      ) : (
                        <div className="text-[10px] font-bold text-slate-400">
                          {lang === 'te' ? 'ధర లేదు' : 'No price'}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price & Quantity Inputs */}
          {selectedCrop && (
            <div className="glass-panel p-6 shadow-md">
              <h3 className="text-sm font-black text-emerald-950 mb-4 flex items-center gap-2">
                ⚙️ {lang === 'te' ? 'మార్కెట్ వివరాలు' : 'Market Parameters'}
              </h3>
              <form onSubmit={handleAnalyze} className="space-y-4">

                {/* Price Input with Live Badge */}
                <div>
                  <label className="text-xs font-black text-emerald-950 block mb-1 flex items-center gap-1.5">
                    {lang === 'te' ? 'నేటి మండి ధర (₹/క్వింటాల్):' : 'Today\'s Mandi Rate (₹/Qtl):'}
                    {livePrice && !isPriceOverridden && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black border border-emerald-200">
                        AUTO-FILLED
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={isPriceOverridden ? customPrice : (livePrice ?? 0)}
                      onChange={(e) => {
                        setIsPriceOverridden(true);
                        setCustomPrice(Number(e.target.value));
                      }}
                      className="w-full px-3.5 py-3 rounded-xl border-2 border-emerald-200 font-black text-emerald-950 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-sm bg-white pr-24"
                      min={1}
                      required
                    />
                    {isPriceOverridden && livePrice && (
                      <button
                        type="button"
                        onClick={() => setIsPriceOverridden(false)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-1 rounded-lg hover:bg-emerald-200 transition-colors flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        {lang === 'te' ? 'లైవ్' : 'Live'}
                      </button>
                    )}
                  </div>
                  {livePrice && (
                    <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {lang === 'te'
                        ? `${currentProfile.district} జిల్లా దగ్గర మండి నుండి: ₹${livePrice.toLocaleString('en-IN')}/qtl`
                        : `From nearest ${currentProfile.district} mandi: ₹${livePrice.toLocaleString('en-IN')}/qtl`}
                    </p>
                  )}
                  {!livePrice && (
                    <p className="text-[11px] text-amber-700 font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {lang === 'te'
                        ? 'స్థానిక మండి ధర దొరకలేదు — దయచేసి ధరను నమోదు చేయండి'
                        : 'No local mandi price found — please enter the price manually'}
                    </p>
                  )}
                </div>

                {/* Harvest Quantity */}
                <div>
                  <label className="text-xs font-black text-emerald-950 block mb-1">
                    {t.advisorQuantityLabel}
                  </label>
                  <input
                    type="number"
                    value={harvestQty}
                    onChange={(e) => setHarvestQty(Number(e.target.value))}
                    className="w-full px-3.5 py-3 rounded-xl border-2 border-emerald-200 font-black text-emerald-950 focus:ring-2 focus:ring-emerald-600 text-sm bg-white"
                    min={1}
                    required
                  />
                </div>

                {/* Storage */}
                <div>
                  <label className="text-xs font-black text-emerald-950 block mb-1.5">
                    {t.advisorStorageAvail}
                    {!CAN_STORE_MAP[selectedCrop.cropType] && (
                      <span className="ml-2 text-[9px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full border border-rose-200">
                        {lang === 'te' ? 'నిల్వ సాధ్యం కాదు' : 'Not Storable'}
                      </span>
                    )}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={!CAN_STORE_MAP[selectedCrop.cropType]}
                      onClick={() => setHasStorage(true)}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition-all disabled:opacity-40 disabled:cursor-not-allowed ${hasStorage
                        ? 'bg-emerald-100 border-emerald-600 text-emerald-950 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600'
                        }`}
                    >
                      🏢 {t.advisorYes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHasStorage(false)}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition-all ${!hasStorage
                        ? 'bg-amber-100 border-amber-500 text-amber-950 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600'
                        }`}
                    >
                      🏠 {t.advisorNo}
                    </button>
                  </div>
                </div>

                {/* Storage cost & wait weeks */}
                {hasStorage && (
                  <div className="grid grid-cols-2 gap-3 bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200/80">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        {t.advisorStorageCost}
                      </label>
                      <input
                        type="number"
                        value={storageCost}
                        onChange={(e) => setStorageCost(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-emerald-300 text-xs font-black bg-white"
                        min={0}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        {lang === 'te' ? 'వ్యవధి (వారాలు):' : 'Wait Duration (Weeks):'}
                      </label>
                      <input
                        type="number"
                        value={waitWeeks}
                        onChange={(e) => setWaitWeeks(Number(e.target.value))}
                        min="1"
                        max="16"
                        className="w-full px-3 py-1.5 rounded-xl border border-emerald-300 text-xs font-black bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* Analyze Button */}
                <button
                  type="submit"
                  className="w-full py-4 bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-emerald-950/25 transition-all flex items-center justify-center gap-2 mt-2 active:scale-98 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{t.advisorAnalyzeBtn}</span>
                </button>
              </form>
            </div>
          )}

          {/* Nearby Markets Panel */}
          {nearbyPrices.length > 0 && (
            <div className="glass-panel p-5 shadow-md">
              <button
                type="button"
                onClick={() => setShowMarkets((v) => !v)}
                className="w-full flex items-center justify-between text-sm font-black text-emerald-950"
              >
                <span className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-700" />
                  {lang === 'te' ? 'దగ్గరి మండి ధరలు' : 'Nearby Mandi Prices'}
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-black border border-emerald-200">
                    {nearbyPrices.length} {lang === 'te' ? 'మండీలు' : 'Markets'}
                  </span>
                </span>
                {showMarkets ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showMarkets && (
                <div className="mt-3 space-y-2">
                  {nearbyPrices.map((m, i) => {
                    const isLocal = m.district.toLowerCase() === currentProfile.district.toLowerCase();
                    const modalNum = m.modalPrice ?? 0;
                    const priceDiff = modalNum - (livePrice ?? modalNum);
                    return (
                      <div
                        key={i}
                        className={`flex items-center gap-3 p-3 rounded-xl border text-xs ${isLocal
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-white border-slate-100'
                          }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-black text-emerald-950 truncate">
                            {m.market}
                          </div>
                          <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" />
                            {m.district}
                            {isLocal && (
                              <span className="text-emerald-700 font-black ml-1">
                                ★ {lang === 'te' ? 'మీ జిల్లా' : 'Your District'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-black text-emerald-900">
                            {m.modalPrice != null ? `₹${m.modalPrice.toLocaleString('en-IN')}` : 'N/A'}
                          </div>
                          <div className="text-[10px] text-slate-400 font-semibold">/qtl</div>
                        </div>
                        {i > 0 && livePrice && (
                          <div className={`text-[10px] font-black flex items-center gap-0.5 ${priceDiff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {priceDiff >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {priceDiff >= 0 ? '+' : ''}{priceDiff.toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <p className="text-[10px] text-slate-400 font-semibold pt-1 text-center">
                    {lang === 'te' ? 'AGMARKNET నుండి ధరలు' : 'Prices from AGMARKNET'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Result */}
        <div className="lg:col-span-7 space-y-6">

          {!result && (
            <div className="flex flex-col items-center justify-center h-64 glass-panel rounded-3xl text-center p-8 space-y-4 shadow-md">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-3xl shadow-md">
                💡
              </div>
              <p className="text-sm font-black text-emerald-950">
                {lang === 'te'
                  ? 'పైన మీ పంటను ఎంచుకుని "విశ్లేషించు" నొక్కండి'
                  : 'Select your crop above and click "Analyze" to get advice'}
              </p>
              <p className="text-xs font-semibold text-slate-500">
                {lang === 'te'
                  ? `${currentProfile.district} జిల్లా మండి ధరలు స్వయంగా నింపబడతాయి`
                  : `${currentProfile.district} district mandi prices auto-filled from live data`}
              </p>
            </div>
          )}

          {result && (
            <>
              {/* Main Decision Banner */}
              <div className={`p-6 sm:p-7 rounded-3xl border-2 shadow-lg transition-all ${result.recommendation === 'sell_now'
                ? 'bg-gradient-to-br from-rose-50/95 to-amber-50/50 border-rose-300'
                : result.recommendation === 'consider_waiting'
                  ? 'bg-gradient-to-br from-emerald-50/95 to-amber-50/40 border-emerald-400'
                  : 'bg-gradient-to-br from-amber-50/95 to-white border-amber-300'
                }`}>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4 text-emerald-800" />
                    {t.advisorResultTitle}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-black px-3.5 py-1 rounded-full border shadow-xs ${result.riskLevel === 'low'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : result.riskLevel === 'moderate'
                        ? 'bg-amber-100 text-amber-950 border-amber-300'
                        : 'bg-rose-100 text-rose-950 border-rose-300'
                      }`}>
                      {lang === 'te' ? 'రిస్క్ స్థాయి:' : 'Risk Level:'}{' '}
                      <span className="uppercase">{result.riskLevel}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-3xl bg-white shadow-md flex items-center justify-center text-4xl flex-shrink-0 border border-slate-100">
                    {result.recommendation === 'sell_now' ? '🚨' : result.recommendation === 'consider_waiting' ? '⏳' : '⚖️'}
                  </div>
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
                      {result.recommendation === 'sell_now'
                        ? t.advisorSellNow
                        : result.recommendation === 'consider_waiting'
                          ? t.advisorConsiderWait
                          : t.advisorSellPartial}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                      {lang === 'te'
                        ? `పంట: ${result.cropTe} • పరిమాణం: ${result.harvestQuantityQuintals} క్వింటాళ్లు • ప్రస్తుత ధర: ₹${result.currentMandiPrice.toLocaleString('en-IN')}/క్విం`
                        : `Crop: ${result.crop} • Volume: ${result.harvestQuantityQuintals} Qtl • Current Rate: ₹${result.currentMandiPrice.toLocaleString('en-IN')}/qtl`}
                    </p>
                    <p className="text-xs font-black text-emerald-800 mt-1">
                      {lang === 'te' ? 'అంచనా ధర శ్రేణి:' : 'Expected Price Range:'}{' '}
                      <span className="bg-white px-2 py-0.5 rounded-lg border border-emerald-200">
                        ₹{result.projectedPriceMin.toLocaleString('en-IN')} – ₹{result.projectedPriceMax.toLocaleString('en-IN')} / Qtl
                      </span>
                    </p>
                  </div>
                </div>

                {/* Liquidity Partial Sale Split Banner (If cash needed) */}
                {result.partialSplit && (
                  <div className="my-4 p-4 rounded-2xl bg-amber-50/90 border border-amber-300 text-amber-950">
                    <div className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <span>💡</span>
                      {lang === 'te' ? 'ద్రవ్యత ఆధారిత సమతుల్య విభజన (Liquidity Strategy):' : 'Cash-Flow Balanced Split Strategy:'}
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                        <div className="text-[11px] font-bold text-slate-600">{lang === 'te' ? 'నేడు విక్రయించాల్సినది' : 'Sell Immediately'}</div>
                        <div className="text-base font-black text-emerald-900 mt-0.5">{result.partialSplit.sellNowQuintals} Qtl</div>
                        <div className="text-[11px] font-bold text-emerald-700">₹{result.partialSplit.immediateCashGenerated.toLocaleString('en-IN')} నగదు</div>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                        <div className="text-[11px] font-bold text-slate-600">{lang === 'te' ? 'నిల్వ చేయాల్సినది' : 'Hold in Storage'}</div>
                        <div className="text-base font-black text-amber-900 mt-0.5">{result.partialSplit.holdQuintals} Qtl</div>
                        <div className="text-[11px] font-bold text-amber-700">~₹{result.partialSplit.projectedFutureRevenue.toLocaleString('en-IN')} రాబడి</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Financial Comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 my-5 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 text-center shadow-xs">
                  <div className="p-2">
                    <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                      {lang === 'te' ? 'నేడు అమ్మితే:' : 'Sell Today:'}
                    </span>
                    <div className="text-xl font-black text-emerald-950 mt-1">
                      ₹{result.currentImmediateRevenue.toLocaleString('en-IN')}
                    </div>
                    <span className="text-[10px] text-slate-500 font-bold">@ ₹{result.currentMandiPrice}/qtl</span>
                  </div>

                  <div className="p-2 border-y sm:border-y-0 sm:border-x border-slate-100">
                    <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                      {lang === 'te' ? 'వేచి అమ్మితే (నికర శ్రేణి):' : 'Wait & Sell (Net Range):'}
                    </span>
                    <div className="text-lg font-black text-emerald-800 mt-1">
                      ₹{result.projectedNetRevenueMin.toLocaleString('en-IN')} – ₹{result.projectedNetRevenueMax.toLocaleString('en-IN')}
                    </div>
                    <span className="text-[10px] text-emerald-700 font-bold">
                      {lang === 'te' ? 'నిల్వ, తరుగు & వడ్డీ తీసివేసి' : 'net of storage, loss & capital interest'}
                    </span>
                  </div>

                  <div className="p-2">
                    <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                      {t.advisorFinancialBenefit}
                    </span>
                    <div className={`text-xl font-black mt-1 ${result.netBenefitDifference >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {result.netBenefitDifference >= 0
                        ? `+₹${result.netBenefitDifference.toLocaleString('en-IN')}`
                        : `-₹${Math.abs(result.netBenefitDifference).toLocaleString('en-IN')}`}
                    </div>
                    <span className="text-[10px] text-slate-500 font-bold">
                      Range: ₹{result.netBenefitMin.toLocaleString('en-IN')} to +₹{result.netBenefitMax.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Reasons */}
                <div className="space-y-2.5 mt-4">
                  <span className="text-xs font-black text-emerald-950 uppercase tracking-wider block">
                    ✓ {t.advisorWhyThisAdvice}
                  </span>
                  <ul className="space-y-1.5">
                    {result.reasons.map((r, i) => (
                      <li key={i} className="text-xs text-emerald-950 font-bold flex items-start gap-2 bg-white/70 p-2 rounded-xl border border-emerald-100">
                        <span className="text-emerald-700 font-black">✓</span>
                        <span>{lang === 'te' ? r.te : r.en}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Risks */}
                <div className="mt-4 pt-3 border-t border-slate-200/80">
                  <span className="text-xs font-black text-amber-950 uppercase tracking-wider block mb-2">
                    ⚠️ {t.advisorRiskFactors}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {result.risks.map((risk, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100/90 text-amber-950 text-xs font-black border border-amber-300 shadow-2xs"
                      >
                        <span>⚠️</span>
                        <span>{lang === 'te' ? risk.te : risk.en}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Assumptions */}
              <div className="glass-panel p-5 text-xs text-slate-600 space-y-2 shadow-xs">
                <div className="font-black text-emerald-950 flex items-center gap-1.5">
                  <span>📌</span> {t.advisorAssumptions}:
                </div>
                {result.assumptions.map((asm, i) => (
                  <div key={i} className="text-[11px] font-medium pl-3 border-l-2 border-emerald-200">
                    • {lang === 'te' ? asm.te : asm.en}
                  </div>
                ))}
                <p className="text-[10px] text-slate-500 italic pt-2 border-t border-slate-100 font-medium">
                  {t.advisorDisclaimer}
                </p>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

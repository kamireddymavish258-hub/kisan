import React, { useState } from 'react';
import {
  Recycle,
  Sparkles,
  Phone,
  CheckCircle2,
  DollarSign,
  Leaf,
  Scale,
  Building,
  ArrowRight
} from 'lucide-react';
import { Language, ByProduct } from '../../types';
import { translations } from '../../i18n/translations';

interface ByProductsModuleProps {
  byProducts: ByProduct[];
  lang: Language;
}

export const ByProductsModule: React.FC<ByProductsModuleProps> = ({
  byProducts,
  lang
}) => {
  const t = translations[lang];

  const [selectedBpId, setSelectedBpId] = useState<string>(byProducts[0]?.id || 'bp-1');
  const [farmerAcres, setFarmerAcres] = useState<number>(4.0);

  const activeBp = byProducts.find((b) => b.id === selectedBpId) || byProducts[0];

  // Calculation:
  // Est Tons = Farmer Acres * YieldPerAcre
  // Potential Rev = Est Tons * AvgPricePerUnit
  const estQuantityTons = (farmerAcres * activeBp.yieldPerAcre).toFixed(1);
  const potentialRevenue = Math.round(Number(estQuantityTons) * activeBp.avgPricePerUnit);

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">
      
      {/* Top Banner */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-xl shadow-xs">
              ♻️
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.byProductsTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            {t.byProductsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-100/70 px-4 py-2.5 rounded-2xl border border-emerald-300/80 shadow-xs">
          <Leaf className="w-4 h-4 text-emerald-800" />
          <span className="text-xs font-black text-emerald-950">
            {lang === 'te' ? 'కాలుష్యం వద్దు • అదనపు ఆదాయం పొందండి' : 'Zero Residue Burning Policy AP'}
          </span>
        </div>
      </div>

      {/* Select By-Product Pills with Real Photos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {byProducts.map((bp) => {
          const isSelected = bp.id === selectedBpId;
          return (
            <button
              key={bp.id}
              onClick={() => setSelectedBpId(bp.id)}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all duration-200 text-left cursor-pointer group ${
                isSelected
                  ? 'border-amber-400 bg-gradient-to-br from-emerald-900 to-emerald-950 text-white shadow-lg shadow-emerald-950/20 scale-[1.03]'
                  : 'border-emerald-100 bg-white hover:border-emerald-400 hover:shadow-md text-emerald-950'
              }`}
            >
              <img
                src={bp.imageUrl}
                alt={bp.name}
                className="w-12 h-12 rounded-xl object-cover border border-white/20 flex-shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="overflow-hidden">
                <div className="font-black text-xs truncate">
                  {lang === 'te' ? bp.nameTe : bp.name}
                </div>
                <div className={`text-[11px] font-black ${isSelected ? 'text-amber-300' : 'text-emerald-700'}`}>
                  ₹{bp.avgPricePerUnit} / {lang === 'te' ? bp.unitTe : bp.unit}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Interactive By-Product Detail & Revenue Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        
        {/* Left: Product Details & Uses (7 cols) */}
        <div className="lg:col-span-7 glass-panel p-6 sm:p-7 space-y-6 shadow-md">
          <div className="flex items-start gap-4">
            <img
              src={activeBp.imageUrl}
              alt={activeBp.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-emerald-300 shadow-md flex-shrink-0"
            />
            <div>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 uppercase tracking-wide border border-emerald-200">
                {activeBp.cropType} By-Product
              </span>
              <h3 className="text-2xl font-black text-emerald-950 mt-1.5 tracking-tight">
                {lang === 'te' ? activeBp.nameTe : activeBp.name}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-1 leading-relaxed">
                {lang === 'te' ? activeBp.descriptionTe : activeBp.description}
              </p>
            </div>
          </div>

          {/* Uses List */}
          <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200/80 space-y-3 shadow-inner">
            <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>{t.byProductsUses}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(lang === 'te' ? activeBp.usesTe : activeBp.uses).map((u, i) => (
                <div key={i} className="flex items-center gap-2.5 text-xs font-black text-emerald-950 bg-white p-3 rounded-xl border border-emerald-200/70 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{u}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Eco Impact Banner */}
          <div className="glass-panel-dark p-5 flex items-center gap-4 shadow-lg">
            <span className="text-4xl flex-shrink-0">🌱</span>
            <p className="text-xs sm:text-sm font-semibold leading-relaxed text-emerald-100">
              {t.byProductsEcoBenefit}
            </p>
          </div>
        </div>

        {/* Right: Revenue Calculator (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6 sm:p-7 border-2 border-amber-300 bg-gradient-to-b from-white to-amber-50/40 flex flex-col justify-between shadow-md">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-2">
              <span>🧮</span>
              {t.byProductsCalculatorTitle}
            </span>

            {/* Acreage Slider / Input */}
            <div className="my-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-black text-emerald-950">
                <label>{t.byProductsAreaLabel}</label>
                <span className="text-lg font-black text-emerald-800 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">{farmerAcres} {t.cropsAcres}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="25"
                step="0.5"
                value={farmerAcres}
                onChange={(e) => setFarmerAcres(parseFloat(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
            </div>

            {/* Calculated Output Card */}
            <div className="bg-white p-5 rounded-2xl border-2 border-emerald-300/80 shadow-md space-y-3.5 my-4 text-center">
              <div>
                <span className="text-xs font-black text-slate-500 uppercase tracking-wide">
                  {lang === 'te' ? 'లభించే అంచనా పరిమాణం:' : 'Estimated Production:'}
                </span>
                <div className="text-2xl font-black text-emerald-950 mt-1">
                  {estQuantityTons} {lang === 'te' ? activeBp.unitTe : activeBp.unit}
                </div>
              </div>

              <div className="pt-3.5 border-t border-slate-100">
                <span className="text-xs font-black text-amber-950 uppercase tracking-wide block">
                  {t.byProductsPotentialIncome}
                </span>
                <div className="text-3xl sm:text-4xl font-black text-emerald-900 mt-1 tracking-tight">
                  ₹{potentialRevenue.toLocaleString('en-IN')}
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  @ ₹{activeBp.avgPricePerUnit} / {lang === 'te' ? activeBp.unitTe : activeBp.unit}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-medium text-slate-500 text-center italic mt-3">
            {lang === 'te'
              ? '*రవాణా మరియు ప్రాసెసింగ్ ఖర్చులు మినహాయించబడతాయి. ధరలు స్థానిక గిరాకీపై ఆధారపడి ఉంటాయి.'
              : '*Net revenue depends on localized transport, baling, and moisture rates.'}
          </div>
        </div>

      </div>

      {/* Verified Local AP Buyers Directory */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <h3 className="text-lg font-black text-emerald-950 mb-4 flex items-center gap-2">
          <Building className="w-5 h-5 text-emerald-700" />
          <span>{t.byProductsBuyers}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {activeBp.verifiedBuyers.map((buyer) => (
            <div
              key={buyer.id}
              className="p-5 rounded-2xl border border-emerald-200/80 hover:border-emerald-600 bg-white shadow-xs hover:shadow-md flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-emerald-900 bg-emerald-100/70 px-2 py-0.5 rounded-md border border-emerald-200">
                    ధృవీకరించబడిన సంస్థ (Verified)
                  </span>
                  <span className="text-sm font-black text-emerald-950">
                    ₹{buyer.offeredPrice}/ton
                  </span>
                </div>

                <h4 className="font-black text-emerald-950 text-base mt-1">
                  {buyer.name}
                </h4>
                <div className="text-xs font-bold text-slate-600 mt-0.5">
                  {buyer.company}
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
                  📍 {buyer.location}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-black text-emerald-950">
                  📞 {buyer.phone}
                </span>
                <a
                  href={`tel:${buyer.phone}`}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{t.byProductsCallBuyer}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

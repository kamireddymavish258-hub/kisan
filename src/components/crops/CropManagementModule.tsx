import React, { useState } from 'react';
import {
  Sprout,
  Plus,
  Calendar,
  X,
  Archive,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { Language, Farm, Crop, CropStage, CropType } from '../../types';
import { translations } from '../../i18n/translations';
import { OFFICIAL_AP_CROPS, CROP_BY_TYPE } from '../../data/cropCatalog';
import { computeAutoCropStage } from '../../services/cropStageService';

interface CropManagementModuleProps {
  farms: Farm[];
  crops: Crop[];
  lang: Language;
  onAddFarm: (farm: Omit<Farm, 'id'>) => void;
  onAddCrop: (crop: Omit<Crop, 'id'>) => void;
  onUpdateCropStage: (cropId: string, newStage: CropStage) => void;
  onRemoveCrop?: (cropId: string) => void;
  onRestoreCrop?: (cropId: string) => void;
}

export const CropManagementModule: React.FC<CropManagementModuleProps> = ({
  farms,
  crops,
  lang,
  onAddFarm,
  onAddCrop,
  onUpdateCropStage,
  onRemoveCrop,
  onRestoreCrop
}) => {
  const t = translations[lang];

  const [selectedFarmId, setSelectedFarmId] = useState<string>('all');
  const [isAddFarmOpen, setIsAddFarmOpen] = useState(false);
  const [isAddCropOpen, setIsAddCropOpen] = useState(false);
  const [confirmRemoveCropId, setConfirmRemoveCropId] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);

  // Add Farm form state
  const [farmName, setFarmName] = useState('');
  const [farmNameTe, setFarmNameTe] = useState('');
  const [farmArea, setFarmArea] = useState('3.5');
  const [soilType, setSoilType] = useState('Black Cotton Soil');
  const [irrigation, setIrrigation] = useState('Borewell & Canal');

  // Add Crop form state
  const [cropType, setCropType] = useState<CropType>('paddy');
  const [cropVariety, setCropVariety] = useState('BPT-5204 (Samba Masuri)');
  const [cropArea, setCropArea] = useState('2.0');
  const [targetFarmId, setTargetFarmId] = useState(farms[0]?.id || '');
  const [sowingDate, setSowingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [harvestDate, setHarvestDate] = useState('2026-11-30');

  const filteredCrops = crops.filter(
    (c) => c.status !== 'completed' && (selectedFarmId === 'all' || c.farmId === selectedFarmId)
  );
  const completedCrops = crops.filter(
    (c) => c.status === 'completed' && (selectedFarmId === 'all' || c.farmId === selectedFarmId)
  );

  const stages: { id: CropStage; labelTe: string; labelEn: string; icon: string }[] = [
    { id: 'land_prep', labelTe: 'భూమి తయారీ', labelEn: 'Land Prep', icon: '🚜' },
    { id: 'sowing', labelTe: 'నాట్లు / విత్తడం', labelEn: 'Sowing', icon: '🌱' },
    { id: 'growing', labelTe: 'పైరు పెరుగుదల', labelEn: 'Vegetative', icon: '🌿' },
    { id: 'flowering', labelTe: 'పూత / కాయ దశ', labelEn: 'Flowering', icon: '🌸' },
    { id: 'harvesting', labelTe: 'కోత సమయం', labelEn: 'Harvesting', icon: '🌾' },
    { id: 'sold', labelTe: 'విక్రయం పూర్తయింది', labelEn: 'Sold', icon: '💰' }
  ];

  const handleCreateFarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmName.trim()) return;
    onAddFarm({
      userId: 'farmer-1',
      name: farmName,
      nameTe: farmNameTe || farmName,
      village: 'Tenali Rural',
      district: 'Guntur',
      totalArea: parseFloat(farmArea) || 3.0,
      soilType: soilType,
      soilTypeTe: soilType === 'Black Cotton Soil' ? 'నల్లరేగడి నేల' : 'ఎర్ర నేల',
      irrigationSource: irrigation,
      irrigationSourceTe: irrigation,
      imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'
    });
    setIsAddFarmOpen(false);
    setFarmName('');
  };

  const handleCreateCrop = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = CROP_BY_TYPE[cropType] || OFFICIAL_AP_CROPS[0];
    const acresNum = parseFloat(cropArea) || 1.5;

    const auto = computeAutoCropStage({
      sowingDate,
      expectedHarvestDate: harvestDate,
      stage: 'sowing',
      stageProgress: 20,
      status: 'active',
    });

    onAddCrop({
      farmId: targetFarmId || farms[0]?.id || 'farm-1',
      cropType: cropType,
      name: `${meta.nameEn} - ${cropVariety || meta.defaultVariety}`,
      nameTe: `${meta.nameTe} - ${cropVariety || meta.defaultVariety}`,
      variety: cropVariety || meta.defaultVariety,
      cultivationArea: acresNum,
      sowingDate,
      expectedHarvestDate: harvestDate,
      stage: auto.stage,
      stageProgress: auto.stageProgress,
      imageUrl: meta.imageUrl,
      expectedYieldQuintals: Math.round(acresNum * meta.standardYieldQuintalsPerAcre),
      status: 'active'
    });
    setIsAddCropOpen(false);
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">
      
      {/* Top Banner with Stats */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-xl shadow-xs">
              🌱
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.cropsTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            {t.cropsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddFarmOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100/90 text-emerald-950 font-black rounded-2xl border border-emerald-200 text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-700" />
            <span>{t.cropsAddFarm}</span>
          </button>

          <button
            onClick={() => setIsAddCropOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white font-black rounded-2xl shadow-md shadow-emerald-950/20 text-xs transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-300" />
            <span>{t.cropsAddCrop}</span>
          </button>
        </div>
      </div>

      {/* Farms Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {farms.map((f) => (
          <div
            key={f.id}
            className="glass-card p-5 sm:p-6 flex items-center justify-between gap-4 group hover:border-emerald-500"
          >
            <div className="flex items-center gap-4">
              <img
                src={f.imageUrl}
                alt={f.name}
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-emerald-200 shadow-xs group-hover:scale-105 transition-transform"
              />
              <div>
                <span className="text-[11px] font-black text-emerald-900 bg-emerald-100/70 px-2.5 py-0.5 rounded-md border border-emerald-300/60">
                  📍 {f.village}, {f.district}
                </span>
                <h3 className="text-lg font-black text-emerald-950 mt-1.5">
                  {lang === 'te' ? f.nameTe : f.name}
                </h3>
                <div className="text-xs text-slate-500 font-semibold mt-0.5">
                  {lang === 'te' ? f.soilTypeTe : f.soilType} • {lang === 'te' ? f.irrigationSourceTe : f.irrigationSource}
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-3xl font-black text-emerald-950">
                {f.totalArea}
              </div>
              <div className="text-xs font-black text-emerald-700 uppercase tracking-wider">
                {t.cropsAcres}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Active Crops Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="text-xl font-black text-emerald-950 flex items-center gap-2">
            <Sprout className="w-5 h-5 text-emerald-700" />
            <span>{t.cropsActiveCrops} ({filteredCrops.length})</span>
          </h3>

          {/* Filter by Farm */}
          <div className="flex items-center gap-2 text-xs bg-white px-3.5 py-1.5 rounded-2xl border border-emerald-100 shadow-xs">
            <span className="font-bold text-slate-500">పొలం ఫిల్టర్:</span>
            <select
              value={selectedFarmId}
              onChange={(e) => setSelectedFarmId(e.target.value)}
              className="bg-emerald-50 border border-emerald-300 rounded-xl px-3 py-1 font-black text-emerald-950 focus:outline-none"
            >
              <option value="all">అన్ని పొలాలు (All Farms)</option>
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {lang === 'te' ? f.nameTe : f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCrops.map((crop) => {
            const currentStageObj = stages.find((s) => s.id === crop.stage) || stages[0];

            return (
              <div
                key={crop.id}
                className="glass-card p-6 space-y-4 group hover:border-emerald-500"
              >
                {/* Crop Header */}
                <div className="flex items-center gap-4">
                  <img
                    src={crop.imageUrl}
                    alt={crop.name}
                    className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl object-cover border-2 border-emerald-300 shadow-md group-hover:scale-105 transition-transform"
                  />
                  <div className="flex-1 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                        {crop.cultivationArea} {t.cropsAcres}
                      </span>
                      <span className="text-xs text-slate-500 font-bold truncate">
                        {crop.variety}
                      </span>
                    </div>

                    <h4 className="text-xl font-black text-emerald-950 truncate mt-1">
                      {lang === 'te' ? crop.nameTe : crop.name}
                    </h4>

                    <div className="text-xs text-slate-600 font-semibold mt-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{t.cropsExpectedHarvest}: <strong className="text-emerald-950 font-black">{crop.expectedHarvestDate}</strong></span>
                    </div>
                  </div>

                  {onRemoveCrop && (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveCropId(confirmRemoveCropId === crop.id ? null : crop.id)}
                      className="self-start px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-black flex items-center gap-1 transition-colors cursor-pointer flex-shrink-0"
                      title={lang === 'te' ? 'కోత పూర్తయితే జాబితా నుండి తొలగించండి (ఖర్చులు అలాగే ఉంటాయి)' : 'Remove finished crop from list (keeps Finance expenses)'}
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{lang === 'te' ? 'కోత పూర్తయింది' : 'Harvest Over'}</span>
                    </button>
                  )}
                </div>

                {/* Inline Confirmation Banner preserving Finance Records */}
                {confirmRemoveCropId === crop.id && onRemoveCrop && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2.5">
                    <p className="text-xs font-bold text-amber-950 leading-relaxed">
                      {lang === 'te'
                        ? 'ఈ పంటను క్రియాశీల జాబితా నుండి తొలగించాలా? దీనికి సంబంధించిన ఖర్చులు మరియు అమ్మకాలు ఫైనాన్స్ విభాగంలో సురక్షితంగా అలాగే ఉంటాయి.'
                        : 'Remove this crop from your active crop list? All recorded expenses and sales in the Finance module will remain safely preserved.'}
                    </p>
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveCropId(null)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        {lang === 'te' ? 'రద్దు' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveCrop(crop.id);
                          setConfirmRemoveCropId(null);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{lang === 'te' ? 'తొలగించండి (ఖర్చులు ఉంచండి)' : 'Remove & Keep Expenses'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 6-Stage Visual Lifecycle Progress Bar */}
                <div className="bg-emerald-50/70 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 shadow-inner">
                  <div className="flex items-center justify-between text-xs font-black text-emerald-950 mb-2.5">
                    <span className="flex items-center gap-2">
                      <span className="text-xl">{currentStageObj.icon}</span>
                      <span>{t.cropsStage}: <strong className="text-emerald-800">{lang === 'te' ? currentStageObj.labelTe : currentStageObj.labelEn}</strong></span>
                    </span>
                    <span className="bg-white px-2 py-0.5 rounded-md border border-emerald-300 text-emerald-900 font-black">{crop.stageProgress}%</span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden border border-slate-300/60">
                    <div
                      className="bg-gradient-to-r from-emerald-500 via-emerald-600 to-emerald-800 h-3 rounded-full transition-all duration-500 shadow-xs"
                      style={{ width: `${crop.stageProgress}%` }}
                    ></div>
                  </div>

                  {/* Stage progression clickable icons */}
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-emerald-200/60 flex-wrap gap-2">
                    <span className="text-[11px] font-bold text-slate-600">
                      {t.cropsYieldEst}: <strong className="text-emerald-950 font-black">{crop.expectedYieldQuintals} క్వింటాళ్లు</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      {stages.map((st) => (
                        <button
                          key={st.id}
                          onClick={() => onUpdateCropStage(crop.id, st.id)}
                          className={`w-8 h-8 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center ${
                            crop.stage === st.id
                              ? 'bg-gradient-to-br from-emerald-900 to-emerald-800 text-white scale-110 shadow-md border border-emerald-500'
                              : 'bg-white hover:bg-emerald-100 text-slate-700 border border-slate-200'
                          }`}
                          title={lang === 'te' ? st.labelTe : st.labelEn}
                        >
                          {st.icon}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

        {/* Completed / Removed Harvests Archive Toggle */}
        {completedCrops.length > 0 && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowCompleted(prev => !prev)}
              className="text-xs font-black text-slate-600 hover:text-emerald-900 bg-white px-4 py-2 rounded-xl border border-slate-200 flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <Archive className="w-3.5 h-3.5 text-emerald-700" />
              <span>
                {showCompleted
                  ? (lang === 'te' ? `పూర్తయిన పంటలు దాచండి (${completedCrops.length})` : `Hide Completed Harvests (${completedCrops.length})`)
                  : (lang === 'te' ? `పూర్తయిన పంటలు చూడండి (${completedCrops.length}) — ఖర్చులు ఫైనాన్స్‌లో ఉన్నాయి` : `View Completed Harvests (${completedCrops.length}) — expenses kept in Finance`)}
              </span>
            </button>

            {showCompleted && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {completedCrops.map((c) => (
                  <div key={c.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <img src={c.imageUrl} alt={c.name} className="w-12 h-12 rounded-xl object-cover opacity-80" />
                      <div className="overflow-hidden">
                        <div className="font-black text-sm text-slate-800 truncate">
                          {lang === 'te' ? c.nameTe : c.name}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          {c.cultivationArea} {t.cropsAcres} • {lang === 'te' ? 'కోత పూర్తయింది' : 'Harvest Completed'}
                        </div>
                      </div>
                    </div>
                    {onRestoreCrop && (
                      <button
                        type="button"
                        onClick={() => onRestoreCrop(c.id)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-black flex items-center gap-1 cursor-pointer flex-shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{lang === 'te' ? 'తిరిగి చేర్చండి' : 'Restore'}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Farm Modal */}
      {isAddFarmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/70 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl border border-emerald-300 space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
              <h3 className="font-black text-emerald-950 text-lg">{t.cropsAddFarm}</h3>
              <button onClick={() => setIsAddFarmOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateFarm} className="space-y-3.5">
              <div>
                <label className="text-xs font-black text-emerald-950 block mb-1">Farm Name (పొలం పేరు):</label>
                <input
                  type="text"
                  placeholder="e.g. North Canal Farm (ఉత్తర కాలువ చేను)"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-black text-emerald-950 block mb-1">Total Acres (విస్తీర్ణం):</label>
                <input
                  type="number"
                  step="0.5"
                  value={farmArea}
                  onChange={(e) => setFarmArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-black text-emerald-950 block mb-1">Soil Type (నేల రకం):</label>
                <select
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-600 bg-white"
                >
                  <option value="Black Cotton Soil">నల్లరేగడి నేల (Black Cotton)</option>
                  <option value="Red Sandy Loam">ఎర్ర ఇసుక నేల (Red Loam)</option>
                  <option value="Alluvial Soil">ఒండ్రు మట్టి నేల (Alluvial)</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-emerald-900 to-emerald-800 text-white font-black rounded-xl text-sm hover:from-emerald-800 hover:to-emerald-700 shadow-md mt-3 cursor-pointer"
              >
                {t.btnSave}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Crop Modal */}
      {isAddCropOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/70 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl border border-emerald-300 space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
              <h3 className="font-black text-emerald-950 text-lg">{t.cropsAddCrop}</h3>
              <button onClick={() => setIsAddCropOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateCrop} className="space-y-3.5">
              <div>
                <label className="text-xs font-black text-emerald-950 block mb-1">Select Farm (పొలం):</label>
                <select
                  value={targetFarmId}
                  onChange={(e) => setTargetFarmId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold bg-white"
                >
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {lang === 'te' ? f.nameTe : f.name} ({f.totalArea} {t.cropsAcres})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-black text-emerald-950 block mb-1">Crop Type (పంట):</label>
                <select
                  value={cropType}
                  onChange={(e) => {
                    const ct = e.target.value as CropType;
                    setCropType(ct);
                    const defaultVar = CROP_BY_TYPE[ct]?.defaultVariety || '';
                    if (defaultVar) setCropVariety(defaultVar);
                  }}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold bg-white"
                >
                  {OFFICIAL_AP_CROPS.map((c) => (
                    <option key={c.type} value={c.type}>
                      {c.icon} {lang === 'te' ? c.nameTe : c.nameEn} ({c.categoryTe})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-black text-emerald-950 block mb-1">Variety (రకం / విత్తనం):</label>
                <input
                  type="text"
                  placeholder="e.g. BPT-5204, Guntur Teja"
                  value={cropVariety}
                  onChange={(e) => setCropVariety(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-black text-emerald-950 block mb-1">Acres (ఎకరాలు):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={cropArea}
                    onChange={(e) => setCropArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-emerald-950 block mb-1">Sowing Date:</label>
                  <input
                    type="date"
                    value={sowingDate}
                    onChange={(e) => setSowingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-emerald-950 block mb-1">Harvest Date:</label>
                  <input
                    type="date"
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-emerald-900 to-emerald-800 text-white font-black rounded-xl text-sm hover:from-emerald-800 hover:to-emerald-700 shadow-md mt-3 cursor-pointer"
              >
                {t.btnSave}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

import React, { useState } from 'react';
import {
  Sprout,
  Plus,
  Calendar,
  Layers,
  MapPin,
  Clock,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  X,
  Sparkles
} from 'lucide-react';
import { Language, Farm, Crop, CropStage, CropType } from '../../types';
import { translations } from '../../i18n/translations';

interface CropManagementModuleProps {
  farms: Farm[];
  crops: Crop[];
  lang: Language;
  onAddFarm: (farm: Omit<Farm, 'id'>) => void;
  onAddCrop: (crop: Omit<Crop, 'id'>) => void;
  onUpdateCropStage: (cropId: string, newStage: CropStage) => void;
}

export const CropManagementModule: React.FC<CropManagementModuleProps> = ({
  farms,
  crops,
  lang,
  onAddFarm,
  onAddCrop,
  onUpdateCropStage
}) => {
  const t = translations[lang];

  const [selectedFarmId, setSelectedFarmId] = useState<string>('all');
  const [isAddFarmOpen, setIsAddFarmOpen] = useState(false);
  const [isAddCropOpen, setIsAddCropOpen] = useState(false);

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
  const [harvestDate, setHarvestDate] = useState('2026-11-30');

  const filteredCrops = crops.filter(
    (c) => selectedFarmId === 'all' || c.farmId === selectedFarmId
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
    const cropImages: Partial<Record<CropType, string>> = {
      paddy: 'https://images.unsplash.com/photo-1536657464919-892534f60d6e?auto=format&fit=crop&w=800&q=80',
      chilli: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
      tomato: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
      groundnut: 'https://images.unsplash.com/photo-1568283096533-078a24930eb8?auto=format&fit=crop&w=800&q=80',
      cotton: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=800&q=80',
      sugarcane: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=800&q=80',
      maize: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80'
    };

    onAddCrop({
      farmId: targetFarmId || farms[0]?.id || 'farm-1',
      cropType: cropType,
      name: `${cropType.toUpperCase()} - ${cropVariety}`,
      nameTe: `${t[`crop${cropType.charAt(0).toUpperCase() + cropType.slice(1)}` as keyof typeof t] || cropType} - ${cropVariety}`,
      variety: cropVariety,
      cultivationArea: parseFloat(cropArea) || 1.5,
      sowingDate: new Date().toISOString().split('T')[0],
      expectedHarvestDate: harvestDate,
      stage: 'sowing',
      stageProgress: 20,
      imageUrl: cropImages[cropType] || cropImages.paddy || '',
      expectedYieldQuintals: 50,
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
            <span>🌾</span>
            <span>{t.cropsActiveCrops} ({crops.length})</span>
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
                </div>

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
                  onChange={(e) => setCropType(e.target.value as CropType)}
                  className="w-full px-3.5 py-2.5 border border-emerald-200 rounded-xl text-sm font-semibold bg-white"
                >
                  <option value="paddy">వరి (Paddy)</option>
                  <option value="chilli">మిరప (Chilli)</option>
                  <option value="tomato">టమోటా (Tomato)</option>
                  <option value="groundnut">వేరుశనగ (Groundnut)</option>
                  <option value="cotton">పత్తి (Cotton)</option>
                  <option value="sugarcane">చెరకు (Sugarcane)</option>
                  <option value="maize">మొక్కజొన్న (Maize)</option>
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
              <div className="grid grid-cols-2 gap-3">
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

import React, { useState } from 'react';
import { X, Check, Sprout, MapPin, Phone, User, Compass, Sparkles, Layers } from 'lucide-react';
import { Language, UserProfile, Farm, Crop, CropType, InterfaceMode } from '../../types';
import { translations } from '../../i18n/translations';
import { AP_DISTRICT_COORDS } from '../../services/weatherService';
import { OFFICIAL_AP_CROPS, CROP_BY_TYPE } from '../../data/cropCatalog';

interface CreateFarmerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onCreateFarmer: (
    newProfile: UserProfile,
    newFarm: Omit<Farm, 'id'>,
    newCrop: Omit<Crop, 'id'>
  ) => void;
}



export const CreateFarmerModal: React.FC<CreateFarmerModalProps> = ({
  isOpen,
  onClose,
  lang,
  onCreateFarmer
}) => {
  const t = translations[lang];

  const [name, setName] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [district, setDistrict] = useState('Guntur');
  const [village, setVillage] = useState('');
  const [mobile, setMobile] = useState('');
  const [farmName, setFarmName] = useState('');
  const [farmArea, setFarmArea] = useState('3.5');
  const [cropType, setCropType] = useState<CropType>('paddy');
  const [preferredMode, setPreferredMode] = useState<InterfaceMode>('simple');


  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const farmerId = `farmer-${Date.now()}`;
    const farmId = `farm-${Date.now()}`;
    const cropAreaNum = parseFloat(farmArea) || 3.0;

    const newProfile: UserProfile = {
      id: farmerId,
      name: name.trim(),
      nameTe: nameTe.trim() || name.trim(),
      role: 'farmer',
      mobile: mobile.trim() || '9848011223',
      state: 'Andhra Pradesh',
      district: district,
      village: village.trim() || 'AP Rural',
      language: lang,
      preferredMode: preferredMode,
      avatarUrl: ''
    };

    const newFarm: Omit<Farm, 'id'> = {
      userId: farmerId,
      name: farmName.trim() || `${name}'s Farm`,
      nameTe: farmName.trim() ? `${nameTe || name} పొలం` : `${nameTe || name} వ్యవసాయ క్షేత్రం`,
      village: village.trim() || 'AP Rural',
      district: district,
      totalArea: cropAreaNum,
      soilType: district === 'Kurnool' || district === 'Anantapur' ? 'Deep Black Cotton Soil' : 'Red Sandy Loam',
      soilTypeTe: district === 'Kurnool' || district === 'Anantapur' ? 'నల్లరేగడి నేల' : 'ఎర్ర ఇసుక నేల',
      irrigationSource: 'Borewell & Canal',
      irrigationSourceTe: 'బోరు బావి & కాలువ',
      imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'
    };

    const cropMeta = CROP_BY_TYPE[cropType] || OFFICIAL_AP_CROPS[0];

    const newCrop: Omit<Crop, 'id'> = {
      farmId: farmId,
      cropType: cropType,
      name: `${cropMeta.nameEn} Field`,
      nameTe: cropMeta.nameTe,
      variety: cropMeta.defaultVariety,
      cultivationArea: cropAreaNum,
      sowingDate: new Date().toISOString().split('T')[0],
      expectedHarvestDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      stage: 'growing',
      stageProgress: 45,
      imageUrl: cropMeta.imageUrl,
      expectedYieldQuintals: Math.round(cropAreaNum * cropMeta.standardYieldQuintalsPerAcre),
      status: 'active'
    };

    onCreateFarmer(newProfile, newFarm, newCrop);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl border border-emerald-300 w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0d2818] via-emerald-900 to-emerald-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-emerald-950 flex items-center justify-center font-black text-2xl shadow-lg border border-amber-200">
              🌾
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white">
                {lang === 'te' ? 'కొత్త రైతు నమోదు (New Farmer Profile)' : 'Create New Farmer Profile'}
              </h3>
              <p className="text-xs text-emerald-200/90 font-medium mt-0.5">
                {lang === 'te' ? 'మీ వివరాలు నమోదు చేసి వ్యక్తిగత డ్యాష్‌బోర్డ్ తెరవండి' : 'Register a new farmer account and initialize custom dashboard'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 overflow-y-auto space-y-5 flex-1">
          

          {/* Farmer Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                Farmer Name (English): <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Srinivasa Rao"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                రైతు పేరు (తెలుగు):
              </label>
              <input
                type="text"
                placeholder="ఉదా: శ్రీనివాస రావు"
                value={nameTe}
                onChange={(e) => setNameTe(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* District & Village */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                జిల్లా (AP District): <span className="text-rose-600">*</span>
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-black bg-white"
              >
                {Object.keys(AP_DISTRICT_COORDS).map((d) => (
                  <option key={d} value={d}>
                    {d} ({AP_DISTRICT_COORDS[d].nameTe})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                గ్రామం / మండలం (Village / Town):
              </label>
              <input
                type="text"
                placeholder="ఉదా: తెనాలి రూరల్ / నంద్యాల"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Mobile Number & Total Land */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                మొబైల్ నంబర్ (Mobile Number):
              </label>
              <input
                type="tel"
                placeholder="e.g. 9848011223"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-semibold focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                సాగు విస్తీర్ణం (Land Size in Acres):
              </label>
              <input
                type="number"
                step="0.5"
                value={farmArea}
                onChange={(e) => setFarmArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-black focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>
          </div>

          {/* Primary Crop & Preferred Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                ప్రధాన పంట (Primary Crop):
              </label>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value as CropType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-black bg-white"
              >
                {OFFICIAL_AP_CROPS.map((c) => (
                  <option key={c.type} value={c.type}>
                    {c.icon} {lang === 'te' ? c.nameTe : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-black text-emerald-950 block mb-1">
                ప్రాధాన్య శైలి (Dashboard Style):
              </label>
              <select
                value={preferredMode}
                onChange={(e) => setPreferredMode(e.target.value as InterfaceMode)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-black bg-white"
              >
                <option value="simple">🖼️ సులభ శైలి (Simple Mode - Big Photos)</option>
                <option value="standard">📊 పూర్తి వివరాలు (Standard Analytics)</option>
              </select>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-base shadow-xl shadow-emerald-950/25 transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer active:scale-98"
          >
            <Check className="w-5 h-5 text-amber-300" />
            <span>{lang === 'te' ? 'రైతు ఖాతా సృష్టించి డ్యాష్‌బోర్డ్ తెరవండి' : 'Create Farmer & Open Dashboard'}</span>
          </button>

        </form>

      </div>
    </div>
  );
};

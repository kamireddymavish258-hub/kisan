import React, { useState } from 'react';
import {
  Sprout,
  Phone,
  Lock,
  ArrowRight,
  UserPlus,
  LogIn,
  ShieldCheck,
  MapPin,
  Sparkles,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  HelpCircle,
  Languages,
  Users,
  Loader2,
  Zap
} from 'lucide-react';
import { Language, UserProfile, Farm, Crop, CropType } from '../../types';
import { AP_DISTRICT_COORDS } from '../../services/weatherService';
import { OFFICIAL_AP_CROPS } from '../../data/cropCatalog';
import { loginFarmer, registerFarmer } from '../../services/dbService';

interface FarmerLoginPortalProps {
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  profiles: UserProfile[];
  onLogin: (profile: UserProfile) => void;
  onRegister: (profile: UserProfile, initialFarm?: Farm, initialCrop?: Crop) => void;
}

/** Generate a consistent colour from a string */
function getInitialsColor(name: string): string {
  const colors = [
    'bg-emerald-700', 'bg-teal-700', 'bg-cyan-700',
    'bg-amber-600', 'bg-orange-600', 'bg-rose-700',
    'bg-violet-700', 'bg-indigo-700', 'bg-sky-700'
  ];
  const idx = (name.charCodeAt(0) || 0) % colors.length;
  return colors[idx];
}

function getInitials(name: string): string {
  return name.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '🌾';
}

const CROP_OPTIONS = OFFICIAL_AP_CROPS.map(c => ({
  type: c.type,
  nameTe: c.nameTe,
  nameEn: c.nameEn,
  icon: c.icon
}));

export const FarmerLoginPortal: React.FC<FarmerLoginPortalProps> = ({
  lang,
  onLanguageChange,
  profiles,
  onLogin,
  onRegister
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginMobile, setLoginMobile] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Registration form state
  const [regName, setRegName] = useState('');
  const [regNameTe, setRegNameTe] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regDistrict, setRegDistrict] = useState('Guntur');
  const [regVillage, setRegVillage] = useState('');
  const [regAcres, setRegAcres] = useState('3.0');
  const [regCrop, setRegCrop] = useState<CropType>('paddy');
  const [regError, setRegError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const districts = Object.keys(AP_DISTRICT_COORDS);

  // Quick select an existing farmer account and optionally log in immediately
  const handleQuickSelect = async (p: UserProfile, directLogin: boolean = false) => {
    setLoginMobile(p.mobile);
    setLoginPin(p.pin || '1234');
    setLoginError(null);

    if (directLogin) {
      setIsLoading(true);
      try {
        const authed = await loginFarmer(p.mobile, p.pin || '1234');
        onLogin(authed || p);
      } catch (err) {
        onLogin(p);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Perform login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const cleanMobile = loginMobile.trim().replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      setLoginError(
        lang === 'te'
          ? 'దయచేసి 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'
          : 'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (!loginPin.trim()) {
      setLoginError(
        lang === 'te'
          ? 'దయచేసి 4 అంకెల సెక్యూరిటీ పిన్ నమోదు చేయండి.'
          : 'Please enter your 4-digit PIN.'
      );
      return;
    }

    setIsLoading(true);
    try {
      // 1. Try backend/db login
      const matchedUser = await loginFarmer(cleanMobile, loginPin.trim());

      if (matchedUser) {
        onLogin(matchedUser);
        return;
      }

      // 2. Try in-memory profiles prop
      const fallbackUser = profiles.find(p => {
        const pMobile = p.mobile.replace(/\D/g, '');
        return pMobile === cleanMobile;
      });

      if (!fallbackUser) {
        setLoginError(
          lang === 'te'
            ? 'ఈ మొబైల్ నంబర్‌తో ఖాతా కనుగొనబడలేదు. దయచేసి "కొత్త రైతు నమోదు" ఎంచుకోండి లేదా డెమో ఖాతాను ప్రయత్నించండి.'
            : 'No farmer account found with this mobile. Please register or tap a demo profile above.'
        );
        return;
      }

      const expectedPin = fallbackUser.pin || '1234';
      if (loginPin.trim() !== expectedPin) {
        setLoginError(
          lang === 'te'
            ? 'తప్పు పిన్ (PIN). డిఫాల్ట్ డెమో పిన్: 1234.'
            : 'Incorrect PIN. Default demo PIN is 1234.'
        );
        return;
      }

      onLogin(fallbackUser);
    } catch (err) {
      console.warn('Login error:', err);
      // If error occurs, check local profiles
      const fallbackUser = profiles.find(p => p.mobile.replace(/\D/g, '') === cleanMobile);
      if (fallbackUser && (fallbackUser.pin || '1234') === loginPin.trim()) {
        onLogin(fallbackUser);
      } else {
        setLoginError(
          lang === 'te'
            ? 'లాగిన్ లోపం సంభవించింది. దయచేసి మళ్లీ ప్రయత్నించండి.'
            : 'Login failed. Please verify credentials or tap a demo profile.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Perform registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName.trim()) {
      setRegError(lang === 'te' ? 'రైతు పేరు తప్పనిసరి.' : 'Farmer name is required.');
      return;
    }

    const cleanMobile = regMobile.trim().replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      setRegError(lang === 'te' ? '10 అంకెల సరైన మొబైల్ నంబర్ నమోదు చేయండి.' : 'Enter a valid 10-digit mobile number.');
      return;
    }

    // Check if mobile already exists locally
    const exists = profiles.some(p => p.mobile.replace(/\D/g, '') === cleanMobile);
    if (exists) {
      setRegError(
        lang === 'te'
          ? 'ఈ మొబైల్ నంబర్‌తో ఇప్పటికే ఖాతా ఉంది. దయచేసి లాగిన్ అవ్వండి.'
          : 'An account with this mobile already exists. Please log in.'
      );
      return;
    }

    setIsRegistering(true);
    const cleanPin = regPin.trim() || '1234';
    const newUserId = `farmer-${Date.now()}`;
    const newFarmId = `farm-${Date.now()}`;
    const newCropId = `crop-${Date.now()}`;

    const newProfile: UserProfile = {
      id: newUserId,
      name: regName.trim(),
      nameTe: regNameTe.trim() || regName.trim(),
      role: 'farmer',
      mobile: cleanMobile,
      state: 'Andhra Pradesh',
      district: regDistrict,
      village: regVillage.trim() || 'గ్రామం',
      language: lang,
      preferredMode: 'simple',
      avatarUrl: '',
      pin: cleanPin
    };

    const parsedAcres = parseFloat(regAcres) || 3.0;
    const selectedCropMeta = CROP_OPTIONS.find(c => c.type === regCrop) || CROP_OPTIONS[0];

    const initialFarm: Farm = {
      id: newFarmId,
      userId: newUserId,
      name: `${regName.trim()}'s Land`,
      nameTe: `${newProfile.nameTe} పొలం`,
      village: newProfile.village,
      district: regDistrict,
      totalArea: parsedAcres,
      soilType: 'Red Loam / Clay',
      soilTypeTe: 'ఎర్ర నేల / ఒండ్రు నేల',
      irrigationSource: 'Borewell / Canal',
      irrigationSourceTe: 'బోరు బావి / కాలువ',
      imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=600&q=80'
    };

    const initialCrop: Crop = {
      id: newCropId,
      farmId: newFarmId,
      cropType: regCrop,
      name: selectedCropMeta.nameEn,
      nameTe: selectedCropMeta.nameTe,
      variety: 'Local High Yield',
      cultivationArea: parsedAcres,
      sowingDate: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
      expectedHarvestDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      stage: 'growing',
      stageProgress: 45,
      imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
      expectedYieldQuintals: Math.round(parsedAcres * 22),
      status: 'active'
    };

    try {
      await registerFarmer(newProfile, initialFarm, initialCrop);
      onRegister(newProfile, initialFarm, initialCrop);
    } catch (err) {
      console.warn('Registration sync error:', err);
      onRegister(newProfile, initialFarm, initialCrop);
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#062012] via-[#0d3b20] to-[#082816] text-slate-100 flex flex-col justify-between relative overflow-hidden select-none">
      
      {/* Ambient Agricultural Glow Orbs */}
      <div className="absolute top-[-100px] left-[-100px] w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

      {/* Top Navbar Header */}
      <header className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-4 sm:py-6 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white p-1 flex items-center justify-center shadow-lg shadow-amber-400/20 border border-amber-200 overflow-hidden">
            <img
              src="/kisansethu-logo.jpg"
              alt="KisanSethu Logo"
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {lang === 'te' ? 'కిసాన్ సేతు' : 'KisanSethu'}
              </h1>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-400 text-emerald-950 shadow-xs hidden sm:inline-block">
                AP 26 Districts
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-emerald-300 font-semibold">
              {lang === 'te' ? 'రైతు భవితకు సురక్షిత డిజిటల్ వారధి' : 'Andhra Pradesh Smart Agriculture Gateway'}
            </p>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onLanguageChange(lang === 'te' ? 'en' : 'te')}
            className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs active:scale-95"
          >
            <Languages className="w-3.5 h-3.5 text-amber-300" />
            <span>{lang === 'te' ? 'English' : 'తెలుగు'}</span>
          </button>
        </div>
      </header>

      {/* Main Authentication Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-4 sm:py-8 max-w-4xl mx-auto w-full">
        {/* Visual Feature Highlights */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-6 text-xs font-bold">
          <span className="px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-400/30 text-emerald-200 flex items-center gap-1.5 backdrop-blur-md shadow-xs">
            ⚡ {lang === 'te' ? '26 జిల్లాల లైవ్ మండి ధరలు' : '26 AP Districts Live Mandi'}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-400/30 text-emerald-200 flex items-center gap-1.5 backdrop-blur-md shadow-xs">
            🌦️ {lang === 'te' ? 'రియల్-టైమ్ వాతావరణం' : 'Real-time Weather'}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-400/30 text-emerald-200 flex items-center gap-1.5 backdrop-blur-md shadow-xs">
            🤖 {lang === 'te' ? 'Google Gemini AI అసిస్టెంట్' : 'Gemini AI Agronomist'}
          </span>
        </div>

        <div className="w-full max-w-xl bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-emerald-500/20 text-slate-900 overflow-hidden flex flex-col">
          
          {/* Segmented Top Tabs */}
          <div className="grid grid-cols-2 p-2 bg-emerald-950/10 border-b border-emerald-900/10">
            <button
              onClick={() => { setTab('login'); setLoginError(null); }}
              className={`py-2.5 sm:py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                tab === 'login'
                  ? 'bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md'
                  : 'text-emerald-950 hover:bg-white/60'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>{lang === 'te' ? 'రైతు లాగిన్' : 'Farmer Login'}</span>
            </button>
            <button
              onClick={() => { setTab('register'); setRegError(null); }}
              className={`py-2.5 sm:py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                tab === 'register'
                  ? 'bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md'
                  : 'text-emerald-950 hover:bg-white/60'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>{lang === 'te' ? 'కొత్త రైతు నమోదు' : 'New Farmer Sign Up'}</span>
            </button>
          </div>

          <div className="p-5 sm:p-8 space-y-5 sm:space-y-6">

            {/* TAB 1: LOGIN */}
            {tab === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4 sm:space-y-5">
                
                <div className="text-center space-y-1">
                  <div className="flex justify-center mb-1">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-50/90 p-1.5 border border-emerald-200/80 shadow-xs flex items-center justify-center overflow-hidden">
                      <img
                        src="/kisansethu-logo.jpg"
                        alt="KisanSethu Logo"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </div>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-emerald-950">
                    {lang === 'te' ? 'మీ రైతు ఖాతాలోకి లాగిన్ అవ్వండి' : 'Log In to Farm Dashboard'}
                  </h2>
                  <p className="text-xs text-slate-500 font-semibold">
                    {lang === 'te'
                      ? 'మొబైల్ నంబర్ మరియు 4 అంకెల పిన్ నమోదు చేయండి'
                      : 'Enter 10-digit mobile number and 4-digit PIN'}
                  </p>
                </div>

                {/* Instant Guest / 1-Tap Access Header */}
                <div className="bg-emerald-50/90 border border-emerald-200/90 rounded-2xl p-3 sm:p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-black text-emerald-950 uppercase tracking-wide">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-700" />
                      {lang === 'te' ? 'నమూనా ఖాతాలు (1-ట్యాప్ లాగిన్):' : 'Demo Farmer Accounts (1-Tap):'}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-bold lowercase bg-emerald-100/80 px-2 py-0.5 rounded-full">
                      PIN: 1234
                    </span>
                  </div>

                  {/* Demo Profile Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {profiles.slice(0, 3).map((p) => {
                      const isSelected = loginMobile === p.mobile;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleQuickSelect(p, false)}
                          className={`p-2 rounded-xl border text-left flex items-center justify-between sm:flex-col sm:items-start gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-900 text-white border-emerald-950 shadow-md scale-[1.01]'
                              : 'bg-white hover:bg-emerald-100/70 border-emerald-200 text-emerald-950'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center font-black text-white text-[10px] ${getInitialsColor(p.name)}`}>
                              {getInitials(p.name)}
                            </div>
                            <div className="truncate">
                              <div className="text-xs font-black truncate max-w-[120px]">
                                {lang === 'te' ? p.nameTe : p.name}
                              </div>
                              <div className={`text-[10px] font-medium truncate ${isSelected ? 'text-emerald-200' : 'text-slate-500'}`}>
                                📍 {p.district}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickSelect(p, true);
                            }}
                            className={`text-[10px] font-black px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-400 text-emerald-950 border-amber-300'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-200'
                            }`}
                            title="Direct Login"
                          >
                            {lang === 'te' ? 'వెంటనే ప్రవేశం ⚡' : 'Enter ⚡'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile Number Field */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                    {lang === 'te' ? '📱 మొబైల్ నంబర్' : '📱 Mobile Number'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={loginMobile}
                      onChange={(e) => setLoginMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9848022334"
                      className="w-full pl-12 pr-4 py-2.5 sm:py-3 rounded-2xl border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 font-bold text-base outline-none transition-all shadow-xs"
                    />
                  </div>
                </div>

                {/* 4-Digit Security PIN */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-black uppercase tracking-wider text-emerald-950">
                      {lang === 'te' ? '🔒 4 అంకెల సెక్యూరిటీ పిన్ (PIN)' : '🔒 4-Digit Security PIN'}
                    </label>
                    <span className="text-[11px] text-emerald-700 font-bold">
                      {lang === 'te' ? 'డెమో పిన్: 1234' : 'Default demo PIN: 1234'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      maxLength={4}
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full px-4 py-2.5 sm:py-3 rounded-2xl border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 font-black text-xl tracking-widest outline-none transition-all shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(v => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                    >
                      {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Error Banner */}
                {loginError && (
                  <div className="p-3 sm:p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-950 text-xs font-bold flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                {/* Submit Login Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 hover:from-emerald-800 hover:to-emerald-900 text-white font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/25 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-70"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{lang === 'te' ? 'లాగిన్ అవుతోంది...' : 'Signing In...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{lang === 'te' ? 'పొలం ఖాతాలోకి ప్రవేశించండి' : 'Sign In to Farm Dashboard'}</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>

                {/* 1-Click Fast Guest Entry */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => handleQuickSelect(profiles[0], true)}
                    className="w-full py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300/80 text-amber-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-amber-600 fill-amber-500" />
                    <span>
                      {lang === 'te'
                        ? 'త్వరిత డెమో ప్రవేశం (రామయ్య నాయుడు - గుంటూరు)'
                        : 'Quick Demo Access (Ramayya Naidu - Guntur)'}
                    </span>
                  </button>
                </div>

                {/* Switch to Register */}
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setTab('register'); setRegError(null); }}
                    className="text-xs font-black text-emerald-800 hover:text-emerald-950 hover:underline cursor-pointer"
                  >
                    {lang === 'te'
                      ? 'ఇంకా ఖాతా లేదా? కొత్త రైతుగా నమోదు చేసుకోండి →'
                      : "Don't have an account? Register as a new farmer →"}
                  </button>
                </div>

              </form>
            )}

            {/* TAB 2: REGISTER */}
            {tab === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5 sm:space-y-4">
                
                <div className="text-center space-y-1">
                  <h2 className="text-xl sm:text-2xl font-black text-emerald-950">
                    {lang === 'te' ? 'కొత్త రైతు నమోదు (Sign Up)' : 'Register New Farmer Account'}
                  </h2>
                  <p className="text-xs text-slate-500 font-semibold">
                    {lang === 'te'
                      ? 'మీ స్వంత పొలం, పంటలు మరియు ఆదాయ-వ్యయాలను ప్రత్యేకంగా ట్రాక్ చేయండి'
                      : 'Set up your individual farm profile, crops, and ledgers'}
                  </p>
                </div>

                {/* Full Name Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'రైతు పేరు (ఇంగ్లీష్)' : 'Full Name (English)'}
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Venkata Rao"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'రైతు పేరు (తెలుగు)' : 'Name in Telugu (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={regNameTe}
                      onChange={(e) => setRegNameTe(e.target.value)}
                      placeholder="ఉదా: వెంకట్రావు"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none"
                    />
                  </div>
                </div>

                {/* Mobile & PIN Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'మొబైల్ నంబర్ (10 అంకెలు)' : 'Mobile Number (10 Digits)'}
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      value={regMobile}
                      onChange={(e) => setRegMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9848012345"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'రహస్య పిన్ (4 అంకెలు)' : 'Secret PIN (4 Digits)'}
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      required
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="1234"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none"
                    />
                  </div>
                </div>

                {/* District & Village Dropdowns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'జిల్లా (ఆంధ్రప్రదేశ్)' : 'District (AP 26 Districts)'}
                    </label>
                    <select
                      value={regDistrict}
                      onChange={(e) => setRegDistrict(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none bg-white"
                    >
                      {districts.map(d => (
                        <option key={d} value={d}>
                          {d} ({AP_DISTRICT_COORDS[d]?.nameTe || d})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'గ్రామం / మండలం' : 'Village / Mandal'}
                    </label>
                    <input
                      type="text"
                      value={regVillage}
                      onChange={(e) => setRegVillage(e.target.value)}
                      placeholder={lang === 'te' ? 'ఉదా: తెనాలి రూరల్' : 'e.g. Tenali Rural'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none"
                    />
                  </div>
                </div>

                {/* Land Area & Primary Crop */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'సాగు విస్తీర్ణం (ఎకరాలు)' : 'Cultivation Land (Acres)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="100"
                      value={regAcres}
                      onChange={(e) => setRegAcres(e.target.value)}
                      placeholder="3.0"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'ప్రధాన పంట' : 'Primary Crop'}
                    </label>
                    <select
                      value={regCrop}
                      onChange={(e) => setRegCrop(e.target.value as CropType)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-sm outline-none bg-white"
                    >
                      {CROP_OPTIONS.map(c => (
                        <option key={c.type} value={c.type}>
                          {c.icon} {lang === 'te' ? c.nameTe : c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Registration Error */}
                {regError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs font-bold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                {/* Register Submit Button */}
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 hover:from-emerald-800 hover:to-emerald-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/25 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-70"
                >
                  {isRegistering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{lang === 'te' ? 'ఖాతా సృష్టించబడుతోంది...' : 'Creating Account...'}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>{lang === 'te' ? 'రైతు ఖాతా సృష్టించి ప్రవేశించండి' : 'Create Account & Enter Farm'}</span>
                    </>
                  )}
                </button>

                {/* Switch to Login */}
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => { setTab('login'); setLoginError(null); }}
                    className="text-xs font-black text-emerald-800 hover:text-emerald-950 hover:underline cursor-pointer"
                  >
                    {lang === 'te'
                      ? 'ఇప్పటికే ఖాతా ఉందా? లాగిన్ అవ్వండి →'
                      : 'Already have an account? Sign In →'}
                  </button>
                </div>

              </form>
            )}

          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 max-w-7xl mx-auto w-full px-4 py-4 text-center text-xs text-emerald-300/80 font-medium">
        {lang === 'te'
          ? '© 2026 కిసాన్ సేతు • ఆంధ్రప్రదేశ్ ప్రభుత్వం & AGMARKNET ప్రత్యక్ష మద్దతు'
          : '© 2026 KisanSethu • Supported by Govt of Andhra Pradesh & AGMARKNET'}
      </footer>

    </div>
  );
};

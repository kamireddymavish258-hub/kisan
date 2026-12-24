import React, { useState } from 'react';
import {
  Sprout,
  Lock,
  ArrowRight,
  UserPlus,
  LogIn,
  ShieldCheck,
  TrendingUp,
  Scale,
  CloudSun,
  Bot,
  Mic,
  Eye,
  EyeOff,
  AlertCircle,
  Languages,
  Loader2,
  X,
  CheckCircle2,
  Database,
  Landmark
} from 'lucide-react';
import { Language, UserProfile, Farm, Crop, CropType } from '../../types';
import { AP_DISTRICT_COORDS } from '../../services/weatherService';
import { OFFICIAL_AP_CROPS } from '../../data/cropCatalog';
import { loginWithEmail, registerWithEmail } from '../../services/dbService';

interface FarmerLoginPortalProps {
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  profiles: UserProfile[];
  onLogin: (profile: UserProfile) => void;
  onRegister: (profile: UserProfile, initialFarm?: Farm, initialCrop?: Crop) => void;
}

const CROP_OPTIONS = OFFICIAL_AP_CROPS.filter(c => c.type !== 'other').map(c => ({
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
  // Corner auth panel state
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');

  // Login form state (Email or Admin ID + Password)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Registration form state (Supabase Auth Email + Password)
  const [regName, setRegName] = useState('');
  const [regNameTe, setRegNameTe] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regDistrict, setRegDistrict] = useState('Guntur');
  const [regVillage, setRegVillage] = useState('');
  const [regAcres, setRegAcres] = useState('3.0');
  const [regCrop, setRegCrop] = useState<CropType>('paddy');
  const [regError, setRegError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const districts = Object.keys(AP_DISTRICT_COORDS);

  const openCornerAuth = (mode: 'login' | 'register') => {
    setTab(mode);
    setLoginError(null);
    setRegError(null);
    setIsAuthOpen(true);
  };

  // Perform Supabase Email + Password Login (or private Admin login)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginNotice(null);

    const cleanIdentifier = loginEmail.trim();
    if (!cleanIdentifier) {
      setLoginError(
        lang === 'te'
          ? 'దయచేసి మీ ఇమెయిల్ లేదా మొబైల్ నంబర్ నమోదు చేయండి.'
          : 'Please enter your email or mobile number.'
      );
      return;
    }

    if (!loginPassword.trim()) {
      setLoginError(
        lang === 'te'
          ? 'దయచేసి మీ పాస్‌వర్డ్ నమోదు చేయండి.'
          : 'Please enter your password.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const { profile, error } = await loginWithEmail(cleanIdentifier, loginPassword.trim());
      if (profile) {
        onLogin(profile);
        return;
      }

      setLoginError(
        error ||
          (lang === 'te'
            ? 'ఇమెయిల్ లేదా పాస్‌వర్డ్ తప్పుగా ఉంది.'
            : 'Invalid email or password.')
      );
    } catch (err) {
      console.warn('Login error:', err);
      setLoginError(
        lang === 'te'
          ? 'లాగిన్ విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.'
          : 'Login failed. Please verify your email and password.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Perform Supabase Auth Email + Password Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setLoginNotice(null);

    if (!regName.trim()) {
      setRegError(lang === 'te' ? 'రైతు పేరు తప్పనిసరి.' : 'Farmer name is required.');
      return;
    }

    const cleanEmail = regEmail.trim().toLowerCase();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setRegError(
        lang === 'te'
          ? 'దయచేసి సరైన ఇమెయిల్ చిరునామా నమోదు చేయండి.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    const cleanMobile = regMobile.trim().replace(/\D/g, '');
    if (cleanMobile.length > 0 && cleanMobile.length < 10) {
      setRegError(
        lang === 'te'
          ? '10 అంకెల సరైన మొబైల్ నంబర్ నమోదు చేయండి.'
          : 'Enter a valid 10-digit mobile number.'
      );
      return;
    }

    const cleanPassword = regPassword.trim();
    if (cleanPassword.length < 6) {
      setRegError(
        lang === 'te'
          ? 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    setIsRegistering(true);
    const parsedAcres = parseFloat(regAcres) || 3.0;
    const selectedCropMeta = CROP_OPTIONS.find(c => c.type === regCrop) || CROP_OPTIONS[0];
    const displayTe = regNameTe.trim() || regName.trim();
    const displayVillage = regVillage.trim() || 'గ్రామం';

    try {
      const result = await registerWithEmail({
        email: cleanEmail,
        password: cleanPassword,
        name: regName.trim(),
        nameTe: displayTe,
        mobile: cleanMobile,
        district: regDistrict,
        village: displayVillage,
        language: lang,
        farm: {
          name: `${regName.trim()}'s Land`,
          nameTe: `${displayTe} పొలం`,
          village: displayVillage,
          district: regDistrict,
          totalArea: parsedAcres,
          soilType: 'Red Loam / Clay',
          soilTypeTe: 'ఎర్ర నేల / ఒండ్రు నేల',
          irrigationSource: 'Borewell / Canal',
          irrigationSourceTe: 'బోరు బావి / కాలువ',
          imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=600&q=80'
        },
        crop: {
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
        }
      });

      if (!result.success) {
        setRegError(
          result.error ||
            (lang === 'te'
              ? 'ఖాతా నమోదు విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.'
              : 'Account registration failed. Please try again.')
        );
        return;
      }

      if (result.requiresEmailConfirmation) {
        setLoginEmail(cleanEmail);
        setLoginPassword('');
        setTab('login');
        setLoginNotice(
          lang === 'te'
            ? 'ఖాతా సృష్టించబడింది! దయచేసి మీ ఇమెయిల్‌లోని కన్ఫర్మేషన్ లింక్ క్లిక్ చేసి లాగిన్ అవ్వండి.'
            : 'Account created! Please check your email inbox to confirm your address, then sign in.'
        );
        return;
      }

      if (result.profile) {
        onRegister(result.profile, result.farm, result.crop);
      }
    } catch (err) {
      console.warn('Registration sync error:', err);
      setRegError(
        lang === 'te'
          ? 'సర్వర్ లోపం. దయచేసి మళ్లీ ప్రయత్నించండి.'
          : 'Could not save account to database. Please try again.'
      );
    } finally {
      setIsRegistering(false);
    }
  };

  const features = [
    {
      icon: TrendingUp,
      color: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
      titleEn: 'Live AGMARKNET Mandi Rates',
      titleTe: 'లైవ్ AGMARKNET మండి ధరలు',
      descEn: 'Real daily APMC auction prices across all 26 Andhra Pradesh districts with strict source tags (LIVE / DELAYED) and target price alerts.',
      descTe: 'ఆంధ్రప్రదేశ్ 26 జిల్లాలలోని APMC మార్కెట్ యార్డుల వాస్తవ ధరలు, సోర్స్ లేబుల్స్ మరియు ధర అలర్ట్‌లు.'
    },
    {
      icon: Scale,
      color: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
      titleEn: 'CACP Cost & Break-Even Engine',
      titleTe: 'CACP సాగు ఖర్చు & బ్రేక్-ఈవెన్',
      descEn: 'Computes Cost A2, Cost A2+FL (including unpaid family labour), and Cost C2 per quintal, compared directly against Govt MSP & AP averages.',
      descTe: 'Cost A2, A2+FL మరియు C2 ఖర్చులను క్వింటాల్‌కు లెక్కించి, ప్రభుత్వ MSP ధరతో ప్రత్యక్ష పోలిక చూపుతుంది.'
    },
    {
      icon: Landmark,
      color: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
      titleEn: 'Sell-Now vs. Hold Advisor',
      titleTe: 'అమ్మాలా లేదా ఆగాలా? సలహాదారు',
      descEn: 'Evaluates seasonal price ranges, storage shrinkage, working-capital interest, and partial-sale splits when urgent cash is needed.',
      descTe: 'సీజనల్ ధరల శ్రేణి, నిల్వ ఖర్చులు, వడ్డీ మరియు తక్షణ నగదు అవసరాలకు పాక్షిక విక్రయ విశ్లేషణ.'
    },
    {
      icon: CloudSun,
      color: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
      titleEn: 'District & GPS Weather',
      titleTe: 'జిల్లా & GPS వాతావరణం',
      descEn: 'Live Open-Meteo forecasts with rain probability, wind speed, and field spray suitability advisories.',
      descTe: 'వర్షం అవకాశం, గాలి వేగం మరియు మందుల పిచికారీ అనుకూలతపై ప్రత్యక్ష వాతావరణ సూచనలు.'
    },
    {
      icon: Sprout,
      color: 'bg-lime-500/15 text-lime-300 border-lime-400/30',
      titleEn: 'Crop Lifecycle & Ledger',
      titleTe: 'పంట దశలు & ఖర్చుల ఖాతా',
      descEn: 'Auto-advancing crop stages from sowing to harvest, plus permanent expense & revenue ledgers even after harvest completion.',
      descTe: 'విత్తనం నుండి కోత వరకు ఆటోమేటిక్ పంట దశలు మరియు కోత తర్వాత కూడా భద్రపరచబడే ఖర్చు-ఆదాయ లెక్కలు.'
    },
    {
      icon: Bot,
      color: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
      titleEn: 'Gemini AI & Telugu Voice',
      titleTe: 'Gemini AI & తెలుగు వాయిస్',
      descEn: 'Grounded bilingual AI advisor referencing live AP mandi & weather data, paired with hands-free Telugu voice assistance.',
      descTe: 'లైవ్ మండి & వాతావరణ డేటా ఆధారంగా తెలుగులో సలహాలు ఇచ్చే AI మరియు వాయిస్ సాయం.'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#062012] via-[#0b331c] to-[#071f12] text-slate-100 flex flex-col justify-between relative overflow-x-hidden">

      {/* Ambient Background Glow */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

      {/* Top Navigation Bar with Corner Login Controls */}
      <header className="sticky top-0 z-30 bg-[#062012]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white p-1 flex items-center justify-center shadow-md border border-amber-200 overflow-hidden flex-shrink-0">
              <img
                src="/kisansethu-logo.jpg"
                alt="KisanSethu Logo"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {lang === 'te' ? 'కిసాన్ సేతు' : 'KisanSethu'}
                </span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-400 text-emerald-950 hidden sm:inline-block">
                  AP 26 Districts
                </span>
              </div>
              <p className="text-[11px] text-emerald-300/90 font-semibold hidden sm:block">
                {lang === 'te' ? 'రైతు ఆదాయ & మార్కెట్ నిర్ణయ వేదిక' : 'Farm Cost & Market Decision Platform'}
              </p>
            </div>
          </div>

          {/* Top-Right Corner: Language + Sign Up + Login */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLanguageChange(lang === 'te' ? 'en' : 'te')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-amber-300" />
              <span>{lang === 'te' ? 'EN' : 'తెలుగు'}</span>
            </button>

            <button
              type="button"
              onClick={() => openCornerAuth('register')}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
              <span>{lang === 'te' ? 'నమోదు' : 'Sign Up'}</span>
            </button>

            <button
              type="button"
              onClick={() => openCornerAuth('login')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs shadow-lg shadow-amber-400/20 transition-all cursor-pointer active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Project Overview Content */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-12">

        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/70 border border-emerald-400/30 text-emerald-200 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>
                {lang === 'te'
                  ? 'RBK & e-Crop వ్యవస్థలకు అనుబంధ డిజిటల్ వేదిక'
                  : 'Designed as a Decision Companion to AP RBKs & e-Crop'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight tracking-tight">
              {lang === 'te'
                ? 'నేటి మండి ధర మీ పంట ఖర్చుకు లాభదాయకమేనా?'
                : 'What Does Today’s Mandi Price Mean for Your Crop & Cost?'}
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/85 max-w-2xl leading-relaxed font-medium">
              {lang === 'te'
                ? 'కిసాన్ సేతు ఆంధ్రప్రదేశ్ రైతుల కోసం రూపొందించబడిన స్మార్ట్ వ్యవసాయ వేదిక. ఇది ప్రభుత్వ AGMARKNET ప్రత్యక్ష మార్కెట్ ధరలను మీ వ్యక్తిగత CACP సాగు ఖర్చులు (A2, A2+FL, C2) మరియు MSP తో పోల్చి, పంట ఎప్పుడు అమ్మాలో స్పష్టమైన నిర్ణయం తీసుకోవడంలో సహాయపడుతుంది.'
                : 'KisanSethu bridges the gap between raw market tickers and farm-level profitability for Andhra Pradesh farmers. By combining verified AGMARKNET mandi rates with CACP cost accounting (A2, A2+FL, C2) and Govt MSP benchmarks, it turns daily prices into clear selling decisions.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openCornerAuth('login')}
                className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-sm flex items-center gap-2 shadow-xl shadow-amber-400/20 transition-all cursor-pointer active:scale-95"
              >
                <LogIn className="w-4 h-4" />
                <span>{lang === 'te' ? 'ఖాతాలోకి లాగిన్ అవ్వండి' : 'Sign In to Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openCornerAuth('register')}
                className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-emerald-300" />
                <span>{lang === 'te' ? 'కొత్త రైతు నమోదు' : 'Create Farmer Account'}</span>
              </button>
            </div>
          </div>

          {/* Right Highlight Card: Research & Reliability Pillars */}
          <div className="lg:col-span-4 bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-wider">
              <Database className="w-4 h-4" />
              <span>{lang === 'te' ? 'ప్రామాణిక డేటా సూత్రాలు' : 'Grounded Architecture'}</span>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-emerald-50/90 font-medium">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{lang === 'te' ? 'నకిలీ లేదా ఊహాజనిత ధరలు ఉండవు — డేటా లేకపోతే స్పష్టంగా చూపుతుంది.' : 'Zero fabricated numbers: missing prices show "Not Available" rather than estimates.'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{lang === 'te' ? 'అధికారిక CACP (A2, A2+FL, C2) మరియు MSP 2024–25 ప్రమాణాలు.' : 'Official CACP A2 / A2+FL / C2 cost hierarchy & Kharif/Rabi 2024–25 MSP.'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{lang === 'te' ? 'రైతులకు సులభమైన దృశ్య (Visual) మరియు తెలుగు వాయిస్ మోడ్‌లు.' : 'Simple Visual, Standard Analytics, and Telugu Voice-First modes.'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mic className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                <span>{lang === 'te' ? 'వ్యవసాయ వ్యర్థాల (గడ్డి, ఊక) నుండి అదనపు ఆదాయ మార్గాలు.' : 'By-product monetization directory for paddy straw, husk, and residue.'}</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Core Modules Grid */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                {lang === 'te' ? 'ప్రాజెక్ట్ ముఖ్య విభాగాలు' : 'Platform Modules & Capabilities'}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-200/80 font-medium">
                {lang === 'te'
                  ? 'పంట సాగు నుండి మార్కెట్ విక్రయం వరకు రైతుకు అవసరమైన అన్ని సాధనాలు'
                  : 'End-to-end decision tools built specifically for Andhra Pradesh agriculture'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.titleEn}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-5 transition-all space-y-3"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${f.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-black text-white">
                    {lang === 'te' ? f.titleTe : f.titleEn}
                  </h3>
                  <p className="text-xs text-emerald-100/80 leading-relaxed font-medium">
                    {lang === 'te' ? f.descTe : f.descEn}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works Strip */}
        <section className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8">
          <h2 className="text-lg sm:text-xl font-black text-white mb-4">
            {lang === 'te' ? 'వినియోగ విధానం (3 సులభ దశలు)' : 'How KisanSethu Works'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm">
            <div className="space-y-1.5">
              <span className="text-amber-300 font-black uppercase tracking-wider text-xs">Step 1</span>
              <div className="font-black text-white text-base">
                {lang === 'te' ? 'ఖాతా & పొలం నమోదు' : 'Register Farm & Crops'}
              </div>
              <p className="text-emerald-100/75 font-medium">
                {lang === 'te'
                  ? 'పై కుడి మూలలో ఉన్న "నమోదు" లేదా "లాగిన్" ద్వారా మీ మొబైల్ నంబర్ & పాస్‌వర్డ్‌తో ప్రవేశించండి.'
                  : 'Sign up from the top-right corner with your mobile number, password, district, and active crop.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-amber-300 font-black uppercase tracking-wider text-xs">Step 2</span>
              <div className="font-black text-white text-base">
                {lang === 'te' ? 'సాగు ఖర్చుల నమోదు' : 'Track CACP Cultivation Costs'}
              </div>
              <p className="text-emerald-100/75 font-medium">
                {lang === 'te'
                  ? 'విత్తనాలు, ఎరువులు, కూలీలు మరియు కుటుంబ శ్రమ రోజులను నమోదు చేసి మీ బ్రేక్-ఈవెన్ ధరను తెలుసుకోండి.'
                  : 'Record paid inputs and family labour days to compute your exact per-quintal A2, A2+FL, and C2 break-even.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-amber-300 font-black uppercase tracking-wider text-xs">Step 3</span>
              <div className="font-black text-white text-base">
                {lang === 'te' ? 'మార్కెట్ & AI సలహా' : 'Compare Mandi & Decide'}
              </div>
              <p className="text-emerald-100/75 font-medium">
                {lang === 'te'
                  ? 'లైవ్ AP మండి ధరలను మీ ఖర్చుతో పోల్చి, సరైన యార్డ్ మరియు విక్రయ సమయాన్ని ఎంచుకోండి.'
                  : 'Compare live AP market yard offers against your break-even cost and run Sell-Now vs. Hold scenarios.'}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#05180d]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-300/80 font-medium">
          <span>
            {lang === 'te'
              ? '© 2026 కిసాన్ సేతు • ఆంధ్రప్రదేశ్ స్మార్ట్ అగ్రికల్చర్ ప్లాట్‌ఫారమ్'
              : '© 2026 KisanSethu • Smart Agriculture Decision Platform for Andhra Pradesh'}
          </span>
          <span className="text-[11px] text-emerald-200/70">
            Data Sources: AGMARKNET (data.gov.in) • CACP • Open-Meteo • Google Gemini
          </span>
        </div>
      </footer>

      {/* Corner Login / Sign Up Drawer Modal */}
      {isAuthOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-end p-3 sm:p-6 overflow-y-auto"
          onClick={() => setIsAuthOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white text-slate-900 rounded-3xl shadow-2xl border border-emerald-200 overflow-hidden mt-12 sm:mt-14 animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header & Tabs */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-800" />
                <span className="font-black text-sm text-emerald-950">
                  {tab === 'login'
                    ? (lang === 'te' ? 'ఖాతా లాగిన్' : 'Account Login')
                    : (lang === 'te' ? 'కొత్త రైతు నమోదు' : 'New Farmer Sign Up')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                aria-label="Close login"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 p-2 bg-emerald-50/70 border-b border-emerald-100 gap-1.5">
              <button
                type="button"
                onClick={() => { setTab('login'); setLoginError(null); }}
                className={`py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === 'login'
                    ? 'bg-emerald-900 text-white shadow-sm'
                    : 'text-emerald-950 hover:bg-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
              </button>
              <button
                type="button"
                onClick={() => { setTab('register'); setRegError(null); }}
                className={`py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === 'register'
                    ? 'bg-emerald-900 text-white shadow-sm'
                    : 'text-emerald-950 hover:bg-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{lang === 'te' ? 'కొత్త ఖాతా' : 'Sign Up'}</span>
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {tab === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {loginNotice && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span>{loginNotice}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'ఇమెయిల్ లేదా మొబైల్ నంబర్' : 'Email or Mobile Number'}
                    </label>
                    <input
                      type="text"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="farmer@example.com or 9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 font-bold text-sm outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'పాస్‌వర్డ్' : 'Password'}
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        maxLength={64}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder={lang === 'te' ? 'మీ పాస్‌వర్డ్ నమోదు చేయండి' : 'Enter your password'}
                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 font-bold text-sm outline-none"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs font-bold flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-70"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{lang === 'te' ? 'లాగిన్ అవుతోంది...' : 'Signing In...'}</span>
                      </>
                    ) : (
                      <>
                        <span>{lang === 'te' ? 'లాగిన్ అవ్వండి' : 'Sign In'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'పేరు (ఇంగ్లీష్)' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g. Venkata Rao"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'తెలుగు పేరు' : 'Telugu Name (Opt.)'}
                      </label>
                      <input
                        type="text"
                        value={regNameTe}
                        onChange={(e) => setRegNameTe(e.target.value)}
                        placeholder="వెంకట్రావు"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                      {lang === 'te' ? 'ఇమెయిల్ చిరునామా' : 'Email Address'}
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="farmer@example.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'మొబైల్ (ఐచ్ఛికం)' : 'Mobile (Optional)'}
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={regMobile}
                        onChange={(e) => setRegMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="9848012345"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'పాస్‌వర్డ్ (కనీసం 6)' : 'Password (Min 6)'}
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          minLength={6}
                          maxLength={64}
                          required
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••"
                          className="w-full px-3 py-2 pr-8 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(v => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'జిల్లా' : 'District'}
                      </label>
                      <select
                        value={regDistrict}
                        onChange={(e) => setRegDistrict(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none bg-white"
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
                        {lang === 'te' ? 'గ్రామం' : 'Village / Mandal'}
                      </label>
                      <input
                        type="text"
                        value={regVillage}
                        onChange={(e) => setRegVillage(e.target.value)}
                        placeholder={lang === 'te' ? 'ఉదా: తెనాలి' : 'e.g. Tenali'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'ఎకరాలు' : 'Land (Acres)'}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="100"
                        value={regAcres}
                        onChange={(e) => setRegAcres(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-emerald-950 mb-1">
                        {lang === 'te' ? 'ప్రధాన పంట' : 'Primary Crop'}
                      </label>
                      <select
                        value={regCrop}
                        onChange={(e) => setRegCrop(e.target.value as CropType)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-emerald-600 text-slate-900 font-bold text-xs outline-none bg-white"
                      >
                        {CROP_OPTIONS.map(c => (
                          <option key={c.type} value={c.type}>
                            {c.icon} {lang === 'te' ? c.nameTe : c.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {regError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs font-bold flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                      <span>{regError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isRegistering}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-70"
                  >
                    {isRegistering ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{lang === 'te' ? 'ఖాతా సృష్టించబడుతోంది...' : 'Creating Account...'}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>{lang === 'te' ? 'ఖాతా సృష్టించి ప్రవేశించండి' : 'Create Account & Enter'}</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

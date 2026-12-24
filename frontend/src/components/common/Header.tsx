import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Languages,
  ShieldAlert,
  ChevronDown,
  LayoutDashboard,
  LayoutGrid,
  Check,
  UserPlus,
  Users,
  LogOut
} from 'lucide-react';
import { Language, InterfaceMode, UserProfile } from '../../types';
import { translations } from '../../i18n/translations';

function getInitialsColor(name: string): string {
  const colors = [
    'bg-emerald-700', 'bg-teal-700', 'bg-cyan-700',
    'bg-amber-600', 'bg-orange-600', 'bg-rose-700',
    'bg-violet-700', 'bg-indigo-700', 'bg-sky-700'
  ];
  return colors[(name.charCodeAt(0) || 0) % colors.length];
}

function getInitials(name: string): string {
  return name.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '🌾';
}

interface HeaderProps {
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  mode: InterfaceMode;
  onModeChange: (mode: InterfaceMode) => void;
  currentProfile: UserProfile;
  profiles: UserProfile[];
  onProfileChange: (profile: UserProfile) => void;
  onOpenVoiceModal: () => void;
  onOpenCreateFarmer: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onLanguageChange,
  mode,
  onModeChange,
  currentProfile,
  profiles,
  onProfileChange,
  onOpenVoiceModal,
  onOpenCreateFarmer,
  onLogout
}) => {
  const t = translations[lang];
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };

    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-emerald-950/5 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.03)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">

          {/* Logo & Brand Identity */}
          <div
            className="flex items-center gap-2.5 sm:gap-3.5 cursor-pointer group"
            onClick={() => onModeChange('simple')}
          >
            <div className="relative">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white p-1 flex items-center justify-center shadow-md shadow-emerald-950/20 border border-emerald-600/30 group-hover:scale-105 transition-all overflow-hidden">
                <img
                  src="/kisansethu-logo.jpg"
                  alt="KisanSethu Logo"
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </div>
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center text-[7px] sm:text-[8px] font-black shadow-sm">
                ★
              </span>
            </div>

            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-lg sm:text-2xl font-black tracking-tight text-emerald-950 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 bg-clip-text">
                  {lang === 'te' ? 'కిసాన్ సేతు' : 'KisanSethu'}
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-100 to-amber-200 text-amber-900 font-extrabold border border-amber-300/80 shadow-xs">
                  AP
                </span>
              </div>
              <p className="text-[11px] sm:text-[12px] font-semibold text-emerald-800/80 hidden sm:block tracking-wide">
                {t.appTagline}
              </p>
            </div>
          </div>

          {/* Mode Switcher Segmented Pills (Simple vs Standard vs Voice) */}
          <div className="hidden md:flex items-center bg-emerald-50/90 p-1.5 rounded-2xl border border-emerald-200/70 shadow-inner">
            <button
              onClick={() => onModeChange('simple')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-extrabold transition-all duration-200 cursor-pointer ${mode === 'simple'
                  ? 'bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md shadow-emerald-950/25 scale-[1.02]'
                  : 'text-emerald-900/80 hover:text-emerald-950 hover:bg-emerald-100/60'
                }`}
              title={t.modeSimpleDesc}
            >
              <LayoutGrid className={`w-4 h-4 ${mode === 'simple' ? 'text-amber-300' : 'text-emerald-700'}`} />
              <span>{t.modeSimple}</span>
            </button>

            <button
              onClick={() => onModeChange('standard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-extrabold transition-all duration-200 cursor-pointer ${mode === 'standard'
                  ? 'bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md shadow-emerald-950/25 scale-[1.02]'
                  : 'text-emerald-900/80 hover:text-emerald-950 hover:bg-emerald-100/60'
                }`}
              title={t.modeStandardDesc}
            >
              <LayoutDashboard className="w-4 h-4 text-emerald-300" />
              <span>{t.modeStandard}</span>
            </button>

            <button
              onClick={() => {
                onModeChange('voice');
                onOpenVoiceModal();
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-extrabold transition-all duration-200 cursor-pointer ${mode === 'voice'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 shadow-md shadow-amber-500/30 scale-[1.02]'
                  : 'text-emerald-900/80 hover:text-emerald-950 hover:bg-amber-100/60'
                }`}
              title={t.modeVoiceDesc}
            >
              <Mic className="w-4 h-4 text-amber-700" />
              <span>{t.modeVoice}</span>
            </button>
          </div>

          {/* Right Controls: Voice Button, Language Toggle & Interactive Profile Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-3">

            {/* Quick Voice Assistant Trigger with Radar Pulse */}
            <button
              onClick={onOpenVoiceModal}
              className="relative p-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-emerald-950 font-black text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 shadow-md sm:shadow-lg shadow-amber-500/25 active:scale-95 transition-all border border-amber-200/90 cursor-pointer"
              title="Speak in Telugu or English"
            >
              <Mic className="w-4 h-4 text-emerald-950" />
              <span className="hidden sm:inline font-black tracking-tight">
                {lang === 'te' ? 'వాయిస్ సాయం' : 'Voice AI'}
              </span>
            </button>

            {/* Language Switcher */}
            <button
              onClick={() => onLanguageChange(lang === 'te' ? 'en' : 'te')}
              className="flex items-center gap-1 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white/95 border border-emerald-200 text-emerald-950 hover:bg-emerald-50 font-extrabold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
              title={t.selectLanguage}
            >
              <Languages className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700" />
              <span className="tracking-wide text-xs sm:text-sm">{lang === 'te' ? 'EN' : 'తెలుగు'}</span>
            </button>

            {/* Profile / Role Selector with Clickable Dropdown Menu */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-1.5 sm:gap-2 p-1 sm:pl-2 sm:pr-3 sm:py-1.5 rounded-xl sm:rounded-2xl bg-emerald-50/90 hover:bg-emerald-100/90 border border-emerald-200/90 transition-all text-left shadow-xs cursor-pointer active:scale-95 select-none"
                aria-expanded={isProfileMenuOpen}
              >
                <div className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center font-black text-white text-xs sm:text-sm shadow-xs border-2 border-white/50 ${getInitialsColor(currentProfile.name)}`}>
                  {getInitials(currentProfile.name)}
                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border-2 border-white ${currentProfile.role === 'admin' ? 'bg-sky-500' : 'bg-emerald-500'
                    }`}></span>
                </div>

                <div className="hidden lg:block text-xs leading-tight">
                  <div className="font-extrabold text-emerald-950 flex items-center gap-1">
                    <span>{lang === 'te' ? currentProfile.nameTe : currentProfile.name}</span>
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    {currentProfile.role === 'admin' ? (
                      <span className="text-amber-800 font-extrabold flex items-center gap-0.5">
                        <ShieldAlert className="w-3 h-3 text-amber-600 inline" /> Admin Officer
                      </span>
                    ) : (
                      <span>🌾 {currentProfile.district}</span>
                    )}
                  </div>
                </div>
                <ChevronDown className={`w-4 h-4 text-emerald-700 ml-0.5 transition-transform duration-200 ${isProfileMenuOpen ? 'rotate-180 text-emerald-950' : ''}`} />
              </button>

              {/* Profile Dropdown Menu with Click & Create Farmer Actions */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-[calc(100vw-24px)] max-w-sm sm:w-80 bg-white/98 backdrop-blur-2xl rounded-2xl sm:rounded-3xl shadow-2xl border border-emerald-200/90 py-3 z-50 animate-fadeIn">
                  <div className="px-4 py-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-black text-emerald-900/60 uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {lang === 'te' ? 'రైతు / అధికారి ఖాతా మార్చండి' : 'Switch Account / Profile'}
                    </span>
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                      {profiles.length} Profiles
                    </span>
                  </div>

                  {/* Profile List (Admin can inspect profiles; farmers only see their own account) */}
                  <div className="space-y-1 px-2 mt-1 max-h-64 overflow-y-auto">
                    {(currentProfile.role === 'admin'
                      ? profiles.filter((p) => p.role !== 'admin' || p.id === currentProfile.id)
                      : [currentProfile]
                    ).map((p) => {
                      const isSelected = p.id === currentProfile.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onProfileChange(p);
                            setIsProfileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left text-sm transition-all cursor-pointer ${isSelected
                              ? 'bg-emerald-50 font-bold text-emerald-950 border border-emerald-300 shadow-xs'
                              : 'text-slate-700 hover:bg-emerald-50/50 hover:text-emerald-950'
                            }`}
                        >
                          <div className={`relative flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center font-black text-white text-sm shadow-xs ${getInitialsColor(p.name)}`}>
                            {getInitials(p.name)}
                            <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white ${p.role === 'admin' ? 'bg-sky-500' : 'bg-emerald-500'
                              }`}></span>
                          </div>

                          <div className="flex-1 overflow-hidden">
                            <div className="truncate font-black text-emerald-950 text-sm">
                              {lang === 'te' ? p.nameTe : p.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate font-semibold">
                              {p.role === 'admin' ? '🛡️ AP Dept of Agriculture' : `🌾 ${p.district} (${p.village})`}
                            </div>
                          </div>

                          {isSelected && (
                            <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Create New Farmer Profile CTA */}
                  <div className="mt-2.5 pt-2.5 border-t border-emerald-100 px-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onOpenCreateFarmer();
                      }}
                      className="w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-400 text-emerald-950 font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-400/20 transition-all duration-200 cursor-pointer active:scale-98 border border-amber-200"
                    >
                      <UserPlus className="w-4 h-4 text-emerald-950" />
                      <span>{lang === 'te' ? '+ కొత్త రైతు ఖాతా సృష్టించండి' : '+ Create New Farmer Profile'}</span>
                    </button>
                  </div>

                  {/* Logout Button */}
                  {onLogout && (
                    <div className="mt-1 px-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full py-2.5 px-3.5 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-black text-xs flex items-center justify-center gap-2 border border-red-200 transition-all duration-200 cursor-pointer active:scale-98"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{lang === 'te' ? '🔒 లాగ్ అవుట్' : '🔒 Log Out'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Mobile Mode Switcher Bar */}
        <div className="flex md:hidden items-center justify-around py-2.5 border-t border-emerald-100/60 bg-white/90">
          <button
            onClick={() => onModeChange('simple')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all ${mode === 'simple' ? 'bg-emerald-900 text-white shadow-sm' : 'text-emerald-900 bg-emerald-50/70'
              }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t.modeSimple}</span>
          </button>
          <button
            onClick={() => onModeChange('standard')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all ${mode === 'standard' ? 'bg-emerald-900 text-white shadow-sm' : 'text-emerald-900 bg-emerald-50/70'
              }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>{t.modeStandard}</span>
          </button>
          <button
            onClick={() => {
              onModeChange('voice');
              onOpenVoiceModal();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all ${mode === 'voice' ? 'bg-amber-400 text-emerald-950 shadow-sm' : 'text-emerald-900 bg-amber-50'
              }`}
          >
            <Mic className="w-3.5 h-3.5 text-amber-700" />
            <span>{t.modeVoice}</span>
          </button>
        </div>

      </div>
    </header>
  );
};

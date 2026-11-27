import React from 'react';
import {
  Home,
  TrendingUp,
  CloudSun,
  Sprout,
  Sparkles,
  Wallet,
  BrainCircuit
} from 'lucide-react';
import { Language } from '../../types';
import { translations } from '../../i18n/translations';

interface MobileBottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  lang: Language;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onTabChange,
  lang
}) => {
  const t = translations[lang];

  const tabs = [
    { id: 'dashboard', label: lang === 'te' ? 'ముఖ్యాంశాలు' : 'Home', icon: Home, emoji: '🏡' },
    { id: 'mandi', label: lang === 'te' ? 'ధరలు' : 'Mandi', icon: TrendingUp, emoji: '📊' },
    { id: 'crops', label: lang === 'te' ? 'పంటలు' : 'Crops', icon: Sprout, emoji: '🌱' },
    { id: 'advisor', label: lang === 'te' ? 'సలహా' : 'Advisor', icon: BrainCircuit, emoji: '💡' },
    { id: 'ai-agent', label: lang === 'te' ? 'AI మిత్ర' : 'AI Help', icon: Sparkles, emoji: '🤖', isSpecial: true },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-emerald-900/10 shadow-[0_-4px_25px_rgba(0,0,0,0.08)] sm:hidden safe-area-inset-bottom">
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          if (tab.isSpecial) {
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className="flex flex-col items-center justify-center -mt-5 cursor-pointer group"
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-lg transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-tr from-amber-500 to-amber-400 text-emerald-950 scale-110 shadow-amber-500/40 ring-4 ring-white'
                    : 'bg-gradient-to-tr from-emerald-800 to-emerald-900 text-amber-300 shadow-emerald-950/30 group-active:scale-95'
                }`}>
                  <Sparkles className="w-6 h-6 animate-pulse" />
                </div>
                <span className={`text-[10px] font-black mt-1 ${isActive ? 'text-amber-800 font-extrabold' : 'text-slate-600'}`}>
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
                isActive ? 'text-emerald-900 font-black' : 'text-slate-500 hover:text-emerald-800'
              }`}
            >
              <div className={`relative p-1 rounded-xl transition-all ${isActive ? 'bg-emerald-100 scale-110' : ''}`}>
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-900 stroke-[2.5]' : 'stroke-2'}`} />
                {isActive && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white"></span>
                )}
              </div>
              <span className={`text-[10px] mt-0.5 font-bold tracking-tight truncate max-w-[64px] ${isActive ? 'text-emerald-950 font-black' : ''}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};


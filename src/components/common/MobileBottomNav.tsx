import React from 'react';
import {
  LayoutDashboard,
  IndianRupee,
  Leaf,
  Lightbulb,
  Bot
} from 'lucide-react';
import { Language } from '../../types';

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
  const tabs = [
    { id: 'dashboard', label: lang === 'te' ? 'హోమ్'  : 'Home',   icon: LayoutDashboard, color: 'text-emerald-600' },
    { id: 'mandi',     label: lang === 'te' ? 'ధరలు'  : 'Mandi',  icon: IndianRupee,     color: 'text-amber-600'   },
    { id: 'crops',     label: lang === 'te' ? 'పంటలు' : 'Crops',  icon: Leaf,            color: 'text-green-600'   },
    { id: 'advisor',   label: lang === 'te' ? 'సలహా'  : 'Advise', icon: Lightbulb,       color: 'text-orange-500'  },
    { id: 'ai-agent',  label: lang === 'te' ? 'AI'    : 'AI',     icon: Bot,             color: 'text-violet-600', isSpecial: true },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/97 backdrop-blur-xl border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] sm:hidden safe-area-inset-bottom">
      <div className="grid grid-cols-5 h-[62px] items-center px-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          if (tab.isSpecial) {
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className="flex flex-col items-center justify-center -mt-6 cursor-pointer group"
              >
                <div className={`w-13 h-13 w-[52px] h-[52px] rounded-2xl flex items-center justify-center shadow-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-tr from-violet-600 to-violet-500 text-white scale-110 ring-4 ring-white shadow-violet-400/40'
                    : 'bg-gradient-to-tr from-emerald-800 to-emerald-900 text-violet-300 shadow-emerald-950/30 group-active:scale-95'
                }`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className={`text-[10px] font-bold mt-1 ${isActive ? 'text-violet-700' : 'text-slate-500'}`}>
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center py-1 gap-0.5 transition-all cursor-pointer ${
                isActive ? 'text-emerald-900' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <div className={`relative p-1.5 rounded-xl transition-all ${isActive ? 'bg-emerald-100' : ''}`}>
                <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-emerald-800 stroke-[2.5]' : tab.color} `} />
                {isActive && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white" />
                )}
              </div>
              <span className={`text-[10px] font-semibold tracking-tight truncate max-w-[64px] ${isActive ? 'text-emerald-900 font-bold' : ''}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};


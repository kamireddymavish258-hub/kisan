import React from 'react';
import {
  Home,
  CloudSun,
  TrendingUp,
  BrainCircuit,
  Sprout,
  Wallet,
  Recycle,
  BarChart3,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { Language, UserRole } from '../../types';
import { translations } from '../../i18n/translations';

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  lang: Language;
  userRole: UserRole;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  lang,
  userRole
}) => {
  const t = translations[lang];

  const navItems = [
    { id: 'dashboard', label: t.navDashboard, icon: Home, teIcon: '🏡' },
    { id: 'ai-agent', label: t.navAiAgent, icon: Sparkles, teIcon: '🤖' },
    { id: 'weather', label: t.navWeather, icon: CloudSun, teIcon: '🌦️' },
    { id: 'mandi', label: t.navMandi, icon: TrendingUp, teIcon: '📊' },
    { id: 'advisor', label: t.navAdvisor, icon: BrainCircuit, teIcon: '💡' },
    { id: 'crops', label: t.navCrops, icon: Sprout, teIcon: '🌱' },
    { id: 'finance', label: t.navFinance, icon: Wallet, teIcon: '💰' },
    { id: 'byproducts', label: t.navByProducts, icon: Recycle, teIcon: '🌾' },
    { id: 'reports', label: t.navReports, icon: BarChart3, teIcon: '📈' }
  ];

  if (userRole === 'admin') {
    navItems.push({ id: 'admin', label: t.navAdmin, icon: ShieldAlert, teIcon: '🛡️' });
  }

  return (
    <nav className="bg-white/85 backdrop-blur-md border-b border-emerald-950/5 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.02)] overflow-x-auto scrollbar-none sticky top-16 sm:top-[72px] z-30 transition-all">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex space-x-1.5 sm:space-x-2 py-2 sm:py-2.5 min-w-max items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 whitespace-nowrap cursor-pointer select-none ${isActive
                    ? 'bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 text-white shadow-sm shadow-emerald-950/20 scale-[1.01] border border-emerald-600/30'
                    : 'text-emerald-950/70 hover:text-emerald-950 hover:bg-emerald-50/70 border border-transparent'
                  }`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 transition-transform ${isActive ? 'scale-110 text-amber-300' : 'text-emerald-700'}`} />
                <span className="tracking-wide">{item.label}</span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 ml-0.5 animate-pulse"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

import React from 'react';
import {
  LayoutDashboard,
  Cloud,
  IndianRupee,
  Lightbulb,
  Leaf,
  PiggyBank,
  Recycle,
  FileBarChart2,
  ShieldCheck,
  Bot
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
    { id: 'dashboard',  label: t.navDashboard,    icon: LayoutDashboard, color: 'text-emerald-600' },
    { id: 'ai-agent',   label: t.navAiAgent,       icon: Bot,             color: 'text-violet-600'  },
    { id: 'weather',    label: t.navWeather,       icon: Cloud,           color: 'text-sky-600'     },
    { id: 'mandi',      label: t.navMandi,         icon: IndianRupee,     color: 'text-amber-600'   },
    { id: 'advisor',    label: t.navAdvisor,       icon: Lightbulb,       color: 'text-orange-500'  },
    { id: 'crops',      label: t.navCrops,         icon: Leaf,            color: 'text-green-600'   },
    { id: 'finance',    label: t.navFinance,       icon: PiggyBank,       color: 'text-teal-600'    },
    { id: 'byproducts', label: t.navByProducts,    icon: Recycle,         color: 'text-lime-600'    },
    { id: 'reports',    label: t.navReports,       icon: FileBarChart2,   color: 'text-blue-600'    },
  ];

  if (userRole === 'admin') {
    navItems.push({ id: 'admin', label: t.navAdmin, icon: ShieldCheck, color: 'text-rose-600' });
  }

  return (
    <nav className="bg-white/90 backdrop-blur-lg border-b border-emerald-900/8 shadow-sm overflow-x-auto scrollbar-none sticky top-16 sm:top-[72px] z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8">
        <div className="flex gap-1 py-2 min-w-max items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-[13px] transition-all duration-200 whitespace-nowrap cursor-pointer select-none ${
                  isActive
                    ? 'bg-emerald-900 text-white shadow-md shadow-emerald-900/25'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <Icon
                  className={`w-[15px] h-[15px] flex-shrink-0 transition-colors ${
                    isActive ? 'text-amber-300' : item.color
                  }`}
                />
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-amber-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

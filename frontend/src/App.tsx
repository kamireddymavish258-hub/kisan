import React, { useState, useEffect } from 'react';
import {
  Language,
  InterfaceMode,
  UserProfile,
  Farm,
  Crop,
  Expense,
  SaleRevenue,
  MandiPrice,
  ByProduct,
  WeatherForecast,
  AgriculturalAnnouncement,
  SystemAuditLog,
  CropStage,
  ExpenseCategory
} from './types';
import {
  initialProfiles,
  initialFarms,
  initialCrops,
  initialExpenses,
  initialSales,
  initialByProducts,
  initialAnnouncements,
  initialAuditLogs
} from './data/mockData';
import { fetchDistrictWeather, fetchWeatherByCoords, getFallbackWeather, GpsLocation, AP_DISTRICT_COORDS } from './services/weatherService';
import { fetchLiveMandiPricesWithStatus, MandiSyncInfo, saveMandiApiKey } from './services/mandiService';
import { computeAutoCropStage } from './services/cropStageService';
import {
  loginFarmer,
  registerFarmer,
  fetchProfiles,
  fetchFarms,
  addFarm as dbAddFarm,
  fetchCrops,
  addCrop as dbAddCrop,
  updateCropStage as dbUpdateCropStage,
  updateCropStatus as dbUpdateCropStatus,
  fetchExpenses,
  addExpense as dbAddExpense,
  deleteExpense as dbDeleteExpense,
  fetchSales,
  addSale as dbAddSale,
  fetchAnnouncements,
  publishAnnouncement as dbPublishAnnouncement,
  fetchAuditLogs,
  appendAuditLog,
  syncLocalProfilesToSupabase,
  logoutUser,
} from './services/dbService';
import { isSupabaseConfigured } from './lib/supabase';
import { Header } from './components/common/Header';
import { Navbar } from './components/common/Navbar';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { VoiceModal } from './components/common/VoiceModal';
import { CreateFarmerModal } from './components/common/CreateFarmerModal';
import { SimpleDashboard } from './components/simple/SimpleDashboard';
import { SimpleExpenseModal } from './components/simple/SimpleExpenseModal';
import { StandardDashboard } from './components/standard/StandardDashboard';
import { WeatherModule } from './components/weather/WeatherModule';
import { MandiModule } from './components/mandi/MandiModule';
import { SellAdvisorModule } from './components/advisor/SellAdvisorModule';
import { CropManagementModule } from './components/crops/CropManagementModule';
import { FinanceModule } from './components/finance/FinanceModule';
import { ByProductsModule } from './components/byproducts/ByProductsModule';
import { ReportsModule } from './components/reports/ReportsModule';
import { AdminPortal } from './components/admin/AdminPortal';
import { AiAgentPanel } from './components/ai/AiAgentPanel';
import { FarmerLoginPortal } from './components/auth/FarmerLoginPortal';
import { translations } from './i18n/translations';
import { Mic } from 'lucide-react';

export function App() {
  // Localization & Mode State
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('kisan_lang') as Language) || 'te';
  });

  const [mode, setMode] = useState<InterfaceMode>(() => {
    return (localStorage.getItem('kisan_mode') as InterfaceMode) || 'simple';
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isCreateFarmerModalOpen, setIsCreateFarmerModalOpen] = useState(false);
  const [mandiSyncInfo, setMandiSyncInfo] = useState<MandiSyncInfo | null>(null);
  const [isMandiSyncing, setIsMandiSyncing] = useState(false);

  // Auth gate — check if farmer is logged in
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('kisan_authenticated') === 'true';
  });

  // Profiles State (Saved and Restored with Seed Merging)
  const [profiles, setProfiles] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('kisan_profiles');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((p: UserProfile) => p.id));
          const missing = initialProfiles.filter(p => !existingIds.has(p.id));
          return [...parsed, ...missing];
        }
      } catch (e) {
        console.warn('Error reading saved profiles:', e);
      }
    }
    return initialProfiles;
  });

  const [currentProfile, setCurrentProfile] = useState<UserProfile>(() => {
    const savedId = localStorage.getItem('kisan_current_profile_id');
    const savedProfiles = localStorage.getItem('kisan_profiles');
    let proList = initialProfiles;
    if (savedProfiles) {
      try {
        const parsed = JSON.parse(savedProfiles);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((p: UserProfile) => p.id));
          const missing = initialProfiles.filter(p => !existingIds.has(p.id));
          proList = [...parsed, ...missing];
        }
      } catch (e) {
        console.warn(e);
      }
    }
    if (savedId) {
      const found = proList.find((p: UserProfile) => p.id === savedId);
      if (found) return found;
    }
    return proList[0] || initialProfiles[0];
  });

  // Agricultural Data State (Merged with Initial Mock Data to Support Multi-Profile)
  const [farms, setFarms] = useState<Farm[]>(() => {
    const saved = localStorage.getItem('kisan_farms');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingIds = new Set(parsed.map((f: Farm) => f.id));
          const missing = initialFarms.filter(f => !existingIds.has(f.id));
          return [...parsed, ...missing];
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return initialFarms;
  });

  const [crops, setCrops] = useState<Crop[]>(() => {
    const saved = localStorage.getItem('kisan_crops');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingIds = new Set(parsed.map((c: Crop) => c.id));
          const missing = initialCrops.filter(c => !existingIds.has(c.id));
          return [...parsed, ...missing];
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return initialCrops;
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('kisan_expenses');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingIds = new Set(parsed.map((e: Expense) => e.id));
          const missing = initialExpenses.filter(e => !existingIds.has(e.id));
          return [...parsed, ...missing];
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return initialExpenses;
  });

  const [sales, setSales] = useState<SaleRevenue[]>(() => {
    const saved = localStorage.getItem('kisan_sales');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingIds = new Set(parsed.map((s: SaleRevenue) => s.id));
          const missing = initialSales.filter(s => !existingIds.has(s.id));
          return [...parsed, ...missing];
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return initialSales;
  });

  const [mandiPrices, setMandiPrices] = useState<MandiPrice[]>([]);

  const [byProducts] = useState<ByProduct[]>(initialByProducts);

  const [announcements, setAnnouncements] = useState<AgriculturalAnnouncement[]>(() => {
    const saved = localStorage.getItem('kisan_announcements');
    return saved ? JSON.parse(saved) : initialAnnouncements;
  });

  const [auditLogs, setAuditLogs] = useState<SystemAuditLog[]>(() => {
    const saved = localStorage.getItem('kisan_audit');
    return saved ? JSON.parse(saved) : initialAuditLogs;
  });

  // Weather State (Live Open-Meteo)
  const [selectedDistrict, setSelectedDistrict] = useState<string>(() => {
    return currentProfile.district || 'Guntur';
  });

  const [weather, setWeather] = useState<WeatherForecast>(() =>
    getFallbackWeather(selectedDistrict, 'గుంటూరు', '10:00 AM')
  );
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);

  // Save Preferences & Data
  useEffect(() => {
    localStorage.setItem('kisan_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('kisan_mode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('kisan_profiles', JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem('kisan_current_profile_id', currentProfile.id);
  }, [currentProfile]);

  useEffect(() => {
    localStorage.setItem('kisan_farms', JSON.stringify(farms));
  }, [farms]);

  useEffect(() => {
    localStorage.setItem('kisan_crops', JSON.stringify(crops));
  }, [crops]);

  useEffect(() => {
    localStorage.setItem('kisan_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('kisan_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('kisan_announcements', JSON.stringify(announcements));
  }, [announcements]);

  // ── Supabase: load live data on mount (overlays localStorage) ──────────────
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    async function loadFromDb() {
      try {
        await syncLocalProfilesToSupabase();
        const [dbProfiles, dbAnnouncements, dbAuditLogs] = await Promise.all([
          fetchProfiles(),
          fetchAnnouncements(),
          fetchAuditLogs(),
        ]);
        if (dbProfiles.length > 0) {
          setProfiles(dbProfiles);
          const savedId = localStorage.getItem('kisan_current_profile_id');
          if (savedId) {
            const found = dbProfiles.find((p) => p.id === savedId);
            if (found) setCurrentProfile(found);
          }
        }
        if (dbAnnouncements.length > 0) setAnnouncements(dbAnnouncements);
        if (dbAuditLogs.length > 0) setAuditLogs(dbAuditLogs);
      } catch (e) {
        console.warn('[KisanSethu] DB load error (using localStorage fallback):', e);
      }
    }
    loadFromDb();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-advance crop stage & progress based on sowingDate -> expectedHarvestDate
  useEffect(() => {
    setCrops((prev) => {
      let changed = false;
      const updated = prev.map((c) => {
        if (c.status === 'completed' || c.stage === 'sold') return c;
        const auto = computeAutoCropStage(c);
        if (auto.stageProgress > c.stageProgress || (auto.stage !== c.stage && auto.stageProgress >= c.stageProgress)) {
          changed = true;
          dbUpdateCropStage(c.id, auto.stage, auto.stageProgress).catch(console.warn);
          return { ...c, stage: auto.stage, stageProgress: auto.stageProgress };
        }
        return c;
      });
      return changed ? updated : prev;
    });
  }, [crops.length]);

  // ── Supabase: load farmer-specific data when profile changes ───────────────
  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured()) return;
    async function loadFarmerData() {
      try {
        const isAdmin = currentProfile.role === 'admin';
        const dbFarms = await fetchFarms(currentProfile.id, isAdmin);
        if (dbFarms.length > 0) setFarms(dbFarms);

        const farmIds = dbFarms.length > 0 ? dbFarms.map((f) => f.id) : farms.map((f) => f.id);
        const [dbCrops, dbExpenses] = await Promise.all([
          fetchCrops(farmIds, isAdmin),
          fetchExpenses(farmIds, isAdmin),
        ]);
        if (dbCrops.length > 0) setCrops(dbCrops);
        if (dbExpenses.length > 0) setExpenses(dbExpenses);

        const cropIds = dbCrops.length > 0 ? dbCrops.map((c) => c.id) : crops.map((c) => c.id);
        const dbSales = await fetchSales(cropIds, isAdmin);
        if (dbSales.length > 0) setSales(dbSales);
      } catch (e) {
        console.warn('[KisanSethu] Farmer data load error (using fallback):', e);
      }
    }
    loadFarmerData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProfile.id, isAuthenticated]);

  // Load Live Weather on Startup & District Change
  const loadWeather = async (district: string) => {
    setIsWeatherLoading(true);
    try {
      const liveData = await fetchDistrictWeather(district);
      setWeather(liveData);
    } catch (e) {
      console.warn('Weather fetch error:', e);
    } finally {
      setIsWeatherLoading(false);
    }
  };

  useEffect(() => {
    loadWeather(selectedDistrict);
  }, [selectedDistrict]);

  // GPS-based exact location weather
  const handleGpsLocation = async (loc: GpsLocation) => {
    setIsWeatherLoading(true);
    try {
      const liveData = await fetchWeatherByCoords(
        loc.lat,
        loc.lon,
        `${loc.nearestDistrict} (GPS ${loc.lat.toFixed(3)}°N, ${loc.lon.toFixed(3)}°E)`,
        AP_DISTRICT_COORDS[loc.nearestDistrict]?.nameTe || loc.nearestDistrict
      );
      setWeather(liveData);
      setSelectedDistrict(loc.nearestDistrict);
    } catch (e) {
      console.warn('GPS weather error:', e);
    } finally {
      setIsWeatherLoading(false);
    }
  };

  // Live Mandi Sync & Periodic Auto-Update Polling
  const syncMandiRates = async (silent: boolean = false) => {
    if (!silent) setIsMandiSyncing(true);
    try {
      const { prices, syncInfo } = await fetchLiveMandiPricesWithStatus();
      setMandiPrices(prices);
      setMandiSyncInfo(syncInfo);
    } catch (err) {
      console.warn('Mandi live sync error:', err);
      setMandiPrices([]);
    } finally {
      if (!silent) setIsMandiSyncing(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    syncMandiRates(false);

    // Auto-update Mandi prices every 5 minutes in background
    const interval = setInterval(() => {
      syncMandiRates(true);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  // Filter farms, crops, expenses, and sales specific to the current active farmer
  const activeFarms = currentProfile.role === 'admin'
    ? farms
    : farms.filter(f => f.userId === currentProfile.id);

  const activeCrops = currentProfile.role === 'admin'
    ? crops
    : crops.filter(c => activeFarms.some(f => f.id === c.farmId));

  // Crops currently active in the field (excluding completed/removed harvests)
  const visibleActiveCrops = activeCrops.filter(c => c.status !== 'completed');

  const activeExpenses = currentProfile.role === 'admin'
    ? expenses
    : expenses.filter(e => activeFarms.some(f => f.id === e.farmId));

  const activeSales = currentProfile.role === 'admin'
    ? sales
    : sales.filter(s => activeCrops.some(c => c.id === s.cropId));

  // Auth handlers
  const handleLogin = (p: UserProfile) => {
    setCurrentProfile(p);
    setLang(p.language);
    setMode(p.preferredMode);
    if (p.district) setSelectedDistrict(p.district);
    localStorage.setItem('kisan_authenticated', 'true');
    localStorage.setItem('kisan_current_profile_id', p.id);
    setIsAuthenticated(true);
    setActiveTab(p.role === 'admin' ? 'admin' : 'dashboard');
  };

  const handleLogout = () => {
    logoutUser().catch(console.warn);
    localStorage.removeItem('kisan_authenticated');
    setIsAuthenticated(false);
    setActiveTab('dashboard');
  };

  // Handlers
  const handleProfileChange = (p: UserProfile) => {
    setCurrentProfile(p);
    setLang(p.language);
    setMode(p.preferredMode);
    if (p.district) {
      setSelectedDistrict(p.district);
    }
    if (p.role === 'admin') {
      setActiveTab('admin');
    } else if (activeTab === 'admin') {
      setActiveTab('dashboard');
    }
  };

  const handleCreateFarmer = (
    newProfile: UserProfile,
    newFarm: Omit<Farm, 'id'>,
    newCrop: Omit<Crop, 'id'>
  ) => {
    const createdFarm: Farm = {
      ...newFarm,
      id: `farm-${Date.now()}`
    };
    const createdCrop: Crop = {
      ...newCrop,
      id: `crop-${Date.now()}`,
      farmId: createdFarm.id
    };

    setProfiles(prev => [...prev, newProfile]);
    setFarms(prev => [...prev, createdFarm]);
    setCrops(prev => [...prev, createdCrop]);

    // Persist to Supabase
    registerFarmer(newProfile, createdFarm, createdCrop).catch(console.warn);

    handleProfileChange(newProfile);
    setActiveTab('dashboard');
  };

  // Login portal registration handler
  const handlePortalRegister = (
    newProfile: UserProfile,
    initialFarm?: Farm,
    initialCrop?: Crop
  ) => {
    setProfiles(prev => [...prev, newProfile]);
    if (initialFarm) setFarms(prev => [...prev, initialFarm]);
    if (initialCrop) setCrops(prev => [...prev, initialCrop]);

    handleLogin(newProfile);
  };

  const handleAddFarm = (farmData: Omit<Farm, 'id'>) => {
    const newFarm: Farm = {
      ...farmData,
      id: `farm-${Date.now()}`,
      userId: currentProfile.id
    };
    setFarms(prev => [...prev, newFarm]);
    dbAddFarm(newFarm).catch(console.warn);
  };

  const handleAddCrop = (cropData: Omit<Crop, 'id'>) => {
    const newCrop: Crop = {
      ...cropData,
      id: `crop-${Date.now()}`
    };
    setCrops(prev => [...prev, newCrop]);
    dbAddCrop(newCrop).catch(console.warn);
  };

  const handleUpdateCropStage = (cropId: string, newStage: CropStage) => {
    const stageMap: Record<CropStage, number> = {
      land_prep: 10,
      sowing: 25,
      growing: 50,
      flowering: 75,
      harvesting: 95,
      sold: 100
    };
    const progress = stageMap[newStage];
    setCrops(prev =>
      prev.map(c =>
        c.id === cropId
          ? { ...c, stage: newStage, stageProgress: progress }
          : c
      )
    );
    dbUpdateCropStage(cropId, newStage, progress).catch(console.warn);
  };

  const handleRemoveHarvestedCrop = (cropId: string) => {
    setCrops(prev =>
      prev.map(c =>
        c.id === cropId
          ? { ...c, status: 'completed', stage: 'sold', stageProgress: 100 }
          : c
      )
    );
    dbUpdateCropStatus(cropId, 'completed').catch(console.warn);
  };

  const handleRestoreCrop = (cropId: string) => {
    setCrops(prev =>
      prev.map(c =>
        c.id === cropId
          ? { ...c, status: 'active' }
          : c
      )
    );
    dbUpdateCropStatus(cropId, 'active').catch(console.warn);
  };

  const handleAddExpense = (expenseData: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      farmId: expenseData.farmId || (activeFarms[0]?.id ?? 'farm-1')
    };
    setExpenses(prev => [newExpense, ...prev]);
    dbAddExpense(newExpense).catch(console.warn);
  };

  const handleAddSale = (saleData: Omit<SaleRevenue, 'id'>) => {
    const newSale: SaleRevenue = {
      ...saleData,
      id: `sale-${Date.now()}`
    };
    setSales(prev => [newSale, ...prev]);
    dbAddSale(newSale).catch(console.warn);
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
    dbDeleteExpense(id).catch(console.warn);
  };

  const handlePublishAnnouncement = (annData: Omit<AgriculturalAnnouncement, 'id' | 'date'>) => {
    const newAnn: AgriculturalAnnouncement = {
      ...annData,
      id: `ann-${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    setAnnouncements(prev => [newAnn, ...prev]);
    dbPublishAnnouncement(newAnn).catch(console.warn);

    // Append to audit logs
    const newLog: SystemAuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      user: currentProfile.name,
      action: 'Advisory Broadcast',
      status: 'SUCCESS',
      details: `Published "${annData.title}" to AP farmers`
    };
    setAuditLogs(prev => [newLog, ...prev]);
    appendAuditLog(newLog).catch(console.warn);
  };

  const t = translations[lang];

  // Show login portal if not authenticated
  if (!isAuthenticated) {
    return (
      <FarmerLoginPortal
        lang={lang}
        onLanguageChange={setLang}
        profiles={profiles}
        onLogin={handleLogin}
        onRegister={handlePortalRegister}
      />
    );
  }

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-slate-900 font-sans">
      
      {/* 1. Header with Click-Switchable Profiles & Create Farmer Trigger */}
      <Header
        lang={lang}
        onLanguageChange={setLang}
        mode={mode}
        onModeChange={(m) => {
          setMode(m);
          if (m === 'voice') {
            setIsVoiceModalOpen(true);
          }
        }}
        currentProfile={currentProfile}
        profiles={profiles}
        onProfileChange={handleProfileChange}
        onLogout={handleLogout}
        onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
        onOpenCreateFarmer={() => setIsCreateFarmerModalOpen(true)}
      />

      {/* 2. Responsive Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        lang={lang}
        userRole={currentProfile.role}
      />

      {/* 3. Main View Render */}
      <main className="flex-1 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-7xl mx-auto w-full pb-24 sm:pb-8">
        
        {/* Render Dashboard based on Mode */}
        {activeTab === 'dashboard' && (
          mode === 'simple' ? (
            <SimpleDashboard
              lang={lang}
              user={currentProfile}
              weather={weather}
              crops={visibleActiveCrops}
              mandiPrices={mandiPrices}
              onNavigateTab={setActiveTab}
              onOpenAddExpense={() => setIsExpenseModalOpen(true)}
              onOpenAddSale={() => setActiveTab('finance')}
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
            />
          ) : (
            <StandardDashboard
              user={currentProfile}
              weather={weather}
              crops={visibleActiveCrops}
              mandiPrices={mandiPrices}
              expenses={activeExpenses}
              sales={activeSales}
              announcements={announcements}
              lang={lang}
              onNavigateTab={setActiveTab}
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
            />
          )
        )}

        {/* Specialized Modules */}
        {activeTab === 'ai-agent' && (
          <AiAgentPanel
            mandiPrices={mandiPrices}
            weather={weather}
            currentProfile={currentProfile}
            lang={lang}
          />
        )}

        {activeTab === 'weather' && (
          <WeatherModule
            weather={weather}
            selectedDistrict={selectedDistrict}
            onDistrictChange={setSelectedDistrict}
            onRefreshWeather={() => loadWeather(selectedDistrict)}
            onGpsLocation={handleGpsLocation}
            isLoading={isWeatherLoading}
            lang={lang}
          />
        )}

        {activeTab === 'mandi' && (
          <MandiModule
            mandiPrices={mandiPrices}
            lang={lang}
            syncInfo={mandiSyncInfo ?? undefined}
            isSyncing={isMandiSyncing}
            crops={activeCrops}
            expenses={activeExpenses}
            onRefresh={() => syncMandiRates(false)}
            onSaveApiKey={async (key) => {
              saveMandiApiKey(key);
              await syncMandiRates(false);
              return true;
            }}
          />
        )}

        {activeTab === 'advisor' && (
          <SellAdvisorModule
            lang={lang}
            crops={visibleActiveCrops}
            mandiPrices={mandiPrices}
            currentProfile={currentProfile}
          />
        )}

        {activeTab === 'crops' && (
          <CropManagementModule
            farms={activeFarms}
            crops={activeCrops}
            lang={lang}
            onAddFarm={handleAddFarm}
            onAddCrop={handleAddCrop}
            onUpdateCropStage={handleUpdateCropStage}
            onRemoveCrop={handleRemoveHarvestedCrop}
            onRestoreCrop={handleRestoreCrop}
          />
        )}

        {activeTab === 'finance' && (
          <FinanceModule
            expenses={activeExpenses}
            sales={activeSales}
            crops={activeCrops}
            lang={lang}
            onAddExpense={handleAddExpense}
            onAddSale={handleAddSale}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === 'byproducts' && (
          <ByProductsModule
            byProducts={byProducts}
            lang={lang}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsModule
            expenses={activeExpenses}
            sales={activeSales}
            crops={activeCrops}
            lang={lang}
          />
        )}

        {activeTab === 'admin' && (
          <AdminPortal
            currentProfile={currentProfile}
            announcements={announcements}
            auditLogs={auditLogs}
            profiles={profiles}
            lang={lang}
            onPublishAnnouncement={handlePublishAnnouncement}
            onExitToFarmer={() => {
              const farmer = profiles.find(p => p.role === 'farmer') || profiles[0];
              handleProfileChange(farmer);
            }}
          />
        )}

      </main>

      {/* 4. Global Voice Assistant Modal */}
      <VoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        lang={lang}
        onNavigateTab={(tab) => setActiveTab(tab)}
        mandiPrices={mandiPrices}
        weather={weather}
        currentProfile={currentProfile}
        expenses={activeExpenses}
        sales={activeSales}
      />

      {/* 5. Simple Mode Expense Modal */}
      <SimpleExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        crops={activeCrops}
        lang={lang}
        onSaveExpense={(exp) => handleAddExpense({ ...exp, farmId: activeFarms[0]?.id ?? 'farm-1' })}
      />

      {/* 6. Create New Farmer Modal */}
      <CreateFarmerModal
        isOpen={isCreateFarmerModalOpen}
        onClose={() => setIsCreateFarmerModalOpen(false)}
        lang={lang}
        onCreateFarmer={handleCreateFarmer}
      />

      {/* 7. Floating Action Button for Voice on Mobile */}
      <button
        onClick={() => setIsVoiceModalOpen(true)}
        className="fixed bottom-20 right-4 z-40 sm:hidden w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-amber-400 text-emerald-950 flex items-center justify-center shadow-2xl shadow-amber-500/50 border-2 border-white active:scale-95 transition-transform"
        title="Voice Assistant"
      >
        <span className="relative flex h-3 w-3 absolute top-2 right-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-900 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-900"></span>
        </span>
        <Mic className="w-7 h-7" />
      </button>

      {/* 8. Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        lang={lang}
      />

      {/* 9. Footer */}
      <footer className="bg-emerald-950 text-white mt-auto border-t border-emerald-900 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-emerald-200/80">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🌱</span>
            <div>
              <span className="text-sm font-black text-white">
                {lang === 'te' ? 'కిసాన్ సేతు (KisanSethu)' : 'KisanSethu'}
              </span>
              <p className="text-[11px] text-emerald-300">
                {t.appTagline} • Andhra Pradesh, India
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-emerald-300">
            <span>🌾 AP Agriculture Department</span>
            <span>•</span>
            <span>AGMARKNET Mandi Synced</span>
            <span>•</span>
            <span>Open-Meteo GPS</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default App;

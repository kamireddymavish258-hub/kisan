import React, { useState, useMemo } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  TrendingUp,
  Percent,
  X,
  Scale,
  Users
} from 'lucide-react';
import { Language, Expense, SaleRevenue, Crop, ExpenseCategory } from '../../types';
import { translations } from '../../i18n/translations';
import { calculateCacpCosts, AP_STANDARD_DAILY_WAGE } from '../../services/cacpCostService';

interface FinanceModuleProps {
  expenses: Expense[];
  sales: SaleRevenue[];
  crops: Crop[];
  lang: Language;
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onAddSale: (sale: Omit<SaleRevenue, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

export const FinanceModule: React.FC<FinanceModuleProps> = ({
  expenses,
  sales,
  crops,
  lang,
  onAddExpense,
  onAddSale,
  onDeleteExpense
}) => {
  const t = translations[lang];

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);

  // CACP Cost Analysis state (Crop & Unpaid Family Labour days)
  const [selectedCacpCropId, setSelectedCacpCropId] = useState<string>(crops[0]?.id || '');
  const [familyLabourByCrop, setFamilyLabourByCrop] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('kisan_family_labour_days');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const activeCacpCrop = crops.find(c => c.id === selectedCacpCropId) || crops[0];
  const currentFamilyDays = activeCacpCrop ? (familyLabourByCrop[activeCacpCrop.id] ?? 14) : 14;

  const handleFamilyDaysChange = (daysStr: string) => {
    if (!activeCacpCrop) return;
    const days = Math.max(0, Math.min(365, parseInt(daysStr, 10) || 0));
    const next = { ...familyLabourByCrop, [activeCacpCrop.id]: days };
    setFamilyLabourByCrop(next);
    localStorage.setItem('kisan_family_labour_days', JSON.stringify(next));
  };

  const cacpAnalysis = useMemo(() => {
    if (!activeCacpCrop) return null;
    const cropExpenses = expenses.filter(e => e.cropId === activeCacpCrop.id);
    return calculateCacpCosts({
      cropType: activeCacpCrop.cropType,
      expenses: cropExpenses,
      totalYieldQuintals: activeCacpCrop.actualHarvestQuintals || activeCacpCrop.expectedYieldQuintals || 25,
      cultivatedAcres: activeCacpCrop.cultivationArea || 1.5,
      familyLabourDays: currentFamilyDays,
      ownedLandAcres: activeCacpCrop.cultivationArea || 1.5,
    });
  }, [activeCacpCrop, expenses, currentFamilyDays]);

  // New Expense state
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('fertilizer');
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('4500');
  const [expenseCropId, setExpenseCropId] = useState(crops[0]?.id || '');

  // New Sale state
  const [saleCropId, setSaleCropId] = useState(crops[0]?.id || '');
  const [saleQty, setSaleQty] = useState('25');
  const [salePrice, setSalePrice] = useState('2350');
  const [saleBuyer, setSaleBuyer] = useState('Rythu Bharosa Kendra (RBK)');
  const [saleMarket, setSaleMarket] = useState('Tenali AMC');

  // Math calculations
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0';

  const categoryIcons: Record<ExpenseCategory, string> = {
    seeds: '🌱',
    fertilizer: '🧪',
    pesticides: '💧',
    labour: '👥',
    irrigation: '⚡',
    machinery: '🚜',
    storage: '📦',
    transport: '🚚',
    other: '📝'
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(expenseAmount) || 0;
    if (amountNum <= 0) return;

    onAddExpense({
      farmId: 'farm-1',
      cropId: expenseCropId,
      category: expenseCategory,
      title: expenseTitle || `${expenseCategory.toUpperCase()} Expense`,
      titleTe: `${expenseCategory} ఖర్చు`,
      amount: amountNum,
      date: new Date().toISOString().split('T')[0]
    });
    setIsExpenseModalOpen(false);
    setExpenseTitle('');
  };

  const handleSaveSale = (e: React.FormEvent) => {
    e.preventDefault();
    const qNum = parseFloat(saleQty) || 0;
    const pNum = parseFloat(salePrice) || 0;
    const cObj = crops.find(c => c.id === saleCropId);

    onAddSale({
      cropId: saleCropId,
      cropName: cObj?.name || 'Crop',
      cropNameTe: cObj?.nameTe || 'పంట',
      quantityQuintals: qNum,
      pricePerQuintal: pNum,
      totalAmount: Math.round(qNum * pNum),
      buyer: saleBuyer,
      market: saleMarket,
      saleDate: new Date().toISOString().split('T')[0]
    });
    setIsSaleModalOpen(false);
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">
      
      {/* Top Banner */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-xl shadow-xs">
              💰
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.financeTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            {t.financeSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExpenseModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 hover:bg-rose-100/90 text-rose-950 font-black rounded-2xl border border-rose-200 text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-rose-700" />
            <span>{t.financeRecordExpense}</span>
          </button>

          <button
            onClick={() => setIsSaleModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white font-black rounded-2xl shadow-md shadow-emerald-950/20 text-xs transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-300" />
            <span>{t.financeRecordSale}</span>
          </button>
        </div>
      </div>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Expense */}
        <div className="glass-card p-6 border-l-4 border-l-rose-500 bg-gradient-to-br from-white to-rose-50/40">
          <div className="flex items-center justify-between text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">
            <span>{t.financeTotalExpense}</span>
            <div className="w-7 h-7 rounded-lg bg-rose-100 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4 text-rose-700" />
            </div>
          </div>
          <div className="text-3xl font-black text-rose-950">
            ₹{totalExpenses.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] font-bold text-slate-500 mt-1">
            {expenses.length} లావాదేవీలు నమోదయ్యాయి
          </div>
        </div>

        {/* Total Revenue */}
        <div className="glass-card p-6 border-l-4 border-l-emerald-600 bg-gradient-to-br from-white to-emerald-50/40">
          <div className="flex items-center justify-between text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">
            <span>{t.financeTotalRevenue}</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 text-emerald-700" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-950">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] font-bold text-slate-500 mt-1">
            {sales.length} పంట విక్రయాలు
          </div>
        </div>

        {/* Net Profit */}
        <div className={`glass-card p-6 border-l-4 ${
          netProfit >= 0 ? 'border-l-emerald-700 bg-gradient-to-br from-white to-emerald-50/60' : 'border-l-rose-700 bg-gradient-to-br from-white to-rose-50/60'
        }`}>
          <div className="flex items-center justify-between text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">
            <span>{t.financeNetProfit}</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-emerald-800" />
            </div>
          </div>
          <div className={`text-3xl font-black ${netProfit >= 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
            {netProfit >= 0 ? `+₹${netProfit.toLocaleString('en-IN')}` : `-₹${Math.abs(netProfit).toLocaleString('en-IN')}`}
          </div>
          <div className="text-[11px] font-black text-emerald-800 mt-1">
            {netProfit >= 0 ? '✅ నికర వ్యవసాయ లాభం' : '⚠️ పెట్టుబడి లోటు'}
          </div>
        </div>

        {/* Margin */}
        <div className="glass-card p-6 border-l-4 border-l-amber-500 bg-gradient-to-br from-white to-amber-50/40">
          <div className="flex items-center justify-between text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">
            <span>{t.financeMargin}</span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center">
              <Percent className="w-4 h-4 text-amber-700" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-950">
            {profitMargin}%
          </div>
          <div className="text-[11px] font-bold text-slate-500 mt-1">
            (నికర లాభం / ఆదాయం) × 100
          </div>
        </div>

      </div>

      {/* CACP Official Cost of Cultivation Hierarchy (Cost A2, Cost A2+FL, Cost C2) */}
      {activeCacpCrop && cacpAnalysis && (
        <div className="glass-panel p-6 sm:p-7 shadow-md border border-emerald-200 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-100 pb-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-900 text-amber-300 flex items-center justify-center flex-shrink-0 shadow-sm">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-black text-emerald-950">
                    {lang === 'te' ? 'CACP శాస్త్రీయ సాగు ఖర్చు విశ్లేషణ (A2, A2+FL, C2)' : 'CACP Cost of Cultivation Hierarchy (A2, A2+FL, C2)'}
                  </h3>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                    Official CACP Standard
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  {lang === 'te'
                    ? 'పెట్టుబడి ఖర్చులు (A2), కుటుంబ శ్రమ విలువ (FL) మరియు భూమి అద్దె/వడ్డీ (C2) ఆధారంగా క్వింటాల్ బ్రేక్-ఈవెన్ ధర.'
                    : 'Per-quintal break-even cost across paid-out inputs (A2), unpaid family labour (A2+FL), and full economic rent (C2).'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={activeCacpCrop.id}
                onChange={(e) => setSelectedCacpCropId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-950 font-black text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'te' ? c.nameTe : c.name} ({c.cultivationArea} ac)
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                <Users className="w-4 h-4 text-amber-800" />
                <label className="text-[11px] font-black text-amber-950 whitespace-nowrap">
                  {lang === 'te' ? 'కుటుంబ శ్రమ రోజులు:' : 'Family Labour Days:'}
                </label>
                <input
                  type="number"
                  min="0"
                  max="365"
                  value={currentFamilyDays}
                  onChange={(e) => handleFamilyDaysChange(e.target.value)}
                  className="w-16 px-2 py-1 rounded-lg bg-white border border-amber-300 text-xs font-black text-emerald-950 text-center"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Cost A2 */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-600">Cost A2 ({lang === 'te' ? 'నగదు ఖర్చులు' : 'Paid-Out Costs'})</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">Cash Outlay</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                ₹{cacpAnalysis.costA2PerQuintal.toLocaleString('en-IN')}<span className="text-xs font-semibold text-slate-500"> / Quintal</span>
              </div>
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'te' ? 'మొత్తం:' : 'Total:'} ₹{cacpAnalysis.costA2Total.toLocaleString('en-IN')} ({cacpAnalysis.totalYieldQuintals} qtl)
              </div>
            </div>

            {/* Cost A2+FL */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-white border-2 border-emerald-400 shadow-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-emerald-900">Cost A2+FL ({lang === 'te' ? 'బ్రేక్-ఈవెన్' : 'Break-Even'})</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-800 text-white">Key Benchmark</span>
              </div>
              <div className="text-2xl font-black text-emerald-950">
                ₹{cacpAnalysis.breakEvenPricePerQuintal.toLocaleString('en-IN')}<span className="text-xs font-semibold text-emerald-700"> / Quintal</span>
              </div>
              <div className="text-xs font-semibold text-emerald-800">
                + {currentFamilyDays} {lang === 'te' ? 'రోజుల కుటుంబ శ్రమ' : 'family days'} @ ₹{AP_STANDARD_DAILY_WAGE}/day (₹{cacpAnalysis.familyLabourValue.toLocaleString('en-IN')})
              </div>
            </div>

            {/* Cost C2 */}
            <div className="p-4 rounded-2xl bg-white border border-amber-200 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-amber-900">Cost C2 ({lang === 'te' ? 'సమగ్ర వ్యయం' : 'Full Economic Cost'})</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">Incl. Rent & Int.</span>
              </div>
              <div className="text-2xl font-black text-amber-950">
                ₹{cacpAnalysis.costC2PerQuintal.toLocaleString('en-IN')}<span className="text-xs font-semibold text-slate-500"> / Quintal</span>
              </div>
              <div className="text-xs font-semibold text-slate-600">
                {lang === 'te' ? 'అద్దె & వడ్డీ:' : 'Imputed rent & interest:'} ₹{cacpAnalysis.landRentAndCapitalInterest.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* State Benchmark & MSP Validation Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs font-bold">
              <span className="text-slate-600">
                {lang === 'te' ? 'AP రాష్ట్ర సగటు A2+FL ఖర్చుతో పోలిక:' : 'Vs AP State Avg A2+FL (CACP):'}
              </span>
              {cacpAnalysis.benchmark.stateBenchmarkA2FL != null ? (
                <span className={`font-black px-2.5 py-1 rounded-lg ${
                  (cacpAnalysis.stateBenchmarkDiffPerQuintal ?? 0) <= 0
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-900'
                }`}>
                  State ₹{cacpAnalysis.benchmark.stateBenchmarkA2FL}/Q ({(cacpAnalysis.stateBenchmarkDiffPerQuintal ?? 0) <= 0
                    ? `₹${Math.abs(cacpAnalysis.stateBenchmarkDiffPerQuintal ?? 0)} lower`
                    : `₹${cacpAnalysis.stateBenchmarkDiffPerQuintal} higher`})
                </span>
              ) : (
                <span className="text-slate-500">Not Available</span>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs font-bold">
              <span className="text-slate-600">
                {lang === 'te' ? 'ప్రభుత్వ MSP (2024-25) మార్జిన్:' : 'Govt MSP (2024-25) Margin:'}
              </span>
              {cacpAnalysis.benchmark.mspPerQuintal != null ? (
                <span className={`font-black px-2.5 py-1 rounded-lg ${
                  (cacpAnalysis.mspDifferencePerQuintal ?? 0) >= 0
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-rose-100 text-rose-900'
                }`}>
                  MSP ₹{cacpAnalysis.benchmark.mspPerQuintal}/Q ({(cacpAnalysis.mspDifferencePerQuintal ?? 0) >= 0 ? '+' : ''}₹{cacpAnalysis.mspDifferencePerQuintal}/Q)
                </span>
              ) : (
                <span className="text-slate-500">{lang === 'te' ? 'కేంద్ర MSP లేదు' : 'No Central MSP'}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent Transactions & Crop-wise Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        
        {/* Expenses List (7 cols) */}
        <div className="lg:col-span-7 glass-panel p-6 sm:p-7 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-emerald-950 flex items-center gap-2">
              <span>📋</span> {lang === 'te' ? 'నమోదైన ఖర్చులు' : 'Recorded Expenses'}
            </h3>
            <span className="text-xs font-black text-slate-600 bg-slate-100 px-3 py-1 rounded-xl">
              మొత్తం: ₹{totalExpenses.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="divide-y divide-emerald-100/70">
            {expenses.map((exp) => (
              <div key={exp.id} className="py-3.5 flex items-center justify-between gap-3 hover:bg-emerald-50/30 px-2 rounded-xl transition-colors">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-xl flex-shrink-0 shadow-2xs">
                    {categoryIcons[exp.category] || '💸'}
                  </div>
                  <div>
                    <div className="text-sm font-black text-emerald-950">
                      {lang === 'te' ? exp.titleTe : exp.title}
                    </div>
                    <div className="text-xs text-slate-500 font-semibold flex items-center gap-2 mt-0.5">
                      <span>📅 {exp.date}</span>
                      <span>• {exp.category}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-base font-black text-rose-800">
                      -₹{exp.amount.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <button
                    onClick={() => onDeleteExpense(exp.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sales Revenue List (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6 sm:p-7 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-emerald-950 flex items-center gap-2">
              <span>🌾</span> {lang === 'te' ? 'పంట అమ్మకాల ఆదాయం' : 'Harvest Inflows'}
            </h3>
            <span className="text-xs font-black text-emerald-800 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-3.5">
            {sales.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-2xl bg-white border border-emerald-100 hover:border-emerald-400 transition-all shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-black text-emerald-900 bg-emerald-100/70 px-2.5 py-0.5 rounded-lg border border-emerald-300/60">
                      {lang === 'te' ? s.cropNameTe : s.cropName}
                    </span>
                    <h4 className="text-sm font-black text-emerald-950 mt-1.5">
                      {s.buyer}
                    </h4>
                    <div className="text-xs text-slate-500 font-semibold mt-0.5">
                      {s.market} • {s.saleDate}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-black text-emerald-900">
                      +₹{s.totalAmount.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">
                      {s.quantityQuintals} qtl @ ₹{s.pricePerQuintal}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Add Expense Modal */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/70 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl border border-rose-300 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-emerald-950 text-lg">{t.financeRecordExpense}</h3>
              <button onClick={() => setIsExpenseModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveExpense} className="space-y-3.5">
              {crops.length > 0 && (
                <div>
                  <label className="text-xs font-black text-slate-700 block mb-1">Crop (పంట):</label>
                  <select
                    value={expenseCropId}
                    onChange={(e) => setExpenseCropId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold bg-white"
                  >
                    {crops.map((c) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'te' ? c.nameTe : c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="text-xs font-black text-slate-700 block mb-1">Category (వర్గం):</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold bg-white"
                >
                  <option value="seeds">🌱 Seeds (విత్తనాలు)</option>
                  <option value="fertilizer">🧪 Fertilizer (ఎరువులు)</option>
                  <option value="pesticides">💧 Pesticides (పురుగుమందులు)</option>
                  <option value="labour">👥 Labour (కూలీలు)</option>
                  <option value="machinery">🚜 Machinery / Tractor (యంత్రాలు)</option>
                  <option value="irrigation">⚡ Irrigation (బోరు / నీరు)</option>
                  <option value="transport">🚚 Transport (రవాణా)</option>
                  <option value="other">📦 Other (ఇతర ఖర్చులు)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-black text-slate-700 block mb-1">Description (వివరణ):</label>
                <input
                  type="text"
                  placeholder="e.g. 2 Bags of Urea, Weeding Labour"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-rose-500"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-black text-slate-700 block mb-1">Amount (మొత్తం ₹):</label>
                <input
                  type="number"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-rose-300 rounded-xl text-xl font-black text-rose-950 bg-rose-50/50"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-rose-700 to-rose-600 text-white font-black rounded-xl text-sm hover:from-rose-600 hover:to-rose-500 shadow-md mt-3 cursor-pointer"
              >
                {t.btnSave}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Sale Modal */}
      {isSaleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/70 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl border border-emerald-300 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-emerald-950 text-lg">{t.financeRecordSale}</h3>
              <button onClick={() => setIsSaleModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveSale} className="space-y-3.5">
              <div>
                <label className="text-xs font-black text-slate-700 block mb-1">Crop (పంట):</label>
                <select
                  value={saleCropId}
                  onChange={(e) => setSaleCropId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold bg-white"
                >
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'te' ? c.nameTe : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-700 block mb-1">Quantity (క్వింటాళ్లు):</label>
                  <input
                    type="number"
                    value={saleQty}
                    onChange={(e) => setSaleQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-black"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-700 block mb-1">Rate (రూ./క్వింటాల్):</label>
                  <input
                    type="number"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-black"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-700 block mb-1">Buyer (కొనుగోలుదారు):</label>
                <input
                  type="text"
                  value={saleBuyer}
                  onChange={(e) => setSaleBuyer(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
                  required
                />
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

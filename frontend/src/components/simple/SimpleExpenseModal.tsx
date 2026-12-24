import React, { useState } from 'react';
import { X, Check, DollarSign, Calendar } from 'lucide-react';
import { Language, Crop, ExpenseCategory } from '../../types';
import { translations } from '../../i18n/translations';

interface SimpleExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  crops: Crop[];
  lang: Language;
  onSaveExpense: (expense: {
    category: ExpenseCategory;
    cropId: string;
    title: string;
    titleTe: string;
    amount: number;
    date: string;
  }) => void;
}

export const SimpleExpenseModal: React.FC<SimpleExpenseModalProps> = ({
  isOpen,
  onClose,
  crops,
  lang,
  onSaveExpense
}) => {
  const t = translations[lang];

  const categories: { id: ExpenseCategory; labelTe: string; labelEn: string; icon: string; bg: string }[] = [
    { id: 'seeds', labelTe: 'విత్తనాలు', labelEn: 'Seeds', icon: '🌱', bg: 'bg-emerald-100 border-emerald-300' },
    { id: 'fertilizer', labelTe: 'ఎరువులు (DAP/యూరియా)', labelEn: 'Fertilizer', icon: '🧪', bg: 'bg-blue-100 border-blue-300' },
    { id: 'pesticides', labelTe: 'పురుగుమందులు', labelEn: 'Pesticides', icon: '💧', bg: 'bg-amber-100 border-amber-300' },
    { id: 'labour', labelTe: 'కూలీల ఖర్చు', labelEn: 'Labour Wages', icon: '👥', bg: 'bg-orange-100 border-orange-300' },
    { id: 'machinery', labelTe: 'ట్రాక్టర్ / యంత్రాలు', labelEn: 'Tractor / Rental', icon: '🚜', bg: 'bg-purple-100 border-purple-300' },
    { id: 'irrigation', labelTe: 'బోరు / నీటి పారుదల', labelEn: 'Irrigation / Fuel', icon: '⚡', bg: 'bg-cyan-100 border-cyan-300' },
    { id: 'other', labelTe: 'ఇతర ఖర్చులు', labelEn: 'Other Costs', icon: '📦', bg: 'bg-slate-100 border-slate-300' }
  ];

  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory>('seeds');
  const [selectedCropId, setSelectedCropId] = useState<string>(crops[0]?.id || '');
  const [amount, setAmount] = useState<string>('2000');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const catObj = categories.find(c => c.id === selectedCategory);
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) return;

    onSaveExpense({
      category: selectedCategory,
      cropId: selectedCropId,
      title: `${catObj?.labelEn} Expense`,
      titleTe: `${catObj?.labelTe} ఖర్చు`,
      amount: parsedAmount,
      date: date
    });
    onClose();
  };

  const quickAmounts = [500, 1000, 2000, 5000, 10000];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/75 backdrop-blur-md animate-fadeIn">
      <div className="bg-white/98 backdrop-blur-xl rounded-3xl shadow-2xl border border-emerald-300 w-full max-w-lg overflow-hidden flex flex-col max-h-[94vh] animate-scaleUp">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0d2818] via-emerald-900 to-emerald-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-emerald-950 flex items-center justify-center font-black text-2xl shadow-lg border border-amber-200">
              💸
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white">
                {lang === 'te' ? 'వ్యవసాయ ఖర్చు రాయండి' : 'Record Farm Expense'}
              </h3>
              <p className="text-xs text-emerald-200/90 font-medium mt-0.5">
                {lang === 'te' ? 'చిత్రంపై నొక్కి ఖర్చును సులభంగా నమోదు చేయండి' : 'Select category picture & amount'}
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
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 overflow-y-auto space-y-6 flex-1">
          
          {/* Step 1: Picture Categories */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-emerald-950 mb-3 block">
              1. {lang === 'te' ? 'ఖర్చు రకాన్ని ఎంచుకోండి:' : 'Select Category:'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all duration-200 text-center cursor-pointer ${
                      isSelected
                        ? 'border-emerald-800 bg-emerald-100/90 ring-4 ring-emerald-600/20 font-black scale-[1.03] shadow-xs'
                        : 'border-emerald-100 hover:border-emerald-300 bg-white hover:bg-emerald-50/40'
                    }`}
                  >
                    <span className="text-3xl mb-1.5">{cat.icon}</span>
                    <span className="text-xs font-black text-emerald-950 leading-tight">
                      {lang === 'te' ? cat.labelTe : cat.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Choose Crop */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-emerald-950 mb-2.5 block">
              2. {lang === 'te' ? 'సంబంధిత పంట:' : 'Associated Crop:'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {crops.map((crop) => {
                const isSelected = selectedCropId === crop.id;
                return (
                  <button
                    type="button"
                    key={crop.id}
                    onClick={() => setSelectedCropId(crop.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all text-left cursor-pointer ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-100/80 font-black text-emerald-950 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <img src={crop.imageUrl} alt={crop.name} className="w-9 h-9 rounded-xl object-cover border border-slate-200" />
                    <span className="text-xs font-bold truncate">{lang === 'te' ? crop.nameTe : crop.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Amount with Quick Preset Buttons */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-emerald-950 mb-2 block">
              3. {lang === 'te' ? 'మొత్తం (రూపాయలు):' : 'Amount (₹ Rupees):'}
            </label>
            <div className="relative mb-3">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-emerald-900">
                ₹
              </span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                min="1"
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl border-2 border-emerald-300 text-2xl font-black text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-emerald-50/40 shadow-inner"
              />
            </div>
            
            {/* Quick Chips */}
            <div className="flex flex-wrap gap-2">
              {quickAmounts.map((q) => (
                <button
                  type="button"
                  key={q}
                  onClick={() => setAmount(q.toString())}
                  className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-950 text-xs font-black border border-emerald-200/80 shadow-2xs cursor-pointer active:scale-95 transition-all"
                >
                  + ₹{q}
                </button>
              ))}
            </div>
          </div>

          {/* Step 4: Date */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-emerald-950 mb-1.5 block">
              4. {t.financeDate}:
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-base shadow-xl shadow-emerald-950/25 transition-all flex items-center justify-center gap-2 mt-5 cursor-pointer active:scale-98"
          >
            <Check className="w-5 h-5" />
            <span>{t.btnSave} (ఖర్చు భద్రపరచు)</span>
          </button>

        </form>

      </div>
    </div>
  );
};

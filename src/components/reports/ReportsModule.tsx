import React from 'react';
import {
  BarChart3,
  Download,
  Printer,
  TrendingUp,
  PieChart as PieIcon,
  Calendar,
  Layers,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { Language, Expense, SaleRevenue, Crop } from '../../types';
import { translations } from '../../i18n/translations';

interface ReportsModuleProps {
  expenses: Expense[];
  sales: SaleRevenue[];
  crops: Crop[];
  lang: Language;
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  expenses,
  sales,
  crops,
  lang
}) => {
  const t = translations[lang];

  // Cash flow monthly data for Recharts
  const monthlyData = [
    { month: 'Jul', expenses: 18200, revenue: 0 },
    { month: 'Aug', expenses: 14700, revenue: 0 },
    { month: 'Sep', expenses: 8400, revenue: 0 },
    { month: 'Oct', expenses: 11350, revenue: 51800 },
    { month: 'Nov (Est)', expenses: 5000, revenue: 118000 }
  ];

  // Expense by category breakdown
  const categoryTotals: Record<string, number> = {};
  expenses.forEach((e) => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
  });

  const categoryBarData = Object.keys(categoryTotals).map((cat) => ({
    name: cat.toUpperCase(),
    amount: categoryTotals[cat]
  }));

  const handleDownloadCSV = () => {
    let csv = 'Type,Date,Description,Amount (INR),Crop\n';
    expenses.forEach((e) => {
      csv += `Expense,${e.date},"${e.title}",${e.amount},${e.cropId || 'General'}\n`;
    });
    sales.forEach((s) => {
      csv += `Sale,${s.saleDate},"${s.buyer} - ${s.cropName}",${s.totalAmount},${s.cropName}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `KisanSethu_Farmer_Statement_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">
      
      {/* Top Banner */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-xl shadow-xs">
              📈
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
              {t.reportsTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500">
            {t.reportsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-950 font-black border border-emerald-200 text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>{t.reportsDownloadCSV}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white font-black text-xs shadow-md shadow-emerald-950/20 transition-all active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-emerald-300" />
            <span>{t.reportsPrint}</span>
          </button>
        </div>
      </div>

      {/* Chart 1: Monthly Cash Flow (Recharts BarChart) */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-xl font-black text-emerald-950 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
              <span>{t.reportsMonthlyFlow}</span>
            </h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {lang === 'te' ? 'నెలవారీ పెట్టుబడి ఖర్చులు మరియు పంట అమ్మకాల పోలిక' : 'Monthly comparison between agricultural outlays and cash inflows'}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-black">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-500 shadow-xs"></span> ఖర్చు (Expenses)</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-600 shadow-xs"></span> ఆదాయం (Revenue)</span>
          </div>
        </div>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickFormatter={(v) => `₹${v}`}
                tickLine={false}
              />
              <Tooltip
                formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, 'Amount']}
                contentStyle={{ backgroundColor: '#ffffff', borderRadius: '16px', borderColor: '#2d6a4f', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontWeight: 'bold' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px', fontWeight: 'bold', fontSize: '12px' }} />
              <Bar dataKey="expenses" fill="#f43f5e" radius={[8, 8, 0, 0]} name="Expenses (ఖర్చులు)" />
              <Bar dataKey="revenue" fill="#10b981" radius={[8, 8, 0, 0]} name="Revenue (ఆదాయం)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Category Expense Breakdown */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <h3 className="text-xl font-black text-emerald-950 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-700" />
          <span>{t.reportsExpenseBreakdown}</span>
        </h3>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryBarData} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={12} tickFormatter={(v) => `₹${v}`} tickLine={false} />
              <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} width={110} tickLine={false} />
              <Tooltip
                formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, 'Total Cost']}
                contentStyle={{ backgroundColor: '#ffffff', borderRadius: '16px', borderColor: '#2d6a4f', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontWeight: 'bold' }}
              />
              <Bar dataKey="amount" fill="#3b82f6" radius={[0, 8, 8, 0]} name="Category Cost" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Printable Statement Table */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-emerald-950 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
            <span>{lang === 'te' ? 'పూర్తి ఆర్థిక నివేదిక (Farmer Financial Statement)' : 'Audited Farmer Financial Summary'}</span>
          </h3>
          <span className="badge-kisan badge-live text-[10px]">Official Record</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-emerald-100">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-emerald-200/80 bg-emerald-50/80 font-black text-emerald-950">
                <th className="py-3.5 px-4">తేదీ (Date)</th>
                <th className="py-3.5 px-4">వర్గం (Type)</th>
                <th className="py-3.5 px-4">వివరణ (Particulars)</th>
                <th className="py-3.5 px-4 text-right">మొత్తం (Amount ₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {expenses.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-600">{e.date}</td>
                  <td className="py-3 px-4 font-black text-rose-700">Expense ({e.category})</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{lang === 'te' ? e.titleTe : e.title}</td>
                  <td className="py-3 px-4 text-right font-black text-rose-800">-₹{e.amount.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              {sales.map((s) => (
                <tr key={s.id} className="hover:bg-emerald-50/40 bg-emerald-50/20 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-600">{s.saleDate}</td>
                  <td className="py-3 px-4 font-black text-emerald-800">Sale ({s.cropName})</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{s.buyer} - {s.market}</td>
                  <td className="py-3 px-4 text-right font-black text-emerald-800">+₹{s.totalAmount.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

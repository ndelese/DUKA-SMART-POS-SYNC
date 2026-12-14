import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  PackagePlus,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { t } from '../i18n';
import { computeTurnoverRate, formatTzs, getTurnoverTier } from '../seedData';
import { AppState } from '../types';

export type MainTab = 'home' | 'sell' | 'stock' | 'finance' | 'more';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (tab: MainTab, subSection?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ state, onNavigate }) => {
  const { language, activeBranchId } = state;

  const branchSales =
    activeBranchId === 'all'
      ? state.sales
      : state.sales.filter((s) => s.branchId === activeBranchId);
  const branchProducts =
    activeBranchId === 'all'
      ? state.products
      : state.products.filter((p) => p.branchId === activeBranchId);
  const branchExpenses =
    activeBranchId === 'all'
      ? state.expenses
      : state.expenses.filter((e) => e.branchId === activeBranchId);
  const branchAlerts = (
    activeBranchId === 'all'
      ? state.alerts
      : state.alerts.filter((a) => a.branchId === activeBranchId)
  ).filter((a) => !a.resolved);

  const todayStr = new Date().toISOString().split('T')[0];
  const todaysSales = branchSales.filter((s) => s.timestamp.startsWith(todayStr));
  const todaysRevenue = todaysSales.reduce((sum, s) => sum + s.total, 0);

  const totalRevenue = branchSales.reduce((sum, s) => sum + s.total, 0);
  const totalGrossProfit = branchSales.reduce((sum, s) => sum + s.profit, 0);
  const totalOperatingExpenses = branchExpenses
    .filter((e) => !e.isPersonalDrawing)
    .reduce((sum, e) => sum + e.amount, 0);
  const totalPersonalDrawings = branchExpenses
    .filter((e) => e.isPersonalDrawing)
    .reduce((sum, e) => sum + e.amount, 0);

  const netProfit = totalGrossProfit - totalOperatingExpenses;
  const isGrowing = netProfit > 0 && totalPersonalDrawings < totalGrossProfit * 0.4;

  const lowStockProducts = branchProducts.filter((p) => p.quantity <= p.lowStockThreshold);

  // Top product by sold units
  const sortedBySales = [...branchProducts].sort((a, b) => b.soldUnits - a.soldUnits);
  const topProduct = sortedBySales[0];

  // Turnover advisor
  const highTurnoverProduct = [...branchProducts]
    .filter((p) => getTurnoverTier(p) === 'high')
    .sort((a, b) => computeTurnoverRate(b) - computeTurnoverRate(a))[0];

  const deadStockProduct = [...branchProducts]
    .filter((p) => getTurnoverTier(p) === 'low')
    .sort((a, b) => computeTurnoverRate(a) - computeTurnoverRate(b))[0];

  // Build 7-day trend buckets
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const dateKey = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString(language === 'sw' ? 'sw-TZ' : 'en-US', {
      weekday: 'short',
    });
    const rev = branchSales
      .filter((s) => s.timestamp.startsWith(dateKey))
      .reduce((sum, s) => sum + s.total, 0);
    const exp = branchExpenses
      .filter((e) => e.date === dateKey)
      .reduce((sum, e) => sum + e.amount, 0);
    return { dateKey, dayLabel, rev, exp };
  });

  const maxDayVal = Math.max(10000, ...last7Days.map((d) => Math.max(d.rev, d.exp)));

  return (
    <div className="space-y-6">
      {/* Smart Reminder if no sales recorded today */}
      {todaysSales.length === 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
            <p className="text-sm font-medium text-amber-900">
              {t(language, 'smartReminderNoSales')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-700 text-white text-sm font-semibold hover:bg-amber-800 whitespace-nowrap shrink-0"
          >
            {t(language, 'recordSaleBtn')}
          </button>
        </div>
      )}

      {/* Business Health Score Banner */}
      <section
        className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isGrowing
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-rose-50/70 border-rose-200'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isGrowing ? 'bg-emerald-700 text-white' : 'bg-rose-700 text-white'
            }`}
          >
            {isGrowing ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
          </div>
          <div>
            <h2
              className={`text-lg font-bold ${
                isGrowing ? 'text-emerald-950' : 'text-rose-950'
              }`}
            >
              {isGrowing ? t(language, 'businessGrowing') : t(language, 'lossesDetected')}
            </h2>
            <p className={`text-sm mt-0.5 ${isGrowing ? 'text-emerald-800' : 'text-rose-800'}`}>
              {isGrowing ? t(language, 'businessGrowingDesc') : t(language, 'lossesDetectedDesc')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('finance', 'statements')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-semibold flex items-center gap-1.5 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <span>{t(language, 'tabStatements')}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">{t(language, 'todaysSales')}</div>
          <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatTzs(todaysRevenue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {todaysSales.length} {language === 'en' ? 'receipts today' : 'mauzo leo'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">{t(language, 'netProfit')}</div>
          <div
            className={`text-xl sm:text-2xl font-bold font-mono tabular-nums mt-1 ${
              netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatTzs(netProfit)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {t(language, 'revenue')}: {formatTzs(totalRevenue)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('stock')}
          className="bg-white border border-slate-200 rounded-2xl p-4 text-left hover:border-amber-300 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">{t(language, 'stockAlerts')}</div>
          <div
            className={`text-xl sm:text-2xl font-bold font-mono tabular-nums mt-1 ${
              lowStockProducts.length > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {lowStockProducts.length}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            {lowStockProducts[0]?.name ?? (language === 'en' ? 'All stocked' : 'Stoo iko sawa')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('more', 'fraud')}
          className="bg-white border border-slate-200 rounded-2xl p-4 text-left hover:border-rose-300 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">{t(language, 'activeAlerts')}</div>
          <div
            className={`text-xl sm:text-2xl font-bold font-mono tabular-nums mt-1 ${
              branchAlerts.length > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {branchAlerts.length}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            {branchAlerts.length > 0
              ? language === 'en'
                ? 'Review alerts'
                : 'Kagua tahadhari'
              : language === 'en'
                ? 'No theft alerts'
                : 'Hakuna wizi'}
          </div>
        </button>
      </section>

      {/* Large Thumb-Friendly Quick Actions (Low Digital Literacy Optimized) */}
      <section>
        <h3 className="text-sm font-bold text-slate-700 mb-3">{t(language, 'quickActions')}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="min-h-[64px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white p-4 flex items-center gap-3 font-semibold text-sm transition-all"
          >
            <ShoppingBag className="w-5 h-5 shrink-0" />
            <span className="text-left leading-tight">{t(language, 'recordSaleBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('stock', 'add')}
            className="min-h-[64px] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] text-slate-900 p-4 flex items-center gap-3 font-semibold text-sm transition-all"
          >
            <PackagePlus className="w-5 h-5 text-emerald-700 shrink-0" />
            <span className="text-left leading-tight">{t(language, 'addStockBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('finance', 'expenses')}
            className="min-h-[64px] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] text-slate-900 p-4 flex items-center gap-3 font-semibold text-sm transition-all"
          >
            <Receipt className="w-5 h-5 text-amber-700 shrink-0" />
            <span className="text-left leading-tight">{t(language, 'recordExpenseBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('stock', 'audit')}
            className="min-h-[64px] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] text-slate-900 p-4 flex items-center gap-3 font-semibold text-sm transition-all"
          >
            <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0" />
            <span className="text-left leading-tight">{t(language, 'stockAuditBtn')}</span>
          </button>
        </div>
      </section>

      {/* Visual 7-Day Trend + Smart Purchase Advisor */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">{t(language, 'salesTrends')}</h3>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                {t(language, 'moneyIn').split(' ')[0]} {t(language, 'moneyIn').split(' ')[1]}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                {t(language, 'tabExpenses')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {last7Days.map((day) => {
              const revPct = Math.max(4, Math.round((day.rev / maxDayVal) * 100));
              const expPct = Math.max(0, Math.round((day.exp / maxDayVal) * 100));
              return (
                <div key={day.dateKey} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div
                      title={`${day.dayLabel}: ${formatTzs(day.rev)}`}
                      className="w-3 sm:w-4 bg-emerald-600 rounded-t-md transition-all"
                      style={{ height: `${revPct}%` }}
                    />
                    {day.exp > 0 && (
                      <div
                        title={`${day.dayLabel}: ${formatTzs(day.exp)}`}
                        className="w-2 sm:w-3 bg-amber-500 rounded-t-md transition-all"
                        style={{ height: `${Math.max(4, expPct)}%` }}
                      />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">{day.dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3">
              {t(language, 'dailySummary')}
            </h3>

            <div className="space-y-3 text-sm">
              <div className="pb-3 border-b border-slate-100">
                <div className="text-xs text-slate-500">{t(language, 'topProduct')}</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {topProduct ? `${topProduct.name} (${topProduct.soldUnits} sold)` : '—'}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  {t(language, 'purchaseAdvisor')}
                </div>
                {highTurnoverProduct && (
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 mb-2">
                    <span className="font-semibold">{t(language, 'restockHigh')}</span>{' '}
                    {highTurnoverProduct.name} (Turnover {computeTurnoverRate(highTurnoverProduct)}x)
                  </p>
                )}
                {deadStockProduct && (
                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                    <span className="font-semibold">{t(language, 'avoidDead')}</span>{' '}
                    {deadStockProduct.name} (Turnover {computeTurnoverRate(deadStockProduct)}x)
                  </p>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors"
          >
            {t(language, 'turnoverSummary')} →
          </button>
        </div>
      </section>
    </div>
  );
};

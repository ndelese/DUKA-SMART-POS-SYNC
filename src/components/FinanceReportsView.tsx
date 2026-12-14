import React, { useState } from 'react';
import { Banknote, Building2, Landmark, Receipt, Users } from 'lucide-react';
import { t } from '../i18n';
import { computeCustomerGrade, computeTurnoverRate, formatTzs } from '../seedData';
import { AppState, ExpenseType } from '../types';

interface FinanceReportsViewProps {
  state: AppState;
  isReadOnly: boolean;
  initialSubTab?: 'expenses' | 'credits' | 'statements';
  onAddExpense: (payload: {
    branchId: string;
    type: ExpenseType;
    amount: number;
    description: string;
  }) => void;
  onRecordCustomerPayment: (customerId: string, amount: number) => void;
  onAddSupplierPayable: (payload: {
    branchId: string;
    supplierName: string;
    phone: string;
    amountOwed: number;
    termDays: number;
  }) => void;
  onMarkSupplierPaid: (supplierId: string) => void;
}

export const FinanceReportsView: React.FC<FinanceReportsViewProps> = ({
  state,
  isReadOnly,
  initialSubTab = 'expenses',
  onAddExpense,
  onRecordCustomerPayment,
  onAddSupplierPayable,
  onMarkSupplierPaid,
}) => {
  const { language, activeBranchId } = state;
  const [subTab, setSubTab] = useState<'expenses' | 'credits' | 'statements'>(initialSubTab);
  const [reportPeriod, setReportPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  // Expense Form state
  const [expType, setExpType] = useState<ExpenseType>('rent');
  const [expAmount, setExpAmount] = useState<string>('');
  const [expDesc, setExpDesc] = useState<string>('');

  // Supplier Payable Form state
  const [supName, setSupName] = useState<string>('');
  const [supPhone, setSupPhone] = useState<string>('');
  const [supAmount, setSupAmount] = useState<string>('');
  const [supTermDays, setSupTermDays] = useState<string>('30');

  const [paymentDraft, setPaymentDraft] = useState<Record<string, string>>({});

  const defaultBranchId =
    activeBranchId === 'all' ? state.branches[0]?.id ?? 'branch-kariakoo' : activeBranchId;

  const branchSales =
    activeBranchId === 'all'
      ? state.sales
      : state.sales.filter((s) => s.branchId === activeBranchId);
  const branchExpenses =
    activeBranchId === 'all'
      ? state.expenses
      : state.expenses.filter((e) => e.branchId === activeBranchId);
  const branchProducts =
    activeBranchId === 'all'
      ? state.products
      : state.products.filter((p) => p.branchId === activeBranchId);
  const branchCustomers =
    activeBranchId === 'all'
      ? state.customers
      : state.customers.filter((c) => c.branchId === activeBranchId);
  const branchSuppliers =
    activeBranchId === 'all'
      ? state.suppliers
      : state.suppliers.filter((s) => s.branchId === activeBranchId);

  // Period filtering
  const now = new Date();
  const daysBack = reportPeriod === 'daily' ? 1 : reportPeriod === 'weekly' ? 7 : 30;
  const cutoff = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

  const periodSales = branchSales.filter((s) => new Date(s.timestamp) >= cutoff);
  const periodExpenses = branchExpenses.filter((e) => new Date(e.date) >= cutoff);

  const revenue = periodSales.reduce((sum, s) => sum + s.total, 0);
  const cogs = periodSales.reduce((sum, s) => sum + s.buyingPrice * s.quantity, 0);
  const grossProfit = revenue - cogs;

  const businessOpExpenses = periodExpenses
    .filter((e) => !e.isPersonalDrawing)
    .reduce((sum, e) => sum + e.amount, 0);
  const personalDrawings = periodExpenses
    .filter((e) => e.isPersonalDrawing)
    .reduce((sum, e) => sum + e.amount, 0);

  const netProfit = grossProfit - businessOpExpenses;

  // Cashflow calculations
  const cashInflow = periodSales
    .filter((s) => s.paymentMethod !== 'credit')
    .reduce((sum, s) => sum + s.total, 0);
  const cashOutflow = businessOpExpenses + personalDrawings;
  const netCashflow = cashInflow - cashOutflow;

  // Balance Sheet Snapshot
  const inventoryValue = branchProducts.reduce((sum, p) => sum + p.quantity * p.buyingPrice, 0);
  const totalReceivables = branchCustomers.reduce((sum, c) => sum + c.totalOwed, 0);
  const totalPayables = branchSuppliers
    .filter((s) => s.status === 'unpaid')
    .reduce((sum, s) => sum + s.amountOwed, 0);
  const cashBalance = Math.max(0, state.ownerCapital * 0.25 + netCashflow);
  const totalAssets = cashBalance + inventoryValue + totalReceivables;
  const equity = totalAssets - totalPayables;

  // Discipline & Microfinance Loan Guardrails
  const allBusinessExpenses = branchExpenses
    .filter((e) => !e.isPersonalDrawing)
    .reduce((sum, e) => sum + e.amount, 0);
  const allPersonalDrawings = branchExpenses
    .filter((e) => e.isPersonalDrawing)
    .reduce((sum, e) => sum + e.amount, 0);
  const totalAllGrossProfit = branchSales.reduce((sum, s) => sum + s.profit, 0);
  const drawingsRatio = totalAllGrossProfit > 0 ? allPersonalDrawings / totalAllGrossProfit : 0;
  const isDisciplined = drawingsRatio <= 0.25;

  const avgTurnover =
    branchProducts.length > 0
      ? branchProducts.reduce((sum, p) => sum + computeTurnoverRate(p), 0) / branchProducts.length
      : 0;
  const trustRating = Math.min(
    98,
    Math.max(35, Math.round(55 + avgTurnover * 15 + (isDisciplined ? 18 : -12)))
  );
  const safeMinLoan = Math.round(Math.max(200000, cashInflow * 0.5));
  const safeMaxLoan = Math.round(Math.max(500000, (grossProfit - businessOpExpenses) * 3 + inventoryValue * 0.4));

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !expAmount) return;
    onAddExpense({
      branchId: defaultBranchId,
      type: expType,
      amount: Number(expAmount) || 0,
      description: expDesc.trim() || expType.replace('_', ' '),
    });
    setExpAmount('');
    setExpDesc('');
  };

  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !supName.trim()) return;
    onAddSupplierPayable({
      branchId: defaultBranchId,
      supplierName: supName.trim(),
      phone: supPhone.trim(),
      amountOwed: Number(supAmount) || 0,
      termDays: Number(supTermDays) || 30,
    });
    setSupName('');
    setSupPhone('');
    setSupAmount('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('expenses')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'expenses' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'tabExpenses')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('credits')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'credits' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'tabCredits')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('statements')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'statements' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'tabStatements')}
        </button>
      </div>

      {subTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={handleExpenseSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-amber-700" />
              {t(language, 'expenseFormTitle')}
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'expenseType')}
              </label>
              <select
                value={expType}
                onChange={(e) => setExpType(e.target.value as ExpenseType)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="rent">Rent / Kodi ya Pango</option>
                <option value="transport">Transport / Usafiri</option>
                <option value="utilities">Electricity & Water / Umeme na Maji</option>
                <option value="salaries">Staff Salaries / Mishahara</option>
                <option value="taxes">TRA / Licenses / Kodi</option>
                <option value="personal_drawing">Personal Drawing / Matumizi Binafsi</option>
                <option value="other">Other / Mengineyo</option>
              </select>
            </div>

            {expType === 'personal_drawing' && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-medium text-amber-900">
                {t(language, 'personalDrawingWarn')}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'amountTzs')}
              </label>
              <input
                type="number"
                required
                min={1}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'notesLabel')}
              </label>
              <input
                type="text"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isReadOnly}
              className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-sm"
            >
              {t(language, 'saveExpense')}
            </button>
          </form>

          <div className="space-y-4">
            {/* Financial Discipline Card */}
            <section
              className={`rounded-2xl border p-5 ${
                isDisciplined
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-rose-50/60 border-rose-200'
              }`}
            >
              <h3 className="text-base font-bold text-slate-900 mb-2">
                {t(language, 'financialDisciplineTitle')}
              </h3>
              <div className="grid grid-cols-2 gap-3 my-3">
                <div className="bg-white rounded-xl border border-slate-200 p-3">
                  <div className="text-xs text-slate-500">
                    {t(language, 'businessExpensesTotal')}
                  </div>
                  <div className="text-base font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatTzs(allBusinessExpenses)}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-3">
                  <div className="text-xs text-slate-500">
                    {t(language, 'personalDrawingsTotal')}
                  </div>
                  <div className="text-base font-mono font-bold text-rose-700 tabular-nums mt-0.5">
                    {formatTzs(allPersonalDrawings)}
                  </div>
                </div>
              </div>
              <p className="text-xs font-medium text-slate-700">
                {isDisciplined ? t(language, 'disciplineGood') : t(language, 'disciplineWarn')}
              </p>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                {language === 'en' ? 'Recorded Expenses & Drawings' : 'Orodha ya Matumizi'}
              </h3>
              <div className="divide-y divide-slate-100">
                {branchExpenses.slice(0, 8).map((exp) => (
                  <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {exp.description}
                      </div>
                      <div className="text-xs text-slate-500">
                        {exp.isPersonalDrawing ? 'Personal Drawing' : exp.type.toUpperCase()} ·{' '}
                        {exp.date} · {exp.userName}
                      </div>
                    </div>
                    <div
                      className={`text-sm font-mono font-bold tabular-nums shrink-0 ${
                        exp.isPersonalDrawing ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      -{formatTzs(exp.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {subTab === 'credits' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Accounts Receivable (Debtors + Grades A/B/C) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-700" />
                {t(language, 'receivablesTitle')}
              </h2>
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mt-2">
                {t(language, 'receivableRule')}
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {branchCustomers.map((cust) => {
                const grade = computeCustomerGrade(cust);
                return (
                  <div key={cust.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{cust.name}</div>
                        <div className="text-xs text-slate-500">
                          {cust.phone} · {t(language, 'dueLabel')}: {cust.dueDate} ·{' '}
                          <span
                            className={`font-bold ${
                              grade === 'A'
                                ? 'text-emerald-700'
                                : grade === 'B'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {t(language, 'gradeLabel')} {grade}
                          </span>
                          {' · '}
                          {cust.creditMode === 'profit_only'
                            ? language === 'en'
                              ? 'Profit-Only Credit'
                              : 'Mkopo wa Faida Tu'
                            : language === 'en'
                              ? 'Full Credit'
                              : 'Mkopo Kamili'}
                        </div>
                      </div>
                      <div className="text-right font-mono font-bold text-sm text-rose-700 tabular-nums">
                        {formatTzs(cust.totalOwed)}
                      </div>
                    </div>

                    {cust.totalOwed > 0 && !isReadOnly && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={cust.totalOwed}
                          placeholder={t(language, 'amountTzs')}
                          value={paymentDraft[cust.id] ?? ''}
                          onChange={(e) =>
                            setPaymentDraft((prev) => ({ ...prev, [cust.id]: e.target.value }))
                          }
                          className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-300 font-mono text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const amt = Number(paymentDraft[cust.id]) || cust.totalOwed;
                            onRecordCustomerPayment(cust.id, amt);
                            setPaymentDraft((prev) => ({ ...prev, [cust.id]: '' }));
                          }}
                          className="min-h-[40px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          {t(language, 'recordRepayment')}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Accounts Payable (Suppliers) */}
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-700" />
                {t(language, 'payablesTitle')}
              </h2>
              <div className="divide-y divide-slate-100">
                {branchSuppliers.map((sup) => (
                  <div key={sup.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{sup.supplierName}</div>
                      <div className="text-xs text-slate-500">
                        {sup.termDays}d term · {t(language, 'dueLabel')}: {sup.dueDate} ·{' '}
                        {sup.status.toUpperCase()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                        {formatTzs(sup.amountOwed)}
                      </span>
                      {sup.status === 'unpaid' && !isReadOnly && (
                        <button
                          type="button"
                          onClick={() => onMarkSupplierPaid(sup.id)}
                          className="min-h-[40px] px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                        >
                          {t(language, 'markPaid')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <form
              onSubmit={handleSupplierSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900">{t(language, 'addSupplierForm')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder={t(language, 'supplierName')}
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  disabled={isReadOnly}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="tel"
                  placeholder={t(language, 'customerPhone')}
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  disabled={isReadOnly}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  required
                  min={1}
                  placeholder={t(language, 'amountTzs')}
                  value={supAmount}
                  onChange={(e) => setSupAmount(e.target.value)}
                  disabled={isReadOnly}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  placeholder={t(language, 'termDays')}
                  value={supTermDays}
                  onChange={(e) => setSupTermDays(e.target.value)}
                  disabled={isReadOnly}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={isReadOnly}
                className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {t(language, 'saveSupplier')}
              </button>
            </form>
          </div>
        </div>
      )}

      {subTab === 'statements' && (
        <div className="space-y-5">
          {/* Daily / Weekly / Monthly Switch */}
          <div className="flex items-center gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setReportPeriod(period)}
                className={`min-h-[40px] px-4 rounded-xl border text-xs font-semibold ${
                  reportPeriod === period
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {period === 'daily'
                  ? t(language, 'periodDaily')
                  : period === 'weekly'
                    ? t(language, 'periodWeekly')
                    : t(language, 'periodMonthly')}
              </button>
            ))}
          </div>

          {/* 3 Digital Accounting Statements */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {/* Income Statement */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-emerald-700" />
                  {t(language, 'incomeStatement')}
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'revenue')}</span>
                    <span className="font-mono font-semibold tabular-nums">{formatTzs(revenue)}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'cogs')}</span>
                    <span className="font-mono text-slate-700 tabular-nums">-{formatTzs(cogs)}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 font-semibold">
                    <span className="text-slate-800">{t(language, 'grossProfit')}</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {formatTzs(grossProfit)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'operatingExpenses')}</span>
                    <span className="font-mono text-rose-700 tabular-nums">
                      -{formatTzs(businessOpExpenses)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="text-xs font-bold text-slate-900">
                  {t(language, 'netProfitLabel')}
                </span>
                <span
                  className={`text-base font-mono font-bold tabular-nums ${
                    netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatTzs(netProfit)}
                </span>
              </div>
            </section>

            {/* Cashflow Statement */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  {t(language, 'cashflowStatement')}
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'moneyIn')}</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      +{formatTzs(cashInflow)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'moneyOut')}</span>
                    <span className="font-mono text-rose-700 tabular-nums">
                      -{formatTzs(cashOutflow)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'personalDrawingsTotal')}</span>
                    <span className="font-mono text-amber-700 tabular-nums">
                      {formatTzs(personalDrawings)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="text-xs font-bold text-slate-900">{t(language, 'netCashflow')}</span>
                <span
                  className={`text-base font-mono font-bold tabular-nums ${
                    netCashflow >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatTzs(netCashflow)}
                </span>
              </div>
            </section>

            {/* Balance Sheet */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  {t(language, 'balanceSheet')}
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'assetsLabel')}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatTzs(totalAssets)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">{t(language, 'liabilitiesLabel')}</span>
                    <span className="font-mono text-rose-700 tabular-nums">
                      {formatTzs(totalPayables)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="text-xs font-bold text-slate-900">{t(language, 'equityLabel')}</span>
                <span className="text-base font-mono font-bold text-slate-900 tabular-nums">
                  {formatTzs(equity)}
                </span>
              </div>
            </section>
          </div>

          {/* Analytical Approach ("Why") + Microfinance Loan Guardrail */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-2">{t(language, 'whyAnalysis')}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {netProfit >= 0
                  ? language === 'en'
                    ? `Gross margin (${formatTzs(grossProfit)}) comfortably covers operating costs (${formatTzs(businessOpExpenses)}). Your fastest-moving products generate steady daily cashflow while keeping stock value at ${formatTzs(inventoryValue)}.`
                    : `Faida ghafi (${formatTzs(grossProfit)}) inatosha kulipa gharama za uendeshaji (${formatTzs(businessOpExpenses)}). Bidhaa zinazotoka haraka zinaingiza pesa taslimu kila siku huku thamani ya stoo ikiwa ${formatTzs(inventoryValue)}.`
                  : language === 'en'
                    ? `Operating costs and slow dead-stock tie up cash. Bundle slow items and keep personal drawings below 20% of margin.`
                    : `Gharama za uendeshaji na mzigo uliolala vinashikilia mtaji. Fanya bundling kwa mzigo uliolala na punguza matumizi binafsi.`}
              </p>
            </section>

            <section className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2 mb-2">
                <Landmark className="w-4 h-4 text-emerald-700" />
                {t(language, 'microfinanceTitle')}
              </h3>
              <div className="grid grid-cols-2 gap-3 my-3">
                <div className="bg-white rounded-xl border border-emerald-200 p-3">
                  <div className="text-xs text-slate-500">{t(language, 'trustScore')}</div>
                  <div className="text-xl font-mono font-bold text-emerald-700 tabular-nums">
                    {trustRating} / 100
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-emerald-200 p-3">
                  <div className="text-xs text-slate-500">
                    {t(language, 'recommendedLoanRange')}
                  </div>
                  <div className="text-xs sm:text-sm font-mono font-bold text-slate-900 tabular-nums mt-1">
                    {formatTzs(safeMinLoan)} – {formatTzs(safeMaxLoan)}
                  </div>
                </div>
              </div>
              <p className="text-xs text-emerald-900">{t(language, 'loanGuardrailNote')}</p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

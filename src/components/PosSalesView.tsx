import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Minus, Plus, ShoppingCart, Zap } from 'lucide-react';
import { t } from '../i18n';
import { formatTzs } from '../seedData';
import { AppState, PaymentMethod, Product, ProductBundle } from '../types';

interface PosSalesViewProps {
  state: AppState;
  isReadOnly: boolean;
  onRecordSale: (payload: {
    productId: string;
    quantity: number;
    sellingPrice: number;
    paymentMethod: PaymentMethod;
    creditMode?: 'full_credit' | 'profit_only';
    customerName?: string;
    customerPhone?: string;
    bundleId?: string;
  }) => { ok: boolean; error?: string };
  onRecordBundleSale: (bundle: ProductBundle, paymentMethod: PaymentMethod) => { ok: boolean; error?: string };
}

export const PosSalesView: React.FC<PosSalesViewProps> = ({
  state,
  isReadOnly,
  onRecordSale,
  onRecordBundleSale,
}) => {
  const { language, activeBranchId } = state;

  const branchProducts = useMemo(
    () =>
      activeBranchId === 'all'
        ? state.products
        : state.products.filter((p) => p.branchId === activeBranchId),
    [state.products, activeBranchId]
  );

  const quickSaleItems = branchProducts.filter((p) => p.isQuickSale && p.quantity > 0);
  const branchBundles =
    activeBranchId === 'all'
      ? state.bundles.filter((b) => b.active)
      : state.bundles.filter((b) => b.active && b.branchId === activeBranchId);

  const branchSales =
    activeBranchId === 'all'
      ? state.sales
      : state.sales.filter((s) => s.branchId === activeBranchId);

  const [selectedProductId, setSelectedProductId] = useState<string>(branchProducts[0]?.id ?? '');
  const selectedProduct: Product | undefined =
    branchProducts.find((p) => p.id === selectedProductId) ?? branchProducts[0];

  const [quantity, setQuantity] = useState<number>(1);
  const [customPrice, setCustomPrice] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [creditMode, setCreditMode] = useState<'full_credit' | 'profit_only'>('full_credit');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const effectivePrice = customPrice !== '' ? Number(customPrice) || 0 : selectedProduct?.sellingPrice ?? 0;
  const autoTotal = effectivePrice * quantity;

  const handleProductChange = (id: string) => {
    setSelectedProductId(id);
    const prod = branchProducts.find((p) => p.id === id);
    if (prod) {
      setCustomPrice(String(prod.sellingPrice));
    }
    setFeedbackMsg(null);
  };

  const handleQuickSale = (prod: Product) => {
    if (isReadOnly) return;
    const res = onRecordSale({
      productId: prod.id,
      quantity: 1,
      sellingPrice: prod.sellingPrice,
      paymentMethod: 'cash',
    });
    if (res.ok) {
      setFeedbackMsg({ type: 'ok', text: `${prod.name} — ${t(language, 'saleRecordedMsg')}` });
    } else {
      setFeedbackMsg({ type: 'err', text: res.error ?? t(language, 'insufficientStock') });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || isReadOnly) return;

    const res = onRecordSale({
      productId: selectedProduct.id,
      quantity: Math.max(1, quantity),
      sellingPrice: effectivePrice,
      paymentMethod,
      creditMode: paymentMethod === 'credit' ? creditMode : undefined,
      customerName: paymentMethod === 'credit' ? customerName.trim() : undefined,
      customerPhone: paymentMethod === 'credit' ? customerPhone.trim() : undefined,
    });

    if (res.ok) {
      setFeedbackMsg({ type: 'ok', text: t(language, 'saleRecordedMsg') });
      setQuantity(1);
      setCustomerName('');
      setCustomerPhone('');
    } else {
      setFeedbackMsg({ type: 'err', text: res.error ?? t(language, 'insufficientStock') });
    }
  };

  const paymentOptions: Array<{ id: PaymentMethod; label: string }> = [
    { id: 'cash', label: t(language, 'cash') },
    { id: 'mpesa', label: t(language, 'mpesa') },
    { id: 'tigo_pesa', label: t(language, 'tigoPesa') },
    { id: 'airtel_money', label: t(language, 'airtelMoney') },
    { id: 'credit', label: t(language, 'creditSale') },
  ];

  return (
    <div className="space-y-6">
      {feedbackMsg && (
        <div
          className={`rounded-2xl p-4 border text-sm font-medium flex items-center gap-2.5 ${
            feedbackMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* 1-Tap Quick Sale Grid */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-700" />
            {t(language, 'quickSaleTitle')}
          </h2>
          <span className="text-xs text-slate-500">
            {language === 'en' ? 'Tap once for Cash sale' : 'Bonyeza mara 1 kwa mauzo ya taslimu'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {quickSaleItems.map((prod) => (
            <button
              key={prod.id}
              type="button"
              disabled={isReadOnly}
              onClick={() => handleQuickSale(prod)}
              className="min-h-[84px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 active:scale-[0.98] disabled:opacity-50 p-3 text-left flex flex-col justify-between transition-all"
            >
              <div className="text-xs font-semibold text-slate-900 line-clamp-2">{prod.name}</div>
              <div className="mt-2 flex items-baseline justify-between gap-1">
                <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                  {formatTzs(prod.sellingPrice)}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {prod.quantity} {language === 'en' ? 'left' : 'baki'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Bundle Deals (Dead Stock Reduction) */}
      {branchBundles.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4 text-amber-700" />
            {t(language, 'bundleDealsTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {branchBundles.map((bundle) => (
              <div
                key={bundle.id}
                className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{bundle.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    <span className="line-through mr-2">{formatTzs(bundle.normalTotal)}</span>
                    <span className="font-bold text-emerald-700">{formatTzs(bundle.bundlePrice)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => {
                    const res = onRecordBundleSale(bundle, 'cash');
                    setFeedbackMsg(
                      res.ok
                        ? { type: 'ok', text: `${bundle.name} — ${t(language, 'saleRecordedMsg')}` }
                        : { type: 'err', text: res.error ?? t(language, 'insufficientStock') }
                    );
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {t(language, 'sellBundle')}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Record Sale Form + Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form
          onSubmit={handleFormSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-emerald-700" />
            {t(language, 'recordSaleForm')}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t(language, 'selectProduct')}
            </label>
            <select
              value={selectedProduct?.id ?? ''}
              onChange={(e) => handleProductChange(e.target.value)}
              disabled={isReadOnly}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              {branchProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.quantity} {language === 'en' ? 'in stock' : 'stoo'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t(language, 'quantity')}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isReadOnly || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="min-w-[44px] min-h-[46px] rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-center text-slate-700"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={selectedProduct?.quantity ?? 999}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  disabled={isReadOnly}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-center font-mono font-bold text-slate-900 tabular-nums"
                />
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setQuantity((q) => q + 1)}
                  className="min-w-[44px] min-h-[46px] rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-center text-slate-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t(language, 'sellingPrice')}
              </label>
              <input
                type="number"
                min={0}
                value={customPrice !== '' ? customPrice : selectedProduct?.sellingPrice ?? 0}
                onChange={(e) => setCustomPrice(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 font-mono font-semibold text-slate-900 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t(language, 'paymentMethod')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap ${
                    paymentMethod === opt.id
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'credit' && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-amber-950 mb-1.5">
                  {t(language, 'creditType')}
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setCreditMode('full_credit')}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs font-semibold ${
                      creditMode === 'full_credit'
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-amber-200 bg-white text-amber-950'
                    }`}
                  >
                    {t(language, 'fullCredit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditMode('profit_only')}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs font-semibold ${
                      creditMode === 'profit_only'
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-amber-200 bg-white text-amber-950'
                    }`}
                  >
                    {t(language, 'profitOnlyCredit')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder={t(language, 'customerName')}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="min-h-[44px] px-3 rounded-lg border border-amber-300 bg-white text-sm"
                />
                <input
                  type="tel"
                  placeholder={t(language, 'customerPhone')}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="min-h-[44px] px-3 rounded-lg border border-amber-300 bg-white text-sm"
                />
              </div>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">{t(language, 'autoTotal')}</span>
            <span className="text-xl font-mono font-bold text-slate-900 tabular-nums">
              {formatTzs(autoTotal)}
            </span>
          </div>

          <button
            type="submit"
            disabled={isReadOnly || !selectedProduct}
            className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
          >
            {t(language, 'completeSale')}
          </button>
        </form>

        {/* Recent Sales List */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 mb-3">{t(language, 'recentSales')}</h3>
          <div className="divide-y divide-slate-100">
            {branchSales.slice(0, 10).map((sale) => (
              <div key={sale.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {sale.quantity}× {sale.productName}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {sale.paymentMethod.replace('_', ' ').toUpperCase()}
                    {' · '}
                    {sale.userName}
                    {' · '}
                    {new Date(sale.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {!sale.synced && ` · ${t(language, 'pendingSync')}`}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                    {formatTzs(sale.total)}
                  </div>
                  <div className="text-xs font-mono text-emerald-700 tabular-nums">
                    +{formatTzs(sale.profit)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

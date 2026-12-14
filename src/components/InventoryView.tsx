import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Layers,
  Package,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { t } from '../i18n';
import { computeTurnoverRate, formatTzs, getTurnoverTier } from '../seedData';
import { AppState, Product, ProductCategory } from '../types';

interface InventoryViewProps {
  state: AppState;
  isReadOnly: boolean;
  isOwner: boolean;
  initialSubTab?: 'list' | 'add' | 'audit' | 'bundle';
  onSaveProduct: (payload: {
    id?: string;
    branchId: string;
    name: string;
    category: ProductCategory;
    buyingPrice: number;
    sellingPrice: number;
    quantity: number;
    lowStockThreshold: number;
    isQuickSale: boolean;
  }) => void;
  onDeleteProduct: (productId: string) => void;
  onRunStockAudit: (productId: string, actualCount: number) => {
    theftAlert: boolean;
    expectedStock: number;
    missingUnits: number;
  };
  onCreateBundle: (payload: {
    branchId: string;
    name: string;
    productIds: string[];
    bundlePrice: number;
  }) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  state,
  isReadOnly,
  isOwner,
  initialSubTab = 'list',
  onSaveProduct,
  onDeleteProduct,
  onRunStockAudit,
  onCreateBundle,
}) => {
  const { language, activeBranchId } = state;
  const [subTab, setSubTab] = useState<'list' | 'add' | 'audit' | 'bundle'>(initialSubTab);

  const branchProducts =
    activeBranchId === 'all'
      ? state.products
      : state.products.filter((p) => p.branchId === activeBranchId);

  const defaultBranchId =
    activeBranchId === 'all' ? state.branches[0]?.id ?? 'branch-kariakoo' : activeBranchId;

  // Product Form state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [branchId, setBranchId] = useState<string>(defaultBranchId);
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<ProductCategory>('groceries');
  const [buyingPrice, setBuyingPrice] = useState<string>('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [lowStockThreshold, setLowStockThreshold] = useState<string>('10');
  const [isQuickSale, setIsQuickSale] = useState<boolean>(true);

  // Audit Form state
  const [auditProductId, setAuditProductId] = useState<string>(branchProducts[0]?.id ?? '');
  const [actualCount, setActualCount] = useState<string>('');
  const [auditResult, setAuditResult] = useState<{
    theftAlert: boolean;
    expectedStock: number;
    missingUnits: number;
  } | null>(null);

  // Bundle Form state
  const [bundleName, setBundleName] = useState<string>('');
  const [bundlePrice, setBundlePrice] = useState<string>('');
  const [selectedBundleProducts, setSelectedBundleProducts] = useState<string[]>([]);

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setBranchId(p.branchId);
    setName(p.name);
    setCategory(p.category);
    setBuyingPrice(String(p.buyingPrice));
    setSellingPrice(String(p.sellingPrice));
    setQuantity(String(p.quantity));
    setLowStockThreshold(String(p.lowStockThreshold));
    setIsQuickSale(p.isQuickSale);
    setSubTab('add');
  };

  const resetProductForm = () => {
    setEditingId(undefined);
    setName('');
    setBuyingPrice('');
    setSellingPrice('');
    setQuantity('');
    setLowStockThreshold('10');
    setIsQuickSale(true);
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !name.trim()) return;
    onSaveProduct({
      id: editingId,
      branchId,
      name: name.trim(),
      category,
      buyingPrice: Number(buyingPrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      quantity: Number(quantity) || 0,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      isQuickSale,
    });
    resetProductForm();
    setSubTab('list');
  };

  const handleAuditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !auditProductId) return;
    const res = onRunStockAudit(auditProductId, Math.max(0, Number(actualCount) || 0));
    setAuditResult(res);
  };

  const handleBundleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !bundleName.trim() || selectedBundleProducts.length < 2) return;
    onCreateBundle({
      branchId: defaultBranchId,
      name: bundleName.trim(),
      productIds: selectedBundleProducts,
      bundlePrice: Number(bundlePrice) || 0,
    });
    setBundleName('');
    setBundlePrice('');
    setSelectedBundleProducts([]);
    setSubTab('list');
  };

  const toggleBundleProduct = (id: string) => {
    setSelectedBundleProducts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const normalBundleTotal = selectedBundleProducts.reduce((sum, id) => {
    const p = state.products.find((item) => item.id === id);
    return sum + (p?.sellingPrice ?? 0);
  }, 0);

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('list')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            subTab === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'inventoryTitle')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('add')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            subTab === 'add' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'addStockBtn')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            subTab === 'audit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'stockAuditBtn')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bundle')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            subTab === 'bundle' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'bundleBuilder')}
        </button>
      </div>

      {subTab === 'list' && (
        <section className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {branchProducts.map((prod) => {
            const rate = computeTurnoverRate(prod);
            const tier = getTurnoverTier(prod);
            const isLowStock = prod.quantity <= prod.lowStockThreshold;
            const margin = prod.sellingPrice - prod.buyingPrice;
            const branchName = state.branches.find((b) => b.id === prod.branchId)?.name ?? '';

            return (
              <div
                key={prod.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-900">{prod.name}</span>
                    {isLowStock && (
                      <span className="text-xs font-semibold text-rose-700">
                        · {t(language, 'lowStockBadge')}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{branchName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {t(language, 'buyingPrice').split(' ')[0]}: {formatTzs(prod.buyingPrice)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {t(language, 'sellingPrice').split(' ')[0]}: {formatTzs(prod.sellingPrice)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {t(language, 'marginLabel')}: {formatTzs(margin)}
                    </span>
                  </div>

                  <div className="text-xs font-medium flex items-center gap-2">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-sm ${
                        tier === 'high'
                          ? 'bg-emerald-600'
                          : tier === 'low'
                            ? 'bg-rose-600'
                            : 'bg-amber-500'
                      }`}
                    />
                    <span
                      className={
                        tier === 'high'
                          ? 'text-emerald-800'
                          : tier === 'low'
                            ? 'text-rose-800'
                            : 'text-amber-800'
                      }
                    >
                      {tier === 'high'
                        ? t(language, 'highTurnover')
                        : tier === 'low'
                          ? t(language, 'lowTurnover')
                          : t(language, 'normalTurnover')}
                      {' · '}
                      <span className="font-mono tabular-nums">{rate}x</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-right">
                    <div
                      className={`text-lg font-mono font-bold tabular-nums ${
                        isLowStock ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {prod.quantity}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {language === 'en' ? 'in stock' : 'stoo'}
                    </div>
                  </div>

                  {!isReadOnly && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(prod)}
                        aria-label="Edit product"
                        className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(prod.id)}
                          aria-label="Delete product"
                          className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 hover:bg-rose-50 flex items-center justify-center text-rose-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {subTab === 'add' && (
        <form
          onSubmit={handleProductSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 max-w-2xl space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-700" />
            {t(language, 'addProductForm')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'productName')}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'category')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="drinks">Drinks / Vinywaji</option>
                <option value="groceries">Groceries / Vyakula</option>
                <option value="clothing">Clothing / Nguo</option>
                <option value="wholesale">Wholesale / Jumla</option>
                <option value="other">Other / Mengineyo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'buyingPrice')}
              </label>
              <input
                type="number"
                required
                min={0}
                value={buyingPrice}
                onChange={(e) => setBuyingPrice(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'sellingPrice')}
              </label>
              <input
                type="number"
                required
                min={0}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'stockQty')}
              </label>
              <input
                type="number"
                required
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'lowStockLimit')}
              </label>
              <input
                type="number"
                min={1}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'branchesTitle').split(' ')[0]}
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {state.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer py-1">
            <input
              type="checkbox"
              checked={isQuickSale}
              onChange={(e) => setIsQuickSale(e.target.checked)}
              className="w-5 h-5 rounded accent-emerald-700"
            />
            <span>{t(language, 'quickSaleTitle')}</span>
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isReadOnly}
              className="min-h-[48px] px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-sm"
            >
              {editingId ? t(language, 'updateProduct') : t(language, 'saveProduct')}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetProductForm();
                  setSubTab('list');
                }}
                className="min-h-[48px] px-5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm"
              >
                {t(language, 'cancelEdit')}
              </button>
            )}
          </div>
        </form>
      )}

      {subTab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={handleAuditSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-700" />
              {t(language, 'theftAuditTitle')}
            </h2>
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
              {t(language, 'theftFormulaDesc')}
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'selectProduct')}
              </label>
              <select
                value={auditProductId}
                onChange={(e) => {
                  setAuditProductId(e.target.value);
                  setAuditResult(null);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {branchProducts.map((p) => {
                  const expected = p.openingStock + p.purchases - p.soldUnits;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} ({t(language, 'expectedLabel')}: {expected})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'actualStockCount')}
              </label>
              <input
                type="number"
                required
                min={0}
                value={actualCount}
                onChange={(e) => setActualCount(e.target.value)}
                disabled={isReadOnly}
                placeholder="e.g. 15"
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 font-mono text-base font-bold tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={isReadOnly}
              className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-sm"
            >
              {t(language, 'runStockAudit')}
            </button>

            {auditResult && (
              <div
                className={`rounded-xl p-4 border text-sm flex items-start gap-2.5 ${
                  auditResult.theftAlert
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {auditResult.theftAlert ? (
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">
                    {auditResult.theftAlert
                      ? t(language, 'possibleTheft')
                      : t(language, 'stockMatches')}
                  </div>
                  <div className="text-xs mt-1 font-mono tabular-nums">
                    {t(language, 'expectedLabel')}: {auditResult.expectedStock} ·{' '}
                    {t(language, 'missingLabel')}: {auditResult.missingUnits}
                  </div>
                </div>
              </div>
            )}
          </form>

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              {language === 'en' ? 'Recent Stock Audits' : 'Ukaguzi wa Stoo Uliofanyika'}
            </h3>
            <div className="divide-y divide-slate-100">
              {state.stockAudits.slice(0, 8).map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {a.productName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {a.auditedBy} · {t(language, 'expectedLabel')} {a.expectedStock} vs{' '}
                      {t(language, 'actualLabel')} {a.actualStock}
                    </div>
                  </div>
                  <div
                    className={`text-xs font-semibold shrink-0 ${
                      a.theftAlert ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {a.theftAlert
                      ? `-${a.missingUnits} (${formatTzs(a.lossValue)})`
                      : 'OK'}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {subTab === 'bundle' && (
        <form
          onSubmit={handleBundleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 max-w-2xl space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-700" />
            {t(language, 'bundleBuilder')}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t(language, 'bundleName')}
            </label>
            <input
              type="text"
              required
              value={bundleName}
              onChange={(e) => setBundleName(e.target.value)}
              disabled={isReadOnly}
              placeholder="e.g. Kitenge + Soap Combo"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              {t(language, 'selectProductsForBundle')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {branchProducts.map((p) => {
                const picked = selectedBundleProducts.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleBundleProduct(p.id)}
                    className={`min-h-[46px] p-3 rounded-xl border text-left text-xs flex items-center justify-between ${
                      picked
                        ? 'border-emerald-700 bg-emerald-50 font-semibold text-emerald-950'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="truncate mr-2">{p.name}</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {formatTzs(p.sellingPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="text-xs text-slate-500">
                {language === 'en' ? 'Normal Combined Price' : 'Bei ya Kawaida Pamoja'}
              </div>
              <div className="text-base font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {formatTzs(normalBundleTotal)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'bundlePrice')}
              </label>
              <input
                type="number"
                required
                min={1}
                value={bundlePrice}
                onChange={(e) => setBundlePrice(e.target.value)}
                disabled={isReadOnly}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isReadOnly || selectedBundleProducts.length < 2}
            className="min-h-[48px] px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-sm"
          >
            {t(language, 'createBundle')}
          </button>
        </form>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Globe,
  Home,
  Lock,
  Menu,
  Package,
  RefreshCw,
  ShoppingBag,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AuthLockScreen } from './components/AuthLockScreen';
import { DashboardView, MainTab } from './components/DashboardView';
import { FinanceReportsView } from './components/FinanceReportsView';
import { InventoryView } from './components/InventoryView';
import { MoreAdminView } from './components/MoreAdminView';
import { PosSalesView } from './components/PosSalesView';
import { t } from './i18n';
import { loadLocalState, saveLocalState, syncStateWithServer } from './store';
import {
  AppState,
  ExpenseType,
  PaymentMethod,
  ProductBundle,
  ProductCategory,
  StaffPermission,
  SubscriptionPlan,
} from './types';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subSection, setSubSection] = useState<string | undefined>(undefined);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Background auto-sync when online and pending actions exist
  useEffect(() => {
    if (!state.isOffline && state.pendingActions.length > 0 && !isSyncing) {
      setIsSyncing(true);
      syncStateWithServer(state).then((res) => {
        setIsSyncing(false);
        if (res.ok && res.lastSyncedAt) {
          setState((prev) => ({
            ...prev,
            lastSyncedAt: res.lastSyncedAt ?? prev.lastSyncedAt,
            pendingActions: [],
            sales: prev.sales.map((s) => ({ ...s, synced: true })),
            expenses: prev.expenses.map((e) => ({ ...e, synced: true })),
          }));
        }
      });
    }
  }, [state.isOffline, state.pendingActions.length, isSyncing]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;
  const isOwner = currentUser?.role === 'owner';
  const isReadOnly =
    state.subscription.expired || currentUser?.permission === 'read_only';

  const toggleLanguage = () => {
    setState((prev) => ({
      ...prev,
      language: prev.language === 'en' ? 'sw' : 'en',
    }));
  };

  const handleManualSync = async () => {
    if (state.isOffline || isSyncing) return;
    setIsSyncing(true);
    const res = await syncStateWithServer(state);
    setIsSyncing(false);
    if (res.ok && res.lastSyncedAt) {
      setState((prev) => ({
        ...prev,
        lastSyncedAt: res.lastSyncedAt ?? prev.lastSyncedAt,
        pendingActions: [],
        sales: prev.sales.map((s) => ({ ...s, synced: true })),
        expenses: prev.expenses.map((e) => ({ ...e, synced: true })),
      }));
    }
  };

  const handleNavigate = (tab: MainTab, section?: string) => {
    setActiveTab(tab);
    setSubSection(section);
  };

  if (!currentUser) {
    return (
      <AuthLockScreen
        language={state.language}
        users={state.users}
        isOffline={state.isOffline}
        onToggleLanguage={toggleLanguage}
        onAuthenticate={(userId) => {
          const user = state.users.find((u) => u.id === userId);
          setState((prev) => ({
            ...prev,
            currentUserId: userId,
            auditLogs: [
              {
                id: makeId('log'),
                branchId: user?.branchId ?? prev.branches[0]?.id ?? 'branch-kariakoo',
                actionType: 'login',
                detailsEn: `${user?.name ?? 'User'} unlocked POS`,
                detailsSw: `${user?.name ?? 'Mtumiaji'} amefungua mfumo`,
                userId,
                userName: user?.name ?? 'User',
                timestamp: new Date().toISOString(),
              },
              ...prev.auditLogs,
            ],
          }));
        }}
      />
    );
  }

  const handleRecordSale = (payload: {
    productId: string;
    quantity: number;
    sellingPrice: number;
    paymentMethod: PaymentMethod;
    creditMode?: 'full_credit' | 'profit_only';
    customerName?: string;
    customerPhone?: string;
    bundleId?: string;
  }) => {
    if (isReadOnly) {
      return { ok: false, error: t(state.language, 'readOnlyExpired') };
    }
    const product = state.products.find((p) => p.id === payload.productId);
    if (!product) return { ok: false, error: 'Product not found' };
    if (product.quantity < payload.quantity) {
      return { ok: false, error: t(state.language, 'insufficientStock') };
    }

    const total = payload.sellingPrice * payload.quantity;
    const cost = product.buyingPrice * payload.quantity;
    const profit = total - cost;
    const nowIso = new Date().toISOString();
    const saleId = makeId('sale');

    setState((prev) => {
      const nextProducts = prev.products.map((p) =>
        p.id === product.id
          ? {
              ...p,
              quantity: p.quantity - payload.quantity,
              soldUnits: p.soldUnits + payload.quantity,
              lastSoldAt: nowIso,
              updatedAt: nowIso,
            }
          : p
      );

      let nextCustomers = [...prev.customers];
      let customerId: string | undefined;
      if (payload.paymentMethod === 'credit' && payload.customerName) {
        const creditAmount =
          payload.creditMode === 'profit_only' ? Math.max(0, profit) : total;
        const existingCust = nextCustomers.find(
          (c) => c.name.toLowerCase() === payload.customerName?.toLowerCase()
        );
        const due = new Date();
        due.setDate(due.getDate() + 15); // 15-day rule vs 30-day supplier term
        const dueStr = due.toISOString().split('T')[0];

        if (existingCust) {
          customerId = existingCust.id;
          nextCustomers = nextCustomers.map((c) =>
            c.id === existingCust.id
              ? {
                  ...c,
                  totalOwed: c.totalOwed + creditAmount,
                  dueDate: dueStr,
                  creditMode: payload.creditMode ?? c.creditMode,
                }
              : c
          );
        } else {
          customerId = makeId('cust');
          nextCustomers.unshift({
            id: customerId,
            branchId: product.branchId,
            name: payload.customerName,
            phone: payload.customerPhone || '07XX XXX XXX',
            totalOwed: creditAmount,
            paidOnTimeCount: 1,
            lateCount: 0,
            dueDate: dueStr,
            creditMode: payload.creditMode ?? 'full_credit',
          });
        }
      }

      return {
        ...prev,
        products: nextProducts,
        customers: nextCustomers,
        sales: [
          {
            id: saleId,
            branchId: product.branchId,
            productId: product.id,
            productName: product.name,
            bundleId: payload.bundleId,
            quantity: payload.quantity,
            buyingPrice: product.buyingPrice,
            sellingPrice: payload.sellingPrice,
            total,
            profit,
            paymentMethod: payload.paymentMethod,
            creditMode: payload.creditMode,
            customerId,
            customerName: payload.customerName,
            userId: currentUser.id,
            userName: currentUser.name,
            timestamp: nowIso,
            synced: !prev.isOffline,
          },
          ...prev.sales,
        ],
        auditLogs: [
          {
            id: makeId('log'),
            branchId: product.branchId,
            actionType: 'sale',
            detailsEn: `Sold ${payload.quantity}x ${product.name} (${total.toLocaleString()} TZS)`,
            detailsSw: `Imeuzwa ${payload.quantity}x ${product.name} (${total.toLocaleString()} TZS)`,
            userId: currentUser.id,
            userName: currentUser.name,
            timestamp: nowIso,
          },
          ...prev.auditLogs,
        ],
        pendingActions: prev.isOffline
          ? [...prev.pendingActions, { id: saleId, kind: 'sale', timestamp: nowIso }]
          : prev.pendingActions,
      };
    });

    return { ok: true };
  };

  const handleRecordBundleSale = (bundle: ProductBundle, paymentMethod: PaymentMethod) => {
    if (isReadOnly) return { ok: false, error: t(state.language, 'readOnlyExpired') };
    const bundleProducts = bundle.productIds
      .map((id) => state.products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (bundleProducts.some((p) => p.quantity < 1)) {
      return { ok: false, error: t(state.language, 'insufficientStock') };
    }

    const totalCost = bundleProducts.reduce((sum, p) => sum + p.buyingPrice, 0);
    const nowIso = new Date().toISOString();
    const saleId = makeId('sale');

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        bundle.productIds.includes(p.id)
          ? {
              ...p,
              quantity: p.quantity - 1,
              soldUnits: p.soldUnits + 1,
              lastSoldAt: nowIso,
              updatedAt: nowIso,
            }
          : p
      ),
      sales: [
        {
          id: saleId,
          branchId: bundle.branchId,
          productId: bundle.productIds[0] ?? 'bundle',
          productName: `[Bundle] ${bundle.name}`,
          bundleId: bundle.id,
          quantity: 1,
          buyingPrice: totalCost,
          sellingPrice: bundle.bundlePrice,
          total: bundle.bundlePrice,
          profit: bundle.bundlePrice - totalCost,
          paymentMethod,
          userId: currentUser.id,
          userName: currentUser.name,
          timestamp: nowIso,
          synced: !prev.isOffline,
        },
        ...prev.sales,
      ],
      auditLogs: [
        {
          id: makeId('log'),
          branchId: bundle.branchId,
          actionType: 'sale',
          detailsEn: `Sold bundle ${bundle.name} (${bundle.bundlePrice.toLocaleString()} TZS)`,
          detailsSw: `Imeuzwa kifurushi ${bundle.name} (${bundle.bundlePrice.toLocaleString()} TZS)`,
          userId: currentUser.id,
          userName: currentUser.name,
          timestamp: nowIso,
        },
        ...prev.auditLogs,
      ],
      pendingActions: prev.isOffline
        ? [...prev.pendingActions, { id: saleId, kind: 'bundle_sale', timestamp: nowIso }]
        : prev.pendingActions,
    }));

    return { ok: true };
  };

  const handleSaveProduct = (payload: {
    id?: string;
    branchId: string;
    name: string;
    category: ProductCategory;
    buyingPrice: number;
    sellingPrice: number;
    quantity: number;
    lowStockThreshold: number;
    isQuickSale: boolean;
  }) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const existing = payload.id ? prev.products.find((p) => p.id === payload.id) : undefined;
      let nextAlerts = prev.alerts;

      if (existing && payload.quantity < existing.quantity) {
        nextAlerts = [
          {
            id: makeId('alert'),
            branchId: payload.branchId,
            severity: 'high',
            type: 'unrecorded_stock_drop',
            messageEn: `Suspicious manual stock reduction on ${payload.name} (${existing.quantity} → ${payload.quantity}) without sale by ${currentUser.name}.`,
            messageSw: `Kupungua kwa stoo bila mauzo kwenye ${payload.name} (${existing.quantity} → ${payload.quantity}) na ${currentUser.name}.`,
            timestamp: nowIso,
            resolved: false,
          },
          ...nextAlerts,
        ];
      }

      const nextProducts = existing
        ? prev.products.map((p) =>
            p.id === existing.id
              ? {
                  ...p,
                  ...payload,
                  purchases:
                    payload.quantity > existing.quantity
                      ? p.purchases + (payload.quantity - existing.quantity)
                      : p.purchases,
                  updatedAt: nowIso,
                }
              : p
          )
        : [
            {
              id: makeId('prod'),
              branchId: payload.branchId,
              name: payload.name,
              category: payload.category,
              buyingPrice: payload.buyingPrice,
              sellingPrice: payload.sellingPrice,
              openingStock: payload.quantity,
              purchases: 0,
              quantity: payload.quantity,
              soldUnits: 0,
              lowStockThreshold: payload.lowStockThreshold,
              isQuickSale: payload.isQuickSale,
              lastSoldAt: nowIso,
              updatedAt: nowIso,
            },
            ...prev.products,
          ];

      return {
        ...prev,
        products: nextProducts,
        alerts: nextAlerts,
        auditLogs: [
          {
            id: makeId('log'),
            branchId: payload.branchId,
            actionType: 'stock_edit',
            detailsEn: `${existing ? 'Updated' : 'Added'} product ${payload.name} (Qty: ${payload.quantity})`,
            detailsSw: `${existing ? 'Imesasishwa' : 'Imeongezwa'} bidhaa ${payload.name} (Idadi: ${payload.quantity})`,
            userId: currentUser.id,
            userName: currentUser.name,
            timestamp: nowIso,
          },
          ...prev.auditLogs,
        ],
        pendingActions: prev.isOffline
          ? [...prev.pendingActions, { id: makeId('sync'), kind: 'product', timestamp: nowIso }]
          : prev.pendingActions,
      };
    });
  };

  const handleDeleteProduct = (productId: string) => {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod || !isOwner) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
      auditLogs: [
        {
          id: makeId('log'),
          branchId: prod.branchId,
          actionType: 'deletion',
          detailsEn: `Deleted product ${prod.name}`,
          detailsSw: `Imefutwa bidhaa ${prod.name}`,
          userId: currentUser.id,
          userName: currentUser.name,
          timestamp: nowIso,
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const handleRunStockAudit = (productId: string, actualCount: number) => {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return { theftAlert: false, expectedStock: 0, missingUnits: 0 };

    const expectedStock = prod.openingStock + prod.purchases - prod.soldUnits;
    const missingUnits = Math.max(0, expectedStock - actualCount);
    const theftAlert = actualCount < expectedStock;
    const lossValue = missingUnits * prod.buyingPrice;
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, quantity: actualCount, updatedAt: nowIso } : p
      ),
      stockAudits: [
        {
          id: makeId('audit'),
          branchId: prod.branchId,
          productId: prod.id,
          productName: prod.name,
          expectedStock,
          actualStock: actualCount,
          missingUnits,
          lossValue,
          theftAlert,
          auditedBy: currentUser.name,
          timestamp: nowIso,
        },
        ...prev.stockAudits,
      ],
      alerts: theftAlert
        ? [
            {
              id: makeId('alert'),
              branchId: prod.branchId,
              severity: 'high',
              type: 'theft_mismatch',
              messageEn: `Possible Theft on ${prod.name}: Expected ${expectedStock}, counted ${actualCount} (${missingUnits} missing · ${lossValue.toLocaleString()} TZS loss).`,
              messageSw: `Wizi Unashukiwa kwenye ${prod.name}: Tarajiwa ${expectedStock}, halisi ${actualCount} (upungufu ${missingUnits} · hasara ${lossValue.toLocaleString()} TZS).`,
              timestamp: nowIso,
              resolved: false,
            },
            ...prev.alerts,
          ]
        : prev.alerts,
      auditLogs: [
        {
          id: makeId('log'),
          branchId: prod.branchId,
          actionType: 'audit',
          detailsEn: `Stock audit on ${prod.name}: Expected ${expectedStock}, Actual ${actualCount}`,
          detailsSw: `Ukaguzi wa ${prod.name}: Tarajiwa ${expectedStock}, Halisi ${actualCount}`,
          userId: currentUser.id,
          userName: currentUser.name,
          timestamp: nowIso,
        },
        ...prev.auditLogs,
      ],
    }));

    return { theftAlert, expectedStock, missingUnits };
  };

  const handleCreateBundle = (payload: {
    branchId: string;
    name: string;
    productIds: string[];
    bundlePrice: number;
  }) => {
    const normalTotal = payload.productIds.reduce((sum, id) => {
      const p = state.products.find((item) => item.id === id);
      return sum + (p?.sellingPrice ?? 0);
    }, 0);
    setState((prev) => ({
      ...prev,
      bundles: [
        {
          id: makeId('bundle'),
          branchId: payload.branchId,
          name: payload.name,
          productIds: payload.productIds,
          normalTotal,
          bundlePrice: payload.bundlePrice,
          active: true,
        },
        ...prev.bundles,
      ],
    }));
  };

  const handleAddExpense = (payload: {
    branchId: string;
    type: ExpenseType;
    amount: number;
    description: string;
  }) => {
    const nowIso = new Date().toISOString();
    const isPersonalDrawing = payload.type === 'personal_drawing';
    const expId = makeId('exp');

    setState((prev) => ({
      ...prev,
      expenses: [
        {
          id: expId,
          branchId: payload.branchId,
          type: payload.type,
          isPersonalDrawing,
          description: payload.description,
          amount: payload.amount,
          date: nowIso.split('T')[0],
          userId: currentUser.id,
          userName: currentUser.name,
          synced: !prev.isOffline,
        },
        ...prev.expenses,
      ],
      alerts: isPersonalDrawing
        ? [
            {
              id: makeId('alert'),
              branchId: payload.branchId,
              severity: 'medium',
              type: 'personal_drawings',
              messageEn: `Personal drawing recorded (${payload.amount.toLocaleString()} TZS). Keep business capital protected.`,
              messageSw: `Matumizi binafsi yamerekodiwa (${payload.amount.toLocaleString()} TZS). Linda mtaji wa biashara.`,
              timestamp: nowIso,
              resolved: false,
            },
            ...prev.alerts,
          ]
        : prev.alerts,
      auditLogs: [
        {
          id: makeId('log'),
          branchId: payload.branchId,
          actionType: 'expense',
          detailsEn: `Recorded ${isPersonalDrawing ? 'Personal Drawing' : payload.type}: ${payload.amount.toLocaleString()} TZS`,
          detailsSw: `Matumizi (${payload.description}): ${payload.amount.toLocaleString()} TZS`,
          userId: currentUser.id,
          userName: currentUser.name,
          timestamp: nowIso,
        },
        ...prev.auditLogs,
      ],
      pendingActions: prev.isOffline
        ? [...prev.pendingActions, { id: expId, kind: 'expense', timestamp: nowIso }]
        : prev.pendingActions,
    }));
  };

  const navItems: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t(state.language, 'navHome'), icon: <Home className="w-5 h-5" /> },
    { id: 'sell', label: t(state.language, 'navSell'), icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'stock', label: t(state.language, 'navStock'), icon: <Package className="w-5 h-5" /> },
    { id: 'finance', label: t(state.language, 'navFinance'), icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'more', label: t(state.language, 'navMore'), icon: <Menu className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 p-4 justify-between z-30">
        <div>
          <div className="px-2 py-2 mb-6">
            <div className="text-lg font-extrabold text-slate-900 tracking-tight">
              {t(state.language, 'appName')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{t(state.language, 'tagline')}</div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          <div className="px-2">
            <div className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</div>
            <div className="text-xs text-slate-500 truncate">
              {currentUser.role.toUpperCase()} · {currentUser.permission.replace('_', ' ')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, currentUserId: null }))}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{t(state.language, 'logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Compact Sticky Top Bar (<56px for mobile 15% cap) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="lg:hidden font-extrabold text-sm text-slate-900 whitespace-nowrap shrink-0">
              DukaSmart
            </span>
            <select
              aria-label="Active Branch"
              value={state.activeBranchId}
              onChange={(e) =>
                setState((prev) => ({ ...prev, activeBranchId: e.target.value }))
              }
              className="min-h-[38px] max-w-[160px] sm:max-w-xs px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 truncate"
            >
              <option value="all">{t(state.language, 'allBranches')}</option>
              {state.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, isOffline: !prev.isOffline }))
              }
              className={`min-h-[38px] px-2.5 sm:px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                state.isOffline
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {state.isOffline ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span className="hidden sm:inline">
                {state.isOffline ? t(state.language, 'offlineMode') : t(state.language, 'online')}
              </span>
              {state.pendingActions.length > 0 && (
                <span className="font-mono">({state.pendingActions.length})</span>
              )}
            </button>

            {!state.isOffline && (
              <button
                type="button"
                onClick={handleManualSync}
                aria-label={t(state.language, 'syncNow')}
                className="min-h-[38px] min-w-[38px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">{t(state.language, 'syncNow')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[38px] px-2.5 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-900 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-700" />
              <span>{state.language === 'en' ? 'ENG' : 'SW'}</span>
            </button>

            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, currentUserId: null }))}
              aria-label={t(state.language, 'logout')}
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Read-Only Subscription Expiry or Staff Permission Banner */}
        {isReadOnly && (
          <div className="bg-rose-700 text-white px-4 py-2.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>
              {state.subscription.expired
                ? t(state.language, 'readOnlyExpired')
                : t(state.language, 'readOnlyStaff')}
            </span>
            {state.subscription.expired && (
              <button
                type="button"
                onClick={() => handleNavigate('more', 'subscription')}
                className="px-3 py-1.5 rounded-lg bg-white text-rose-900 font-bold text-xs"
              >
                {t(state.language, 'renewNow')}
              </button>
            )}
          </div>
        )}

        {/* Scrollable Content Area */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {activeTab === 'home' && (
            <DashboardView state={state} onNavigate={handleNavigate} />
          )}

          {activeTab === 'sell' && (
            <PosSalesView
              state={state}
              isReadOnly={isReadOnly}
              onRecordSale={handleRecordSale}
              onRecordBundleSale={handleRecordBundleSale}
            />
          )}

          {activeTab === 'stock' && (
            <InventoryView
              state={state}
              isReadOnly={isReadOnly}
              isOwner={isOwner}
              initialSubTab={
                subSection === 'add' || subSection === 'audit' || subSection === 'bundle'
                  ? subSection
                  : 'list'
              }
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onRunStockAudit={handleRunStockAudit}
              onCreateBundle={handleCreateBundle}
            />
          )}

          {activeTab === 'finance' && (
            <FinanceReportsView
              state={state}
              isReadOnly={isReadOnly}
              initialSubTab={
                subSection === 'credits' || subSection === 'statements'
                  ? subSection
                  : 'expenses'
              }
              onAddExpense={handleAddExpense}
              onRecordCustomerPayment={(customerId, amount) => {
                const nowIso = new Date().toISOString();
                setState((prev) => ({
                  ...prev,
                  customers: prev.customers.map((c) => {
                    if (c.id !== customerId) return c;
                    const nextOwed = Math.max(0, c.totalOwed - amount);
                    const onTime = new Date() <= new Date(c.dueDate);
                    return {
                      ...c,
                      totalOwed: nextOwed,
                      paidOnTimeCount: onTime ? c.paidOnTimeCount + 1 : c.paidOnTimeCount,
                      lateCount: onTime ? c.lateCount : c.lateCount + 1,
                      lastPaymentAt: nowIso,
                    };
                  }),
                }));
              }}
              onAddSupplierPayable={(payload) => {
                const due = new Date();
                due.setDate(due.getDate() + payload.termDays);
                setState((prev) => ({
                  ...prev,
                  suppliers: [
                    {
                      id: makeId('sup'),
                      branchId: payload.branchId,
                      supplierName: payload.supplierName,
                      phone: payload.phone,
                      amountOwed: payload.amountOwed,
                      dueDate: due.toISOString().split('T')[0],
                      termDays: payload.termDays,
                      status: 'unpaid',
                    },
                    ...prev.suppliers,
                  ],
                }));
              }}
              onMarkSupplierPaid={(supplierId) => {
                setState((prev) => ({
                  ...prev,
                  suppliers: prev.suppliers.map((s) =>
                    s.id === supplierId ? { ...s, status: 'paid' } : s
                  ),
                }));
              }}
            />
          )}

          {activeTab === 'more' && (
            <MoreAdminView
              state={state}
              isOwner={isOwner}
              initialSubTab={
                subSection === 'subscription' ||
                subSection === 'branches' ||
                subSection === 'feedback' ||
                subSection === 'code'
                  ? subSection
                  : 'fraud'
              }
              onResolveAlert={(alertId) => {
                setState((prev) => ({
                  ...prev,
                  alerts: prev.alerts.map((a) =>
                    a.id === alertId ? { ...a, resolved: true } : a
                  ),
                }));
              }}
              onSimulateTrialExpiry={(expired) => {
                setState((prev) => ({
                  ...prev,
                  subscription: {
                    ...prev.subscription,
                    expired,
                    trialDaysLeft: expired ? 0 : 7,
                  },
                }));
              }}
              onPaySubscription={(payload: {
                plan: SubscriptionPlan;
                method: 'mpesa' | 'airtel_money' | 'tigo_pesa';
                phone: string;
              }) => {
                const nextExp = new Date();
                nextExp.setDate(nextExp.getDate() + 30);
                setState((prev) => ({
                  ...prev,
                  subscription: {
                    plan: payload.plan,
                    trialDaysLeft: 30,
                    expired: false,
                    expiresAt: nextExp.toISOString().split('T')[0],
                    lastPaymentMethod: payload.method,
                    lastPaymentPhone: payload.phone,
                  },
                }));
              }}
              onAddBranch={(payload) => {
                setState((prev) => ({
                  ...prev,
                  branches: [
                    ...prev.branches,
                    {
                      id: makeId('branch'),
                      name: payload.name,
                      location: payload.location,
                      managerName: payload.managerName,
                    },
                  ],
                }));
              }}
              onAddStaff={(payload) => {
                setState((prev) => ({
                  ...prev,
                  users: [
                    ...prev.users,
                    {
                      id: makeId('user'),
                      name: payload.name,
                      username: payload.name.toLowerCase().replace(/\s+/g, '_'),
                      pin: payload.pin,
                      role: 'staff',
                      permission: payload.permission,
                      branchId: payload.branchId,
                    },
                  ],
                }));
              }}
              onSubmitFeedback={(payload) => {
                const branchId =
                  state.activeBranchId === 'all'
                    ? state.branches[0]?.id ?? 'branch-kariakoo'
                    : state.activeBranchId;
                setState((prev) => ({
                  ...prev,
                  feedbacks: [
                    {
                      id: makeId('fb'),
                      branchId,
                      customerName: payload.customerName,
                      rating: payload.rating,
                      comment: payload.comment,
                      timestamp: new Date().toISOString(),
                    },
                    ...prev.feedbacks,
                  ],
                }));
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (60px height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe">
        <div className="grid grid-cols-5 h-[60px] items-center">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-emerald-700 font-bold' : 'text-slate-500 font-medium'
                }`}
              >
                {item.icon}
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

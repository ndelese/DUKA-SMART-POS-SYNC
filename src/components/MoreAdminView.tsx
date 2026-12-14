import React, { useEffect, useState } from 'react';
import {
  Building,
  CheckCircle2,
  Code2,
  CreditCard,
  Download,
  MessageSquarePlus,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { t } from '../i18n';
import { AppState, StaffPermission, SubscriptionPlan } from '../types';

interface MoreAdminViewProps {
  state: AppState;
  isOwner: boolean;
  initialSubTab?: 'fraud' | 'subscription' | 'branches' | 'feedback' | 'code';
  onResolveAlert: (alertId: string) => void;
  onSimulateTrialExpiry: (expired: boolean) => void;
  onPaySubscription: (payload: {
    plan: SubscriptionPlan;
    method: 'mpesa' | 'airtel_money' | 'tigo_pesa';
    phone: string;
  }) => void;
  onAddBranch: (payload: { name: string; location: string; managerName: string }) => void;
  onAddStaff: (payload: {
    name: string;
    pin: string;
    permission: StaffPermission;
    branchId: string;
  }) => void;
  onSubmitFeedback: (payload: { customerName: string; rating: number; comment: string }) => void;
}

export const MoreAdminView: React.FC<MoreAdminViewProps> = ({
  state,
  isOwner,
  initialSubTab = 'fraud',
  onResolveAlert,
  onSimulateTrialExpiry,
  onPaySubscription,
  onAddBranch,
  onAddStaff,
  onSubmitFeedback,
}) => {
  const { language, activeBranchId } = state;
  const [subTab, setSubTab] = useState<'fraud' | 'subscription' | 'branches' | 'feedback' | 'code'>(
    initialSubTab
  );

  // Mobile Money Form state
  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'pro'>('pro');
  const [mmProvider, setMmProvider] = useState<'mpesa' | 'airtel_money' | 'tigo_pesa'>('mpesa');
  const [mmPhone, setMmPhone] = useState<string>('0754 000 111');
  const [payMsg, setPayMsg] = useState<string>('');

  // Branch Form state
  const [bName, setBName] = useState<string>('');
  const [bLocation, setBLocation] = useState<string>('');
  const [bManager, setBManager] = useState<string>('');

  // Staff Form state
  const [sName, setSName] = useState<string>('');
  const [sPin, setSPin] = useState<string>('');
  const [sPerm, setSPerm] = useState<StaffPermission>('insert_only');
  const [sBranch, setSBranch] = useState<string>(state.branches[0]?.id ?? '');

  // Feedback Form state
  const [fbName, setFbName] = useState<string>('');
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbComment, setFbComment] = useState<string>('');

  // Mobile Source Files viewer
  const [sourceFiles, setSourceFiles] = useState<Array<{ path: string; content: string }>>([]);
  const [selectedFilePath, setSelectedFilePath] = useState<string>('');

  useEffect(() => {
    if (subTab === 'code' && sourceFiles.length === 0) {
      fetch('/api/mobile-source')
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.files)) {
            setSourceFiles(data.files);
            if (data.files[0]) setSelectedFilePath(data.files[0].path);
          }
        })
        .catch(() => {
          // ignore if offline
        });
    }
  }, [subTab, sourceFiles.length]);

  const branchAlerts =
    activeBranchId === 'all'
      ? state.alerts
      : state.alerts.filter((a) => a.branchId === activeBranchId);

  const branchLogs =
    activeBranchId === 'all'
      ? state.auditLogs
      : state.auditLogs.filter((l) => l.branchId === activeBranchId);

  const selectedSourceFile = sourceFiles.find((f) => f.path === selectedFilePath);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('fraud')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'fraud' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'suspiciousAlertsTitle').split(' ')[0]} & Audit
        </button>
        <button
          type="button"
          onClick={() => setSubTab('subscription')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'subscription' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'subscriptionTitle').split('&')[0]}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('branches')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'branches' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {language === 'en' ? 'Branches & Staff' : 'Matawi & Wafanyakazi'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('feedback')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'feedback' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          {t(language, 'feedbackTitle').split(' ')[0]}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('code')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            subTab === 'code' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          RN + PHP + MySQL
        </button>
      </div>

      {subTab === 'fraud' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-700" />
              {t(language, 'suspiciousAlertsTitle')}
            </h2>

            <div className="divide-y divide-slate-100">
              {branchAlerts.map((alert) => (
                <div key={alert.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        alert.resolved ? 'text-slate-400 line-through' : 'text-rose-900'
                      }`}
                    >
                      {language === 'sw' ? alert.messageSw : alert.messageEn}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {alert.severity.toUpperCase()} · {new Date(alert.timestamp).toLocaleString()}
                    </div>
                  </div>
                  {!alert.resolved && isOwner && (
                    <button
                      type="button"
                      onClick={() => onResolveAlert(alert.id)}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {t(language, 'resolveAlert')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              {t(language, 'auditLogTitle')}
            </h2>
            <div className="divide-y divide-slate-100">
              {branchLogs.slice(0, 14).map((log) => (
                <div key={log.id} className="py-2.5 text-xs">
                  <div className="font-semibold text-slate-900">
                    {language === 'sw' ? log.detailsSw : log.detailsEn}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {log.actionType.toUpperCase()} · {log.userName} ·{' '}
                    {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {subTab === 'subscription' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {t(language, 'subscriptionTitle')}
              </h2>
              <span className="text-xs font-semibold text-emerald-700">
                {state.subscription.expired
                  ? 'EXPIRED'
                  : `${t(language, 'trialBanner')} (${state.subscription.trialDaysLeft}d)`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedPlan('basic')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedPlan === 'basic'
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="font-bold text-sm text-slate-900">{t(language, 'basicPlan')}</div>
                <div className="font-mono text-sm font-bold text-emerald-700 mt-1">
                  {t(language, 'basicPrice')}
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Sales · Basic stock · Daily reports only
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPlan('pro')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedPlan === 'pro'
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="font-bold text-sm text-slate-900">{t(language, 'proPlan')}</div>
                <div className="font-mono text-sm font-bold text-emerald-700 mt-1">
                  {t(language, 'proPrice')}
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  All reports · Fraud detection · Expenses · Backup · Multi-user
                </p>
              </button>
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={() => onSimulateTrialExpiry(!state.subscription.expired)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800"
              >
                {state.subscription.expired
                  ? language === 'en'
                    ? 'Restore Trial Access'
                    : 'Rejesha Majaribio'
                  : t(language, 'simulateExpiry')}
              </button>
            )}
          </section>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onPaySubscription({ plan: selectedPlan, method: mmProvider, phone: mmPhone });
              setPayMsg(
                language === 'en'
                  ? `Payment confirmed via ${mmProvider.replace('_', ' ').toUpperCase()}. Plan active.`
                  : `Malipo yamethibitishwa kwa ${mmProvider.replace('_', ' ').toUpperCase()}.`
              );
            }}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-700" />
              {t(language, 'payWithMobileMoney')}
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'mpesa', label: 'M-Pesa' },
                  { id: 'airtel_money', label: 'Airtel Money' },
                  { id: 'tigo_pesa', label: 'Tigo Pesa' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setMmProvider(p.id)}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                    mmProvider === p.id
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'mobileMoneyNumber')}
              </label>
              <input
                type="tel"
                required
                value={mmPhone}
                onChange={(e) => setMmPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm"
            >
              {t(language, 'payNow')} ({selectedPlan === 'pro' ? '30,000 TZS' : '20,000 TZS'})
            </button>

            {payMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{payMsg}</span>
              </div>
            )}
          </form>
        </div>
      )}

      {subTab === 'branches' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Branches */}
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Building className="w-4 h-4 text-emerald-700" />
                {t(language, 'branchesTitle')}
              </h2>
              <div className="divide-y divide-slate-100">
                {state.branches.map((b) => {
                  const branchTotal = state.sales
                    .filter((s) => s.branchId === b.id)
                    .reduce((sum, s) => sum + s.total, 0);
                  return (
                    <div key={b.id} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{b.name}</div>
                        <div className="text-xs text-slate-500">
                          {b.location} · {b.managerName}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                        {branchTotal.toLocaleString()} TZS
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {isOwner && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bName.trim()) return;
                  onAddBranch({
                    name: bName.trim(),
                    location: bLocation.trim() || 'Dar es Salaam',
                    managerName: bManager.trim() || 'Manager',
                  });
                  setBName('');
                  setBLocation('');
                  setBManager('');
                }}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900">{t(language, 'addBranchForm')}</h3>
                <input
                  type="text"
                  required
                  placeholder={t(language, 'branchName')}
                  value={bName}
                  onChange={(e) => setBName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder={t(language, 'branchLocation')}
                    value={bLocation}
                    onChange={(e) => setBLocation(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    placeholder={t(language, 'managerName')}
                    value={bManager}
                    onChange={(e) => setBManager(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  {t(language, 'addBranch')}
                </button>
              </form>
            )}
          </div>

          {/* Staff Accounts */}
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-700" />
                {t(language, 'staffTitle')}
              </h2>
              <div className="divide-y divide-slate-100">
                {state.users.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">
                        {u.role.toUpperCase()} · {u.permission.replace('_', ' ')} · PIN {u.pin}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {isOwner && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!sName.trim() || sPin.length !== 4) return;
                  onAddStaff({
                    name: sName.trim(),
                    pin: sPin,
                    permission: sPerm,
                    branchId: sBranch || state.branches[0]?.id,
                  });
                  setSName('');
                  setSPin('');
                }}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900">{t(language, 'addStaffForm')}</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder={t(language, 'staffName')}
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    required
                    maxLength={4}
                    pattern="\d{4}"
                    placeholder={t(language, 'staffPin')}
                    value={sPin}
                    onChange={(e) => setSPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={sPerm}
                    onChange={(e) => setSPerm(e.target.value as StaffPermission)}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="insert_only">{t(language, 'staffInsertRole')}</option>
                    <option value="read_only">{t(language, 'staffReadRole')}</option>
                  </select>
                  <select
                    value={sBranch}
                    onChange={(e) => setSBranch(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {state.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  {t(language, 'addStaff')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {subTab === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fbComment.trim()) return;
              onSubmitFeedback({
                customerName: fbName.trim() || 'Walk-in Customer',
                rating: fbRating,
                comment: fbComment.trim(),
              });
              setFbName('');
              setFbComment('');
            }}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-emerald-700" />
              {t(language, 'feedbackForm')}
            </h2>

            <input
              type="text"
              placeholder={t(language, 'customerName')}
              value={fbName}
              onChange={(e) => setFbName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(language, 'ratingLabel')}
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setFbRating(num)}
                    className={`min-w-[44px] min-h-[44px] rounded-xl border font-mono font-bold text-sm ${
                      fbRating === num
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              required
              rows={3}
              placeholder={t(language, 'commentLabel')}
              value={fbComment}
              onChange={(e) => setFbComment(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
            />

            <button
              type="submit"
              className="min-h-[48px] px-6 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
            >
              {t(language, 'submitFeedback')}
            </button>
          </form>

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              {t(language, 'feedbackTitle')}
            </h3>
            <div className="divide-y divide-slate-100">
              {state.feedbacks.map((fb) => (
                <div key={fb.id} className="py-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>{fb.customerName}</span>
                    <span className="font-mono text-emerald-700">{fb.rating} / 5</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{fb.comment}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {subTab === 'code' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-700" />
                {t(language, 'mobileCodeTitle')}
              </h2>
              <p className="text-xs text-slate-500 mt-1">{t(language, 'mobileCodeDesc')}</p>
            </div>
            <a
              href="/api/download-mobile-zip"
              download="dukasmart-rn-php-mysql.zip"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {language === 'sw'
                  ? 'Pakua Msimbo Wote (.zip)'
                  : 'Download All Source (.zip)'}
              </span>
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {sourceFiles.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedFilePath(f.path)}
                  className={`w-full px-3 py-2.5 text-left text-xs font-mono truncate ${
                    selectedFilePath === f.path
                      ? 'bg-emerald-50 text-emerald-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {f.path}
                </button>
              ))}
            </div>

            <div className="lg:col-span-2 border border-slate-200 rounded-xl bg-slate-950 text-slate-100 p-4 max-h-[420px] overflow-auto">
              <div className="text-xs font-mono text-emerald-400 mb-2">{selectedFilePath}</div>
              <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap">
                {selectedSourceFile?.content ?? 'Loading source files...'}
              </pre>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

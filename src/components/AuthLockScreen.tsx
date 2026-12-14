import React, { useState } from 'react';
import { Delete, Globe, Lock, ShieldCheck, Store, UserCheck } from 'lucide-react';
import { t } from '../i18n';
import { Language, UserAccount } from '../types';

interface AuthLockScreenProps {
  language: Language;
  users: UserAccount[];
  isOffline: boolean;
  onToggleLanguage: () => void;
  onAuthenticate: (userId: string) => void;
}

export const AuthLockScreen: React.FC<AuthLockScreenProps> = ({
  language,
  users,
  isOffline,
  onToggleLanguage,
  onAuthenticate,
}) => {
  const [selectedUserId, setSelectedUserId] = useState<string>(users[0]?.id ?? '');
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? users[0];

  const handleDigit = (digit: string) => {
    setError('');
    if (pin.length < 4) {
      const next = pin + digit;
      setPin(next);
      if (next.length === 4 && selectedUser) {
        if (next === selectedUser.pin) {
          onAuthenticate(selectedUser.id);
        } else {
          setError(t(language, 'wrongPin'));
          setPin('');
        }
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (pin === selectedUser.pin) {
      onAuthenticate(selectedUser.id);
    } else {
      setError(t(language, 'wrongPin'));
      setPin('');
    }
  };

  const getRoleLabel = (u: UserAccount) => {
    if (u.role === 'owner') return t(language, 'ownerRole');
    if (u.permission === 'read_only') return t(language, 'staffReadRole');
    return t(language, 'staffInsertRole');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">{t(language, 'appName')}</h1>
            <p className="text-xs text-slate-500">{t(language, 'tagline')}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLanguage}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold flex items-center gap-2 hover:bg-slate-100 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
        >
          <Globe className="w-4 h-4 text-emerald-700" />
          <span>{language === 'en' ? 'ENG / SW' : 'SW / ENG'}</span>
        </button>
      </div>

      <div className="max-w-4xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-1">
              {t(language, 'selectAccount')}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {isOffline ? t(language, 'offlineMode') : t(language, 'online')}
              {' · '}
              PIN: 1234 ({t(language, 'ownerRole').split(' ')[0]}), 1111, 2222
            </p>

            <div className="space-y-2.5">
              {users.map((u) => {
                const active = u.id === selectedUserId;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(u.id);
                      setPin('');
                      setError('');
                    }}
                    className={`w-full min-h-[60px] p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                      active
                        ? 'border-emerald-700 bg-emerald-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 truncate">{u.name}</div>
                        <div className="text-xs text-slate-500 truncate">
                          {getRoleLabel(u)} · PIN {u.pin}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              {language === 'en'
                ? 'Local AES/XOR encrypted ledger · Works offline without internet'
                : 'Hifadhi iliyosimbwa ndani ya simu · Inafanya kazi bila intaneti'}
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-700" />
                {t(language, 'enterPin')}
              </span>
              <span className="text-xs text-slate-500 font-medium">{selectedUser?.name}</span>
            </div>

            <div className="grid grid-cols-4 gap-3 mb-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-14 rounded-xl border flex items-center justify-center text-2xl font-mono font-bold ${
                    pin[idx]
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-slate-50 text-slate-300'
                  }`}
                >
                  {pin[idx] ? '•' : '–'}
                </div>
              ))}
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-3">
                {error}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-14 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] text-lg font-mono font-semibold text-slate-900 transition-all"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (selectedUser) onAuthenticate(selectedUser.id);
                }}
                className="h-14 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 px-2 transition-all"
              >
                {language === 'en' ? 'Quick Demo' : 'Jaribu'}
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-14 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] text-lg font-mono font-semibold text-slate-900 transition-all"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="h-14 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] flex items-center justify-center text-slate-700 transition-all"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="mt-5 w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition-colors"
          >
            {t(language, 'signIn')}
          </button>
        </form>
      </div>

      <div className="text-center text-xs text-slate-400">
        DukaSmart POS · Tanzania Shilling (TZS) · Offline-First Architecture
      </div>
    </div>
  );
};

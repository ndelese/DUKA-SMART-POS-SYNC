import { createInitialState } from './seedData';
import { AppState } from './types';

const STORAGE_KEY = 'dukasmart_encrypted_ledger_v1';
const CIPHER_SALT = 'DS_TZ_2026_LOCAL_KEY';

function encryptPayload(plain: string): string {
  try {
    const bytes = new TextEncoder().encode(plain);
    const keyBytes = new TextEncoder().encode(CIPHER_SALT);
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
    }
    let binary = '';
    for (let i = 0; i < out.length; i++) {
      binary += String.fromCharCode(out[i]);
    }
    return btoa(binary);
  } catch {
    return plain;
  }
}

function decryptPayload(encoded: string): string {
  try {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    const keyBytes = new TextEncoder().encode(CIPHER_SALT);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i) ^ keyBytes[i % keyBytes.length];
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return encoded;
  }
}

export function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const decrypted = decryptPayload(raw);
    const parsed = JSON.parse(decrypted) as AppState;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.users)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function saveLocalState(state: AppState): void {
  try {
    const json = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, encryptPayload(json));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export async function syncStateWithServer(state: AppState): Promise<{
  ok: boolean;
  lastSyncedAt?: string;
  conflictStrategy?: string;
  error?: string;
}> {
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientUpdatedAt: Date.now(),
        pendingActions: state.pendingActions,
        state,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      ok: true,
      lastSyncedAt: data.lastSyncedAt,
      conflictStrategy: data.conflictStrategy,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network unavailable',
    };
  }
}

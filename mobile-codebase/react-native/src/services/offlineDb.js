import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'dukasmart_rn_offline_queue_v1';
const PHP_API_BASE = 'https://your-server.example.com/php-backend/api';

export async function saveOfflineSale(saleRecord) {
  const existingRaw = await AsyncStorage.getItem(STORAGE_KEY);
  const queue = existingRaw ? JSON.parse(existingRaw) : { sales: [], expenses: [] };
  queue.sales.unshift(saleRecord);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  return queue;
}

export async function syncPendingWithPhpBackend() {
  const existingRaw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!existingRaw) return { ok: true, syncedSales: 0 };

  const queue = JSON.parse(existingRaw);
  const response = await fetch(`${PHP_API_BASE}/sync.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(queue),
  });

  if (!response.ok) {
    throw new Error('Sync failed');
  }

  const result = await response.json();
  if (result.ok) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ sales: [], expenses: [] }));
  }
  return result;
}

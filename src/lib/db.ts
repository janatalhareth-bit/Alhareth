import { createEmptyDatabase } from '../data/defaults';
import type { BusinessDatabase } from '../types/business';

const DB_NAME = 'jannah_alharith_business_os_v1';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_database';
const FALLBACK_LS_KEY = 'jannah_alharith_db_fallback_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function mergeWithDefaults(raw: Partial<BusinessDatabase> | null | undefined): BusinessDatabase {
  const empty = createEmptyDatabase();
  if (!raw || typeof raw !== 'object') return empty;
  return {
    settings: {
      ...empty.settings,
      ...(raw.settings ?? {}),
      socialLinks: {
        ...empty.settings.socialLinks,
        ...(raw.settings?.socialLinks ?? {}),
      },
    },
    branches: Array.isArray(raw.branches) && raw.branches.length > 0 ? raw.branches : empty.branches,
    products: Array.isArray(raw.products) ? raw.products : [],
    customers: Array.isArray(raw.customers) ? raw.customers : [],
    suppliers: Array.isArray(raw.suppliers) ? raw.suppliers : [],
    quotes: Array.isArray(raw.quotes) ? raw.quotes : [],
    invoices: Array.isArray(raw.invoices) ? raw.invoices : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    debts: Array.isArray(raw.debts) ? raw.debts : [],
    activityLogs: Array.isArray(raw.activityLogs) ? raw.activityLogs : empty.activityLogs,
    videoProjects: Array.isArray(raw.videoProjects) ? raw.videoProjects : [],
    socialAccounts:
      Array.isArray(raw.socialAccounts) && raw.socialAccounts.length > 0
        ? raw.socialAccounts
        : empty.socialAccounts,
    socialPosts: Array.isArray(raw.socialPosts) ? raw.socialPosts : [],
  };
}

export async function loadDatabase(): Promise<BusinessDatabase> {
  try {
    const db = await openDatabase();
    return await new Promise<BusinessDatabase>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => {
        if (getReq.result) {
          resolve(mergeWithDefaults(getReq.result as Partial<BusinessDatabase>));
        } else {
          // Check localStorage fallback if migrating
          try {
            const ls = localStorage.getItem(FALLBACK_LS_KEY);
            if (ls) {
              resolve(mergeWithDefaults(JSON.parse(ls) as Partial<BusinessDatabase>));
              return;
            }
          } catch {
            // ignore
          }
          resolve(createEmptyDatabase());
        }
      };
      getReq.onerror = () => resolve(createEmptyDatabase());
    });
  } catch {
    try {
      const ls = localStorage.getItem(FALLBACK_LS_KEY);
      if (ls) {
        return mergeWithDefaults(JSON.parse(ls) as Partial<BusinessDatabase>);
      }
    } catch {
      // ignore
    }
    return createEmptyDatabase();
  }
}

export async function saveDatabase(data: BusinessDatabase): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(data, STATE_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error ?? new Error('Failed to write IndexedDB'));
    });
  } catch {
    // Fallback to localStorage without large media if IndexedDB fails
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(data));
    } catch {
      // ignore quota failure
    }
  }
}

export function exportBackupJson(data: BusinessDatabase): void {
  const payload = {
    app: 'Jannah Al-Harith Business OS',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jannah-alharith-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackupJson(file: File): Promise<BusinessDatabase> {
  const text = await file.text();
  const parsed = JSON.parse(text) as { data?: Partial<BusinessDatabase> } & Partial<BusinessDatabase>;
  const raw = parsed.data ?? parsed;
  if (!raw || typeof raw !== 'object') {
    throw new Error('ملف النسخة الاحتياطية غير صالح.');
  }
  return mergeWithDefaults(raw);
}

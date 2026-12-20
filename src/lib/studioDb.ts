import { createInitialStudioDatabase, STUDIO_ASSETS } from '../data/studioDefaults';
import type { StudioDatabase } from '../types/studio';

const DB_NAME = 'jannah_ultra_creative_studio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'studio_state';
const KEY = 'main';
const LS_FALLBACK = 'jannah_ultra_studio_fallback_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open error'));
  });
}

function hydrate(raw: Partial<StudioDatabase> | null | undefined): StudioDatabase {
  const base = createInitialStudioDatabase();
  if (!raw || typeof raw !== 'object') return base;
  const mergedSettings = { ...base.settings, ...(raw.settings ?? {}) };
  if (!mergedSettings.logoUrl || mergedSettings.logoUrl === STUDIO_ASSETS.logoLegacy) {
    mergedSettings.logoUrl = STUDIO_ASSETS.logoOfficial;
  }
  return {
    settings: mergedSettings,
    branches: Array.isArray(raw.branches) && raw.branches.length > 0 ? raw.branches : base.branches,
    projects: Array.isArray(raw.projects) && raw.projects.length > 0 ? raw.projects : base.projects,
    activeProjectId:
      typeof raw.activeProjectId === 'string' && raw.projects?.some((p) => p.id === raw.activeProjectId)
        ? raw.activeProjectId
        : (raw.projects?.[0]?.id ?? base.activeProjectId),
    productLibrary:
      Array.isArray(raw.productLibrary) && raw.productLibrary.length > 0
        ? raw.productLibrary
        : base.productLibrary,
    notes: Array.isArray(raw.notes) ? raw.notes : base.notes,
    customers: Array.isArray(raw.customers) ? raw.customers : base.customers,
    trash: Array.isArray(raw.trash) ? raw.trash : [],
    contentPacks: Array.isArray(raw.contentPacks) ? raw.contentPacks : [],
    socialPosts: Array.isArray(raw.socialPosts) ? raw.socialPosts : [],
    quotations: Array.isArray(raw.quotations) ? raw.quotations : [],
    workflows: Array.isArray(raw.workflows) && raw.workflows.length > 0 ? raw.workflows : base.workflows,
    chatHistory: Array.isArray(raw.chatHistory) ? raw.chatHistory : [],
    publishLogs: Array.isArray(raw.publishLogs) ? raw.publishLogs : [],
    customPlugins: Array.isArray(raw.customPlugins) ? raw.customPlugins : [],
  };
}

export async function loadStudioDb(): Promise<StudioDatabase> {
  try {
    const idb = await openDb();
    return await new Promise<StudioDatabase>((resolve) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY);
      req.onsuccess = () => resolve(hydrate(req.result as Partial<StudioDatabase> | undefined));
      req.onerror = () => resolve(createInitialStudioDatabase());
    });
  } catch {
    try {
      const ls = localStorage.getItem(LS_FALLBACK);
      if (ls) return hydrate(JSON.parse(ls) as Partial<StudioDatabase>);
    } catch {
      // ignore
    }
    return createInitialStudioDatabase();
  }
}

export async function saveStudioDb(db: StudioDatabase): Promise<void> {
  try {
    const idb = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(db, KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('IndexedDB write failed'));
    });
  } catch {
    try {
      localStorage.setItem(LS_FALLBACK, JSON.stringify(db));
    } catch {
      // ignore quota
    }
  }
}

export function exportStudioBackup(db: StudioDatabase) {
  const payload = {
    app: 'JANNAH AI CREATIVE STUDIO — ULTRA',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: db,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jannah-ultra-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importStudioBackup(file: File): Promise<StudioDatabase> {
  const text = await file.text();
  const parsed = JSON.parse(text) as { data?: Partial<StudioDatabase> } & Partial<StudioDatabase>;
  return hydrate(parsed.data ?? parsed);
}

export function exportSelectiveBackup(db: StudioDatabase, scope: 'products' | 'quotations' | 'notes' | 'customers') {
  const subset =
    scope === 'products'
      ? { productLibrary: db.productLibrary }
      : scope === 'quotations'
        ? { quotations: db.quotations }
        : scope === 'notes'
          ? { notes: db.notes }
          : { customers: db.customers };
  const payload = {
    app: 'JANNAH AI CREATIVE STUDIO — ULTRA',
    scope,
    exportedAt: new Date().toISOString(),
    data: subset,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jannah-${scope}-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function mergeStudioBackup(current: StudioDatabase, file: File): Promise<StudioDatabase> {
  const text = await file.text();
  const parsed = JSON.parse(text) as { data?: Partial<StudioDatabase> } & Partial<StudioDatabase>;
  const incoming = parsed.data ?? parsed;

  const mergeById = <T extends { id: string }>(baseList: T[], addList?: T[]) => {
    if (!Array.isArray(addList)) return baseList;
    const seen = new Set(baseList.map((i) => i.id));
    const extras = addList.filter((i) => i && typeof i.id === 'string' && !seen.has(i.id));
    return [...extras, ...baseList];
  };

  return {
    ...current,
    productLibrary: mergeById(current.productLibrary, incoming.productLibrary),
    notes: mergeById(current.notes, incoming.notes),
    quotations: mergeById(current.quotations, incoming.quotations),
    customers: mergeById(current.customers, incoming.customers),
    socialPosts: mergeById(current.socialPosts, incoming.socialPosts),
    projects: mergeById(current.projects, incoming.projects),
  };
}

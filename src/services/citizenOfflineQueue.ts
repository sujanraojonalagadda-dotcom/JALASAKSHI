import type { MediaType } from '../types/database';

export interface CitizenQueuedMedia {
  id: string;
  mediaType: MediaType;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  uploaded?: boolean;
}

export interface CitizenDraftRecord {
  id: string;
  citizenId: string;
  villageId: string;
  category: string;
  description: string;
  problemDate: string;
  problemTime: string;
  ward: string;
  habitation: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  mediaItems: CitizenQueuedMedia[];
  status: 'pending_sync' | 'failed';
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

const DB_NAME = 'jalasakhi_citizen_offline';
const DB_VERSION = 1;
const STORE_NAME = 'complaint_drafts';
const FALLBACK_PREFIX = 'jalasakhi_citizen_draft_';

export const MAX_CITIZEN_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB

export function makeCitizenId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('by_citizen', 'citizenId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function saveFallback(draft: CitizenDraftRecord): void {
  try {
    const safe: CitizenDraftRecord = { ...draft, mediaItems: [] };
    window.localStorage.setItem(
      `${FALLBACK_PREFIX}${draft.citizenId}:${draft.id}`,
      JSON.stringify(safe)
    );
  } catch {
    // Ignore quota or restricted iframe errors
  }
}

function listFallback(citizenId: string): CitizenDraftRecord[] {
  const rows: CitizenDraftRecord[] = [];
  try {
    const prefix = `${FALLBACK_PREFIX}${citizenId}:`;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        const raw = window.localStorage.getItem(key);
        if (raw) {
          rows.push(JSON.parse(raw) as CitizenDraftRecord);
        }
      }
    }
  } catch {
    // Ignore parse errors
  }
  return rows;
}

function deleteFallback(citizenId: string, id: string): void {
  try {
    window.localStorage.removeItem(`${FALLBACK_PREFIX}${citizenId}:${id}`);
  } catch {
    // Ignore storage errors
  }
}

export const citizenOfflineQueue = {
  async saveDraft(draft: CitizenDraftRecord): Promise<void> {
    const updated: CitizenDraftRecord = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    const db = await openDb();
    if (!db) {
      saveFallback(updated);
      return;
    }
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(updated);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          saveFallback(updated);
          db.close();
          resolve();
        };
      } catch {
        saveFallback(updated);
        db.close();
        resolve();
      }
    });
  },

  async listDrafts(citizenId: string): Promise<CitizenDraftRecord[]> {
    const db = await openDb();
    if (!db) {
      return listFallback(citizenId).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const index = tx.objectStore(STORE_NAME).index('by_citizen');
        const req = index.getAll(citizenId);
        req.onsuccess = () => {
          const rows = (req.result as CitizenDraftRecord[]) ?? [];
          rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          resolve(rows);
        };
        req.onerror = () => resolve(listFallback(citizenId));
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve(listFallback(citizenId));
      }
    });
  },

  async deleteDraft(citizenId: string, id: string): Promise<void> {
    deleteFallback(citizenId, id);
    const db = await openDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  },
};

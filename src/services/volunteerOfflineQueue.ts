import type { MediaType } from '../types/database';

export type VolunteerDraftStatus =
  | 'draft'
  | 'pending_sync'
  | 'syncing'
  | 'failed'
  | 'synced';

export interface VolunteerQueuedMedia {
  id: string;
  mediaType: MediaType;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  uploaded?: boolean;
  errorMessage?: string | null;
}

export interface VolunteerComplaintDraft {
  id: string; // Local draft ID & idempotency key
  clientComplaintId: string; // Pre-generated UUID used when inserting into public.complaints
  volunteerId: string;
  villageId: string;
  residentName: string;
  residentMobile: string;
  wardHabitation: string;
  landmark: string;
  category: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  locationMode: 'gps' | 'manual' | 'none';
  consentConfirmed: boolean;
  consentConfirmedAt: string | null;
  mediaItems: VolunteerQueuedMedia[];
  status: VolunteerDraftStatus;
  complaintRowCreated: boolean;
  assistanceLinkCreated: boolean;
  serverComplaintId: string | null;
  serverComplaintNumber: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  syncedAt: string | null;
}

const DB_NAME = 'jalasakhi_volunteer_offline';
const DB_VERSION = 1;
const DRAFTS_STORE = 'complaint_drafts';
const FALLBACK_PREFIX = 'jalasakhi_volunteer_draft_';

export const MAX_VOLUNTEER_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB

export function generateUuidV4(): string {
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
        if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
          const store = db.createObjectStore(DRAFTS_STORE, { keyPath: 'id' });
          store.createIndex('by_volunteer', 'volunteerId', { unique: false });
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

function writeFallbackMetadata(draft: VolunteerComplaintDraft): void {
  try {
    // Strip binary blobs for localStorage fallback so quota is never exceeded
    const safeCopy: VolunteerComplaintDraft = {
      ...draft,
      mediaItems: [],
    };
    window.localStorage.setItem(
      `${FALLBACK_PREFIX}${draft.volunteerId}:${draft.id}`,
      JSON.stringify(safeCopy)
    );
  } catch {
    // Ignore restricted iframe storage errors
  }
}

function readFallbackDrafts(volunteerId: string): VolunteerComplaintDraft[] {
  const results: VolunteerComplaintDraft[] = [];
  try {
    const prefix = `${FALLBACK_PREFIX}${volunteerId}:`;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        const raw = window.localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as VolunteerComplaintDraft;
          if (parsed.volunteerId === volunteerId) {
            results.push(parsed);
          }
        }
      }
    }
  } catch {
    // Ignore parse errors
  }
  return results;
}

function deleteFallbackDraft(volunteerId: string, draftId: string): void {
  try {
    window.localStorage.removeItem(`${FALLBACK_PREFIX}${volunteerId}:${draftId}`);
  } catch {
    // Ignore storage errors
  }
}

export function createDraftId(): string {
  return generateUuidV4();
}

export function createSubmissionFingerprint(params: {
  volunteerId: string;
  villageId: string;
  residentName: string;
  category: string;
  description: string;
}): string {
  return [
    params.volunteerId,
    params.villageId,
    params.residentName.trim().toLowerCase(),
    params.category.trim().toLowerCase(),
    params.description.trim().toLowerCase(),
  ].join('|');
}

export const volunteerOfflineQueue = {
  async saveDraft(draft: VolunteerComplaintDraft): Promise<VolunteerComplaintDraft> {
    const updated: VolunteerComplaintDraft = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };

    const db = await openDb();
    if (!db) {
      writeFallbackMetadata(updated);
      return updated;
    }

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readwrite');
        tx.objectStore(DRAFTS_STORE).put(updated);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          writeFallbackMetadata(updated);
          db.close();
          resolve();
        };
      } catch {
        writeFallbackMetadata(updated);
        db.close();
        resolve();
      }
    });

    return updated;
  },

  async getDraft(
    volunteerId: string,
    draftId: string
  ): Promise<VolunteerComplaintDraft | null> {
    const db = await openDb();
    if (!db) {
      const list = readFallbackDrafts(volunteerId);
      return list.find((d) => d.id === draftId) ?? null;
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readonly');
        const req = tx.objectStore(DRAFTS_STORE).get(draftId);
        req.onsuccess = () => {
          const item = req.result as VolunteerComplaintDraft | undefined;
          if (!item || item.volunteerId !== volunteerId) {
            resolve(null);
            return;
          }
          resolve(item);
        };
        req.onerror = () => resolve(null);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve(null);
      }
    });
  },

  async listDraftsForVolunteer(
    volunteerId: string
  ): Promise<VolunteerComplaintDraft[]> {
    const db = await openDb();
    if (!db) {
      const fallback = readFallbackDrafts(volunteerId);
      fallback.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return fallback;
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readonly');
        const index = tx.objectStore(DRAFTS_STORE).index('by_volunteer');
        const req = index.getAll(volunteerId);
        req.onsuccess = () => {
          const rows = (req.result as VolunteerComplaintDraft[]) ?? [];
          rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          resolve(rows);
        };
        req.onerror = () => resolve(readFallbackDrafts(volunteerId));
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve(readFallbackDrafts(volunteerId));
      }
    });
  },

  async deleteDraft(volunteerId: string, draftId: string): Promise<void> {
    deleteFallbackDraft(volunteerId, draftId);
    const db = await openDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readwrite');
        tx.objectStore(DRAFTS_STORE).delete(draftId);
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

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

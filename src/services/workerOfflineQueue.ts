import type { MediaType } from '../types/database';

export type OfflineSyncState = 'pending' | 'syncing' | 'synced' | 'failed';

export type WorkerDraftStage =
  | 'inspection'
  | 'repair'
  | 'materials'
  | 'completion'
  | 'decline';

export interface OfflineRemarkDraft {
  key: string; // `${workerId}:${complaintId}:${stage}`
  workerId: string;
  complaintId: string;
  stage: WorkerDraftStage;
  text: string;
  updatedAt: string;
  syncState: OfflineSyncState;
  errorMessage: string | null;
}

export interface QueuedEvidenceItem {
  id: string;
  workerId: string;
  complaintId: string;
  mediaType: MediaType;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  status: OfflineSyncState;
  errorMessage: string | null;
  createdAt: string;
  syncedAt: string | null;
}

const DB_NAME = 'jalasakhi_worker_offline';
const DB_VERSION = 1;
const DRAFTS_STORE = 'remark_drafts';
const EVIDENCE_STORE = 'evidence_queue';
const FALLBACK_DRAFT_PREFIX = 'jalasakhi_worker_draft_';

export const MAX_EVIDENCE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function makeDraftKey(
  workerId: string,
  complaintId: string,
  stage: WorkerDraftStage
): string {
  return `${workerId}:${complaintId}:${stage}`;
}

function makeQueueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
          const drafts = db.createObjectStore(DRAFTS_STORE, { keyPath: 'key' });
          drafts.createIndex('by_worker', 'workerId', { unique: false });
        }
        if (!db.objectStoreNames.contains(EVIDENCE_STORE)) {
          const evidence = db.createObjectStore(EVIDENCE_STORE, { keyPath: 'id' });
          evidence.createIndex('by_worker', 'workerId', { unique: false });
          evidence.createIndex('by_complaint', 'complaintId', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readFallbackDraft(key: string): OfflineRemarkDraft | null {
  try {
    const raw = window.localStorage.getItem(`${FALLBACK_DRAFT_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineRemarkDraft;
  } catch {
    return null;
  }
}

function writeFallbackDraft(draft: OfflineRemarkDraft): void {
  try {
    window.localStorage.setItem(
      `${FALLBACK_DRAFT_PREFIX}${draft.key}`,
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota or private iframe failures
  }
}

function deleteFallbackDraft(key: string): void {
  try {
    window.localStorage.removeItem(`${FALLBACK_DRAFT_PREFIX}${key}`);
  } catch {
    // Ignore storage errors
  }
}

export const workerOfflineQueue = {
  async saveDraft(params: {
    workerId: string;
    complaintId: string;
    stage: WorkerDraftStage;
    text: string;
    syncState?: OfflineSyncState;
    errorMessage?: string | null;
  }): Promise<OfflineRemarkDraft> {
    const draft: OfflineRemarkDraft = {
      key: makeDraftKey(params.workerId, params.complaintId, params.stage),
      workerId: params.workerId,
      complaintId: params.complaintId,
      stage: params.stage,
      text: params.text,
      updatedAt: new Date().toISOString(),
      syncState: params.syncState ?? 'pending',
      errorMessage: params.errorMessage ?? null,
    };

    const db = await openOfflineDb();
    if (!db) {
      writeFallbackDraft(draft);
      return draft;
    }

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readwrite');
        tx.objectStore(DRAFTS_STORE).put(draft);
        tx.oncomplete = () => resolve();
        tx.onerror = () => {
          writeFallbackDraft(draft);
          resolve();
        };
      } catch {
        writeFallbackDraft(draft);
        resolve();
      } finally {
        db.close();
      }
    });

    return draft;
  },

  async getDraft(
    workerId: string,
    complaintId: string,
    stage: WorkerDraftStage
  ): Promise<OfflineRemarkDraft | null> {
    const key = makeDraftKey(workerId, complaintId, stage);
    const db = await openOfflineDb();
    if (!db) {
      return readFallbackDraft(key);
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readonly');
        const req = tx.objectStore(DRAFTS_STORE).get(key);
        req.onsuccess = () => {
          resolve((req.result as OfflineRemarkDraft | undefined) ?? readFallbackDraft(key));
        };
        req.onerror = () => resolve(readFallbackDraft(key));
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve(readFallbackDraft(key));
      }
    });
  },

  async deleteDraft(
    workerId: string,
    complaintId: string,
    stage: WorkerDraftStage
  ): Promise<void> {
    const key = makeDraftKey(workerId, complaintId, stage);
    deleteFallbackDraft(key);
    const db = await openOfflineDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readwrite');
        tx.objectStore(DRAFTS_STORE).delete(key);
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

  async listDraftsForWorker(workerId: string): Promise<OfflineRemarkDraft[]> {
    const db = await openOfflineDb();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(DRAFTS_STORE, 'readonly');
        const index = tx.objectStore(DRAFTS_STORE).index('by_worker');
        const req = index.getAll(workerId);
        req.onsuccess = () => {
          resolve((req.result as OfflineRemarkDraft[]) ?? []);
        };
        req.onerror = () => resolve([]);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve([]);
      }
    });
  },

  async enqueueEvidence(params: {
    workerId: string;
    complaintId: string;
    mediaType: MediaType;
    file: File;
    status?: OfflineSyncState;
    errorMessage?: string | null;
  }): Promise<QueuedEvidenceItem> {
    const item: QueuedEvidenceItem = {
      id: makeQueueId(),
      workerId: params.workerId,
      complaintId: params.complaintId,
      mediaType: params.mediaType,
      fileName: params.file.name || 'evidence-file',
      mimeType: params.file.type || 'application/octet-stream',
      size: params.file.size,
      blob: params.file,
      status: params.status ?? 'pending',
      errorMessage: params.errorMessage ?? null,
      createdAt: new Date().toISOString(),
      syncedAt: null,
    };

    const db = await openOfflineDb();
    if (!db) {
      return item;
    }

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(EVIDENCE_STORE, 'readwrite');
        tx.objectStore(EVIDENCE_STORE).put(item);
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

    return item;
  },

  async updateEvidenceItem(
    id: string,
    patch: Partial<Pick<QueuedEvidenceItem, 'status' | 'errorMessage' | 'syncedAt'>>
  ): Promise<QueuedEvidenceItem | null> {
    const db = await openOfflineDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(EVIDENCE_STORE, 'readwrite');
        const store = tx.objectStore(EVIDENCE_STORE);
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          const existing = getReq.result as QueuedEvidenceItem | undefined;
          if (!existing) {
            resolve(null);
            return;
          }
          const updated: QueuedEvidenceItem = { ...existing, ...patch };
          store.put(updated);
          resolve(updated);
        };
        getReq.onerror = () => resolve(null);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve(null);
      }
    });
  },

  async removeEvidenceItem(id: string): Promise<void> {
    const db = await openOfflineDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(EVIDENCE_STORE, 'readwrite');
        tx.objectStore(EVIDENCE_STORE).delete(id);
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

  async listEvidenceForWorker(workerId: string): Promise<QueuedEvidenceItem[]> {
    const db = await openOfflineDb();
    if (!db) return [];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(EVIDENCE_STORE, 'readonly');
        const index = tx.objectStore(EVIDENCE_STORE).index('by_worker');
        const req = index.getAll(workerId);
        req.onsuccess = () => {
          const rows = (req.result as QueuedEvidenceItem[]) ?? [];
          rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          resolve(rows);
        };
        req.onerror = () => resolve([]);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
        resolve([]);
      }
    });
  },

  async listEvidenceForComplaint(
    workerId: string,
    complaintId: string
  ): Promise<QueuedEvidenceItem[]> {
    const all = await workerOfflineQueue.listEvidenceForWorker(workerId);
    return all.filter((item) => item.complaintId === complaintId);
  },
};

export function inferMediaTypeFromMime(mimeType: string): MediaType {
  const lower = mimeType.toLowerCase();
  if (lower.startsWith('image/')) return 'IMAGE';
  if (lower.startsWith('video/')) return 'VIDEO';
  if (lower.startsWith('audio/')) return 'AUDIO';
  return 'DOCUMENT';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

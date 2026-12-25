import type { IvrLanguage } from './ivrPrompts.ts';

export type IvrStep =
  | 'WELCOME_LANGUAGE'
  | 'MAIN_MENU'
  | 'CATEGORY'
  | 'VILLAGE'
  | 'WARD'
  | 'VOICE_NOTE'
  | 'CONSENT'
  | 'CONFIRM'
  | 'STATUS_LOOKUP'
  | 'SCHEDULE_VILLAGE'
  | 'SUBMITTED'
  | 'ENDED';

export interface IvrCallSession {
  callId: string;
  callerPhone: string | null;
  language: IvrLanguage;
  step: IvrStep;
  villagePage: number;
  selectedCategoryDigit: string | null;
  selectedCategoryDb: string | null;
  selectedVillageId: string | null;
  selectedVillageName: string | null;
  selectedWardLabel: string | null;
  recordingUrl: string | null;
  voiceNoteText: string | null;
  consentConfirmed: boolean;
  consentConfirmedAt: string | null;
  submittedComplaintId: string | null;
  submittedComplaintNumber: string | null;
  updatedAt: number;
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const sessions = new Map<string, IvrCallSession>();

export function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}

export function getOrCreateSession(
  callId: string,
  callerPhone: string | null
): IvrCallSession {
  cleanupExpiredSessions();
  const existing = sessions.get(callId);
  if (existing) {
    if (!existing.callerPhone && callerPhone) {
      existing.callerPhone = callerPhone;
    }
    existing.updatedAt = Date.now();
    return existing;
  }

  const created: IvrCallSession = {
    callId,
    callerPhone,
    language: 'te',
    step: 'WELCOME_LANGUAGE',
    villagePage: 0,
    selectedCategoryDigit: null,
    selectedCategoryDb: null,
    selectedVillageId: null,
    selectedVillageName: null,
    selectedWardLabel: null,
    recordingUrl: null,
    voiceNoteText: null,
    consentConfirmed: false,
    consentConfirmedAt: null,
    submittedComplaintId: null,
    submittedComplaintNumber: null,
    updatedAt: Date.now(),
  };

  sessions.set(callId, created);
  return created;
}

export function resetComplaintDraft(session: IvrCallSession): void {
  session.villagePage = 0;
  session.selectedCategoryDigit = null;
  session.selectedCategoryDb = null;
  session.selectedVillageId = null;
  session.selectedVillageName = null;
  session.selectedWardLabel = null;
  session.recordingUrl = null;
  session.voiceNoteText = null;
  session.consentConfirmed = false;
  session.consentConfirmedAt = null;
  session.updatedAt = Date.now();
}

export function saveSession(session: IvrCallSession): void {
  session.updatedAt = Date.now();
  sessions.set(session.callId, session);
}

export function deleteSession(callId: string): void {
  sessions.delete(callId);
}

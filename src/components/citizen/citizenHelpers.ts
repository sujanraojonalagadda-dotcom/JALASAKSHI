import type { TranslationDictionary } from '../../config/translations';
import type { StatusTone } from '../../types/app';
import type { ComplaintStatus } from '../../types/database';

export type CitizenCategoryKey =
  | 'NO_WATER_SUPPLY'
  | 'IRREGULAR_WATER_SUPPLY'
  | 'PIPELINE_LEAKAGE'
  | 'DIRTY_WATER'
  | 'DAMAGED_PUBLIC_TAP'
  | 'BOREWELL_PROBLEM'
  | 'LOW_PRESSURE'
  | 'OTHER';

export const CITIZEN_CATEGORY_VALUES: Record<CitizenCategoryKey, string> = {
  NO_WATER_SUPPLY: 'No Water Supply',
  IRREGULAR_WATER_SUPPLY: 'Irregular Water Supply',
  PIPELINE_LEAKAGE: 'Pipeline Leakage',
  DIRTY_WATER: 'Dirty or Discoloured Water',
  DAMAGED_PUBLIC_TAP: 'Damaged Public Tap',
  BOREWELL_PROBLEM: 'Borewell Problem',
  LOW_PRESSURE: 'Low Water Pressure',
  OTHER: 'Other Water Problem',
};

export const CITIZEN_CATEGORY_KEYS: readonly CitizenCategoryKey[] = [
  'NO_WATER_SUPPLY',
  'IRREGULAR_WATER_SUPPLY',
  'PIPELINE_LEAKAGE',
  'DIRTY_WATER',
  'DAMAGED_PUBLIC_TAP',
  'BOREWELL_PROBLEM',
  'LOW_PRESSURE',
  'OTHER',
];

export type CitizenComplaintFilter =
  | 'all'
  | 'pending'
  | 'in-progress'
  | 'resolved';

export function getCitizenFriendlyStatus(
  status: ComplaintStatus,
  t: TranslationDictionary
): string {
  const s = t.citizenPortal.statusLabels;
  switch (status) {
    case 'Submitted':
      return s.submitted;
    case 'Pending Verification':
      return s.pendingVerification;
    case 'Clarification Required':
      return s.clarificationRequired;
    case 'Verified':
      return s.verified;
    case 'Assigned':
      return s.assigned;
    case 'Accepted':
      return s.accepted;
    case 'Inspection Started':
      return s.inspectionStarted;
    case 'Repair In Progress':
      return s.repairInProgress;
    case 'Waiting for Materials':
      return s.waitingForMaterials;
    case 'Completion Submitted':
      return s.completionSubmitted;
    case 'Rework Required':
      return s.reworkRequired;
    case 'Resolved':
      return s.resolved;
    case 'Rejected':
      return s.rejected;
    case 'Duplicate Linked':
      return s.duplicateLinked;
    default:
      return status;
  }
}

export function getCitizenStatusTone(status: ComplaintStatus): StatusTone {
  switch (status) {
    case 'Submitted':
    case 'Pending Verification':
    case 'Clarification Required':
      return 'pending';
    case 'Verified':
    case 'Assigned':
    case 'Accepted':
      return 'assigned';
    case 'Inspection Started':
    case 'Repair In Progress':
    case 'Waiting for Materials':
    case 'Completion Submitted':
    case 'Rework Required':
      return 'in-progress';
    case 'Resolved':
      return 'resolved';
    case 'Rejected':
      return 'error';
    case 'Duplicate Linked':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function matchesCitizenFilter(
  status: ComplaintStatus,
  filter: CitizenComplaintFilter
): boolean {
  if (filter === 'all') return true;
  if (filter === 'resolved') return status === 'Resolved';
  if (filter === 'pending') {
    return (
      status === 'Submitted' ||
      status === 'Pending Verification' ||
      status === 'Clarification Required'
    );
  }
  return (
    status !== 'Resolved' &&
    status !== 'Rejected' &&
    status !== 'Duplicate Linked' &&
    status !== 'Submitted' &&
    status !== 'Pending Verification' &&
    status !== 'Clarification Required'
  );
}

/**
 * Maps any complaint status onto the 7 citizen-friendly progress stages
 * (0..6) plus an optional exception notice key.
 */
export function getProgressStageIndex(status: ComplaintStatus): number {
  switch (status) {
    case 'Submitted':
      return 1; // Submitted complete, awaiting verification active
    case 'Pending Verification':
    case 'Clarification Required':
      return 1;
    case 'Verified':
      return 2;
    case 'Assigned':
    case 'Accepted':
      return 3;
    case 'Inspection Started':
    case 'Repair In Progress':
    case 'Waiting for Materials':
    case 'Rework Required':
      return 4;
    case 'Completion Submitted':
      return 5;
    case 'Resolved':
      return 6;
    case 'Rejected':
    case 'Duplicate Linked':
      return 1;
    default:
      return 0;
  }
}

export function getExceptionKey(
  status: ComplaintStatus
): 'clarification' | 'rejected' | 'duplicate' | 'waitingMaterials' | 'rework' | null {
  switch (status) {
    case 'Clarification Required':
      return 'clarification';
    case 'Rejected':
      return 'rejected';
    case 'Duplicate Linked':
      return 'duplicate';
    case 'Waiting for Materials':
      return 'waitingMaterials';
    case 'Rework Required':
      return 'rework';
    default:
      return null;
  }
}

export function buildOsmViewUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=17/${lat.toFixed(6)}/${lng.toFixed(6)}`;
}

export function buildOsmEmbedUrl(lat: number, lng: number): string {
  const delta = 0.004;
  const bbox = [
    Math.max(-180, lng - delta).toFixed(6),
    Math.max(-90, lat - delta).toFixed(6),
    Math.min(180, lng + delta).toFixed(6),
    Math.min(90, lat + delta).toFixed(6),
  ].join('%2C');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
}

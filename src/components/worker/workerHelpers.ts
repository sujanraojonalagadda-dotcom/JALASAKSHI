import type { StatusTone } from '../../types/app';
import type { AssignmentStatus, ComplaintStatus } from '../../types/database';
import type { WorkerTaskRecord } from '../../services/workerPortalService';

export type WorkerTaskFilter =
  | 'all'
  | 'new'
  | 'accepted'
  | 'inspection'
  | 'repair'
  | 'waiting'
  | 'submitted';

export function getAssignmentStatusTone(status: AssignmentStatus): StatusTone {
  switch (status) {
    case 'ASSIGNED':
      return 'pending';
    case 'ACCEPTED':
      return 'in-progress';
    case 'COMPLETED_SUBMITTED':
      return 'resolved';
    case 'DECLINED':
      return 'error';
    case 'CANCELLED':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function getAssignmentStatusText(status: AssignmentStatus): string {
  switch (status) {
    case 'ASSIGNED':
      return 'New Assignment';
    case 'ACCEPTED':
      return 'Accepted';
    case 'COMPLETED_SUBMITTED':
      return 'Completion Submitted';
    case 'DECLINED':
      return 'Declined';
    case 'CANCELLED':
      return 'Reassigned';
    default:
      return status;
  }
}

export function matchesWorkerTaskFilter(
  record: WorkerTaskRecord,
  filter: WorkerTaskFilter
): boolean {
  const { assignment, complaint } = record;
  if (filter === 'all') return true;
  if (filter === 'new') {
    return assignment.assignment_status === 'ASSIGNED';
  }
  if (filter === 'submitted') {
    return (
      assignment.assignment_status === 'COMPLETED_SUBMITTED' ||
      complaint?.status === 'Completion Submitted'
    );
  }
  if (assignment.assignment_status !== 'ACCEPTED') {
    return false;
  }
  const cStatus: ComplaintStatus | null = complaint?.status ?? null;
  if (filter === 'accepted') {
    return !cStatus || cStatus === 'Accepted' || cStatus === 'Assigned';
  }
  if (filter === 'inspection') {
    return cStatus === 'Inspection Started';
  }
  if (filter === 'repair') {
    return cStatus === 'Repair In Progress' || cStatus === 'Rework Required';
  }
  if (filter === 'waiting') {
    return cStatus === 'Waiting for Materials';
  }
  return true;
}

export function buildOsmDirectionsUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/directions?to=${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
}

export function buildOsmViewUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lng.toFixed(6)}#map=17/${lat.toFixed(6)}/${lng.toFixed(6)}`;
}

import type { StatusTone } from '../../types/app';
import type {
  ComplaintPriority,
  ComplaintStatus,
} from '../../types/database';

export function getComplaintStatusTone(status: ComplaintStatus): StatusTone {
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

export function getPriorityTone(priority: ComplaintPriority): StatusTone {
  switch (priority) {
    case 'CRITICAL':
      return 'error';
    case 'HIGH':
      return 'pending';
    case 'MEDIUM':
      return 'info';
    case 'LOW':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatTimeOnly(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatCurrentDate(): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

/**
 * Formats Postgres TIME strings (HH:MM:SS or HH:MM) into readable 12-hour time.
 */
export function formatSqlTime(timeValue: string | null | undefined): string {
  if (!timeValue) return '—';
  const parts = timeValue.split(':');
  if (parts.length < 2) return timeValue;
  const hourNum = Number(parts[0]);
  const minuteNum = Number(parts[1]);
  if (Number.isNaN(hourNum) || Number.isNaN(minuteNum)) return timeValue;

  const period = hourNum >= 12 ? 'PM' : 'AM';
  const displayHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
  const displayMinute = String(minuteNum).padStart(2, '0');
  return `${displayHour}:${displayMinute} ${period}`;
}

export function formatChartDateLabel(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

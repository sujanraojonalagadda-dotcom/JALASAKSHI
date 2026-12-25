import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintRow,
  ComplaintStatus,
  ComplaintStatusHistoryRow,
  ProfileRow,
  ServiceResult,
  VillageRow,
  WorkerAssignmentRow,
} from '../types/database';

export type DateRangePreset = '7d' | '30d' | '3m' | '6m' | '12m' | 'custom';

export interface AnalyticsFilterState {
  preset: DateRangePreset;
  customFrom: string; // YYYY-MM-DD
  customTo: string; // YYYY-MM-DD
  district: string;
  mandal: string;
  villageId: string;
  villageSearch: string;
}

export interface AnalyticsRawDataset {
  villages: VillageRow[];
  complaints: ComplaintRow[];
  statusHistory: ComplaintStatusHistoryRow[];
  assignments: WorkerAssignmentRow[];
  workers: Pick<
    ProfileRow,
    'id' | 'full_name' | 'village_id' | 'account_status' | 'role'
  >[];
  fetchedAt: string;
}

export interface AnalyticsSummary {
  totalComplaints: number;
  pendingVerification: number;
  verifiedComplaints: number;
  assignedComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  rejectedComplaints: number;
  averageResolutionHours: number | null;
  resolvedWithTimestampCount: number;
}

export interface TimeSeriesPoint {
  key: string; // YYYY-MM-DD or YYYY-MM
  label: string;
  received: number;
  resolved: number;
}

export interface StatusDistributionItem {
  status: ComplaintStatus;
  count: number;
  percentage: number;
}

export interface CategoryAnalyticsItem {
  category: string;
  total: number;
  percentage: number;
  resolved: number;
  pending: number;
  inProgress: number;
  rejected: number;
}

export interface VillageAnalyticsItem {
  villageId: string;
  villageName: string;
  mandal: string;
  district: string;
  state: string;
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  averageResolutionHours: number | null;
  categories: CategoryAnalyticsItem[];
}

export interface WorkerPerformanceItem {
  workerId: string;
  workerName: string;
  accountStatus: string;
  villageName: string | null;
  totalAssignments: number;
  acceptedAssignments: number;
  declinedAssignments: number;
  completionSubmitted: number;
  resolvedComplaints: number;
  averageResolutionHours: number | null;
}

export interface ComputedAnalytics {
  summary: AnalyticsSummary;
  filteredComplaints: ComplaintRow[];
  timeSeries: TimeSeriesPoint[];
  monthlySeries: TimeSeriesPoint[];
  statusDistribution: StatusDistributionItem[];
  categoryAnalytics: CategoryAnalyticsItem[];
  villageAnalytics: VillageAnalyticsItem[];
  workerPerformance: WorkerPerformanceItem[];
  pendingVsResolved: {
    pending: number;
    inProgress: number;
    resolved: number;
    otherClosed: number;
  };
  dateBounds: { startMs: number; endMs: number };
  districts: string[];
  mandals: string[];
  resolvedAtByComplaint: Map<string, string>;
}

const PENDING_VERIFICATION_STATUSES = new Set<ComplaintStatus>([
  'Submitted',
  'Pending Verification',
  'Clarification Required',
]);

const ASSIGNED_STATUSES = new Set<ComplaintStatus>(['Assigned', 'Accepted']);

const IN_PROGRESS_STATUSES = new Set<ComplaintStatus>([
  'Inspection Started',
  'Repair In Progress',
  'Waiting for Materials',
  'Completion Submitted',
  'Rework Required',
]);

export function formatDurationHours(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours) || hours < 0) return '—';
  const totalMinutes = Math.round(hours * 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const totalHours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (totalHours < 24) {
    return mins > 0 ? `${totalHours}h ${mins}m` : `${totalHours}h`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function resolveDateBounds(filter: AnalyticsFilterState): {
  startMs: number;
  endMs: number;
} {
  const now = new Date();
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();

  if (filter.preset === 'custom') {
    const startDate = filter.customFrom
      ? new Date(`${filter.customFrom}T00:00:00`)
      : new Date(endOfToday - 29 * 86_400_000);
    const endDate = filter.customTo
      ? new Date(`${filter.customTo}T23:59:59.999`)
      : new Date(endOfToday);
    const s = Number.isNaN(startDate.getTime())
      ? endOfToday - 29 * 86_400_000
      : startDate.getTime();
    const e = Number.isNaN(endDate.getTime()) ? endOfToday : endDate.getTime();
    return s <= e ? { startMs: s, endMs: e } : { startMs: e, endMs: s };
  }

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  switch (filter.preset) {
    case '7d':
      start.setDate(start.getDate() - 6);
      break;
    case '30d':
      start.setDate(start.getDate() - 29);
      break;
    case '3m':
      start.setMonth(start.getMonth() - 3);
      break;
    case '6m':
      start.setMonth(start.getMonth() - 6);
      break;
    case '12m':
      start.setMonth(start.getMonth() - 12);
      break;
    default:
      start.setDate(start.getDate() - 29);
      break;
  }

  return { startMs: start.getTime(), endMs: endOfToday };
}

function toDayKey(dateMs: number): string {
  const d = new Date(dateMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toMonthKey(dateMs: number): string {
  const d = new Date(dateMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatDayShort(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(dt);
}

function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, 1);
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: '2-digit',
  }).format(dt);
}

function buildCategoryBreakdown(
  complaints: ComplaintRow[]
): CategoryAnalyticsItem[] {
  const totalCount = complaints.length;
  const buckets = new Map<
    string,
    { total: number; resolved: number; pending: number; inProgress: number; rejected: number }
  >();

  for (const c of complaints) {
    const key = c.complaint_category?.trim() || 'Other';
    const b = buckets.get(key) ?? {
      total: 0,
      resolved: 0,
      pending: 0,
      inProgress: 0,
      rejected: 0,
    };
    b.total += 1;
    if (c.status === 'Resolved') b.resolved += 1;
    else if (c.status === 'Rejected') b.rejected += 1;
    else if (PENDING_VERIFICATION_STATUSES.has(c.status)) b.pending += 1;
    else if (
      ASSIGNED_STATUSES.has(c.status) ||
      IN_PROGRESS_STATUSES.has(c.status) ||
      c.status === 'Verified'
    ) {
      b.inProgress += 1;
    }
    buckets.set(key, b);
  }

  return Array.from(buckets.entries())
    .map(([category, b]) => ({
      category,
      total: b.total,
      percentage: totalCount > 0 ? Math.round((b.total / totalCount) * 1000) / 10 : 0,
      resolved: b.resolved,
      pending: b.pending,
      inProgress: b.inProgress,
      rejected: b.rejected,
    }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

function computeAvgResolutionHours(
  complaints: ComplaintRow[],
  resolvedAtByComplaint: Map<string, string>
): { avg: number | null; count: number } {
  let sumHours = 0;
  let count = 0;

  for (const c of complaints) {
    if (c.status !== 'Resolved') continue;
    const resolvedIso = resolvedAtByComplaint.get(c.id);
    if (!resolvedIso) continue;
    const startMs = new Date(c.submitted_at).getTime();
    const endMs = new Date(resolvedIso).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
      continue;
    }
    sumHours += (endMs - startMs) / 3_600_000;
    count += 1;
  }

  return {
    avg: count > 0 ? Math.round((sumHours / count) * 10) / 10 : null,
    count,
  };
}

export function computeAnalytics(
  dataset: AnalyticsRawDataset,
  filter: AnalyticsFilterState
): ComputedAnalytics {
  const dateBounds = resolveDateBounds(filter);
  const villagesById = new Map(dataset.villages.map((v) => [v.id, v]));

  const districts = Array.from(
    new Set(dataset.villages.map((v) => v.district).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const mandals = Array.from(
    new Set(
      dataset.villages
        .filter((v) => !filter.district || v.district === filter.district)
        .map((v) => v.mandal)
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  // Earliest real 'Resolved' timestamp per complaint from complaint_status_history
  const resolvedAtByComplaint = new Map<string, string>();
  const sortedHistory = [...dataset.statusHistory].sort((a, b) =>
    a.changed_at.localeCompare(b.changed_at)
  );
  for (const h of sortedHistory) {
    if (h.new_status === 'Resolved' && !resolvedAtByComplaint.has(h.complaint_id)) {
      resolvedAtByComplaint.set(h.complaint_id, h.changed_at);
    }
  }

  const allowedVillageIds = new Set(
    dataset.villages
      .filter((v) => {
        if (filter.district && v.district !== filter.district) return false;
        if (filter.mandal && v.mandal !== filter.mandal) return false;
        if (filter.villageId && v.id !== filter.villageId) return false;
        return true;
      })
      .map((v) => v.id)
  );

  const hasGeoFilter = Boolean(filter.district || filter.mandal || filter.villageId);

  const filteredComplaints = dataset.complaints.filter((c) => {
    if (hasGeoFilter && !allowedVillageIds.has(c.village_id)) return false;
    const ms = new Date(c.submitted_at).getTime();
    if (!Number.isFinite(ms)) return false;
    return ms >= dateBounds.startMs && ms <= dateBounds.endMs;
  });

  // Summary counts
  let pendingVerification = 0;
  let verifiedComplaints = 0;
  let assignedComplaints = 0;
  let inProgressComplaints = 0;
  let resolvedComplaints = 0;
  let rejectedComplaints = 0;
  let otherClosed = 0;

  const statusCounts = new Map<ComplaintStatus, number>();

  for (const c of filteredComplaints) {
    statusCounts.set(c.status, (statusCounts.get(c.status) ?? 0) + 1);
    if (PENDING_VERIFICATION_STATUSES.has(c.status)) pendingVerification += 1;
    else if (c.status === 'Verified') verifiedComplaints += 1;
    else if (ASSIGNED_STATUSES.has(c.status)) assignedComplaints += 1;
    else if (IN_PROGRESS_STATUSES.has(c.status)) inProgressComplaints += 1;
    else if (c.status === 'Resolved') resolvedComplaints += 1;
    else if (c.status === 'Rejected') rejectedComplaints += 1;
    else otherClosed += 1;
  }

  const avgRes = computeAvgResolutionHours(filteredComplaints, resolvedAtByComplaint);

  // Time series (daily when <= 45 days, else weekly/monthly buckets inside range)
  const spanDays = Math.max(
    1,
    Math.ceil((dateBounds.endMs - dateBounds.startMs) / 86_400_000)
  );
  const useMonthlyForPrimary = spanDays > 95;

  const primaryBuckets = new Map<string, { received: number; resolved: number }>();
  if (useMonthlyForPrimary) {
    const cursor = new Date(dateBounds.startMs);
    cursor.setDate(1);
    const endDate = new Date(dateBounds.endMs);
    while (cursor <= endDate) {
      primaryBuckets.set(toMonthKey(cursor.getTime()), { received: 0, resolved: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    const stepDays = spanDays <= 35 ? 1 : 3;
    let tMs = dateBounds.startMs;
    while (tMs <= dateBounds.endMs) {
      primaryBuckets.set(toDayKey(tMs), { received: 0, resolved: 0 });
      tMs += stepDays * 86_400_000;
    }
    if (!primaryBuckets.has(toDayKey(dateBounds.endMs))) {
      primaryBuckets.set(toDayKey(dateBounds.endMs), { received: 0, resolved: 0 });
    }
  }

  const findNearestDayBucket = (key: string): string => {
    if (primaryBuckets.has(key)) return key;
    let chosen = '';
    for (const k of primaryBuckets.keys()) {
      if (k <= key) chosen = k;
    }
    return chosen || Array.from(primaryBuckets.keys())[0] || key;
  };

  for (const c of filteredComplaints) {
    const ms = new Date(c.submitted_at).getTime();
    const key = useMonthlyForPrimary
      ? toMonthKey(ms)
      : findNearestDayBucket(toDayKey(ms));
    const b = primaryBuckets.get(key);
    if (b) b.received += 1;
  }

  // Resolved events within date range for matching villages
  for (const c of dataset.complaints) {
    if (hasGeoFilter && !allowedVillageIds.has(c.village_id)) continue;
    if (c.status !== 'Resolved') continue;
    const resolvedIso = resolvedAtByComplaint.get(c.id);
    if (!resolvedIso) continue;
    const ms = new Date(resolvedIso).getTime();
    if (!Number.isFinite(ms) || ms < dateBounds.startMs || ms > dateBounds.endMs) {
      continue;
    }
    const key = useMonthlyForPrimary
      ? toMonthKey(ms)
      : findNearestDayBucket(toDayKey(ms));
    const b = primaryBuckets.get(key);
    if (b) b.resolved += 1;
  }

  const timeSeries: TimeSeriesPoint[] = Array.from(primaryBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({
      key,
      label: useMonthlyForPrimary ? formatMonthShort(key) : formatDayShort(key),
      received: v.received,
      resolved: v.resolved,
    }));

  // Monthly complaint trends across the last 6–12 months (strictly within selected range)
  const monthlyMap = new Map<string, { received: number; resolved: number }>();
  const mCursor = new Date(dateBounds.startMs);
  mCursor.setDate(1);
  const mEnd = new Date(dateBounds.endMs);
  while (mCursor <= mEnd) {
    monthlyMap.set(toMonthKey(mCursor.getTime()), { received: 0, resolved: 0 });
    mCursor.setMonth(mCursor.getMonth() + 1);
  }
  for (const c of filteredComplaints) {
    const key = toMonthKey(new Date(c.submitted_at).getTime());
    const b = monthlyMap.get(key);
    if (b) b.received += 1;
  }
  for (const c of dataset.complaints) {
    if (hasGeoFilter && !allowedVillageIds.has(c.village_id)) continue;
    if (c.status !== 'Resolved') continue;
    const resolvedIso = resolvedAtByComplaint.get(c.id);
    if (!resolvedIso) continue;
    const ms = new Date(resolvedIso).getTime();
    if (!Number.isFinite(ms) || ms < dateBounds.startMs || ms > dateBounds.endMs) {
      continue;
    }
    const key = toMonthKey(ms);
    const b = monthlyMap.get(key);
    if (b) b.resolved += 1;
  }

  const monthlySeries: TimeSeriesPoint[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({
      key,
      label: formatMonthShort(key),
      received: v.received,
      resolved: v.resolved,
    }));

  // Status distribution
  const totalFiltered = filteredComplaints.length;
  const statusDistribution: StatusDistributionItem[] = Array.from(
    statusCounts.entries()
  )
    .map(([status, count]) => ({
      status,
      count,
      percentage: totalFiltered > 0 ? Math.round((count / totalFiltered) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Category analytics
  const categoryAnalytics = buildCategoryBreakdown(filteredComplaints);

  // Village-wise analytics (only real Supabase villages — never hardcoded)
  const searchLower = filter.villageSearch.trim().toLowerCase();
  const villageAnalytics: VillageAnalyticsItem[] = dataset.villages
    .filter((v) => {
      if (filter.district && v.district !== filter.district) return false;
      if (filter.mandal && v.mandal !== filter.mandal) return false;
      if (filter.villageId && v.id !== filter.villageId) return false;
      if (
        searchLower &&
        !v.village_name.toLowerCase().includes(searchLower) &&
        !v.mandal.toLowerCase().includes(searchLower) &&
        !v.district.toLowerCase().includes(searchLower)
      ) {
        return false;
      }
      return true;
    })
    .map((v) => {
      const vComplaints = filteredComplaints.filter((c) => c.village_id === v.id);
      let pending = 0;
      let inProgress = 0;
      let resolved = 0;
      let rejected = 0;
      for (const c of vComplaints) {
        if (c.status === 'Resolved') resolved += 1;
        else if (c.status === 'Rejected') rejected += 1;
        else if (PENDING_VERIFICATION_STATUSES.has(c.status)) pending += 1;
        else if (
          ASSIGNED_STATUSES.has(c.status) ||
          IN_PROGRESS_STATUSES.has(c.status) ||
          c.status === 'Verified'
        ) {
          inProgress += 1;
        }
      }
      const vAvg = computeAvgResolutionHours(vComplaints, resolvedAtByComplaint);
      return {
        villageId: v.id,
        villageName: v.village_name,
        mandal: v.mandal,
        district: v.district,
        state: v.state,
        total: vComplaints.length,
        pending,
        inProgress,
        resolved,
        rejected,
        averageResolutionHours: vAvg.avg,
        categories: buildCategoryBreakdown(vComplaints),
      };
    })
    .sort((a, b) => b.total - a.total || a.villageName.localeCompare(b.villageName));

  // Worker performance analytics (built from real profiles + worker_assignments)
  const complaintsById = new Map(dataset.complaints.map((c) => [c.id, c]));
  const workerPerformance: WorkerPerformanceItem[] = dataset.workers
    .map((w) => {
      const wAssignments = dataset.assignments.filter((a) => {
        if (a.worker_id !== w.id) return false;
        const aMs = new Date(a.assigned_at).getTime();
        if (!Number.isFinite(aMs) || aMs < dateBounds.startMs || aMs > dateBounds.endMs) {
          return false;
        }
        if (hasGeoFilter) {
          const parent = complaintsById.get(a.complaint_id);
          if (!parent || !allowedVillageIds.has(parent.village_id)) return false;
        }
        return true;
      });

      let acceptedAssignments = 0;
      let declinedAssignments = 0;
      let completionSubmitted = 0;
      const resolvedComplaintIds = new Set<string>();
      let resHoursSum = 0;
      let resHoursCount = 0;

      for (const a of wAssignments) {
        if (a.assignment_status === 'ACCEPTED' || a.accepted_at) {
          acceptedAssignments += 1;
        }
        if (a.assignment_status === 'DECLINED') {
          declinedAssignments += 1;
        }
        if (
          a.assignment_status === 'COMPLETED_SUBMITTED' ||
          a.completed_submitted_at
        ) {
          completionSubmitted += 1;
        }
        const parent = complaintsById.get(a.complaint_id);
        if (parent && parent.status === 'Resolved' && !resolvedComplaintIds.has(parent.id)) {
          resolvedComplaintIds.add(parent.id);
          const resolvedIso = resolvedAtByComplaint.get(parent.id);
          if (resolvedIso) {
            const startMs = new Date(a.assigned_at).getTime();
            const endMs = new Date(resolvedIso).getTime();
            if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
              resHoursSum += (endMs - startMs) / 3_600_000;
              resHoursCount += 1;
            }
          }
        }
      }

      const vName = w.village_id
        ? (villagesById.get(w.village_id)?.village_name ?? null)
        : null;

      return {
        workerId: w.id,
        workerName: w.full_name,
        accountStatus: w.account_status,
        villageName: vName,
        totalAssignments: wAssignments.length,
        acceptedAssignments,
        declinedAssignments,
        completionSubmitted,
        resolvedComplaints: resolvedComplaintIds.size,
        averageResolutionHours:
          resHoursCount > 0
            ? Math.round((resHoursSum / resHoursCount) * 10) / 10
            : null,
      };
    })
    .sort(
      (a, b) =>
        b.resolvedComplaints - a.resolvedComplaints ||
        b.totalAssignments - a.totalAssignments ||
        a.workerName.localeCompare(b.workerName)
    );

  return {
    summary: {
      totalComplaints: filteredComplaints.length,
      pendingVerification,
      verifiedComplaints,
      assignedComplaints,
      inProgressComplaints,
      resolvedComplaints,
      rejectedComplaints,
      averageResolutionHours: avgRes.avg,
      resolvedWithTimestampCount: avgRes.count,
    },
    filteredComplaints,
    timeSeries,
    monthlySeries,
    statusDistribution,
    categoryAnalytics,
    villageAnalytics,
    workerPerformance,
    pendingVsResolved: {
      pending: pendingVerification + verifiedComplaints,
      inProgress: assignedComplaints + inProgressComplaints,
      resolved: resolvedComplaints,
      otherClosed: rejectedComplaints + otherClosed,
    },
    dateBounds,
    districts,
    mandals,
    resolvedAtByComplaint,
  };
}

/**
 * Neutralizes spreadsheet formula injection before quoting a CSV cell.
 */
function safeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function downloadCsvFile(
  fileName: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const lines = [
    headers.map(safeCsvCell).join(','),
    ...rows.map((r) => r.map(safeCsvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const analyticsService = {
  async fetchDataset(): Promise<ServiceResult<AnalyticsRawDataset>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        configured: false,
      };
    }

    try {
      const [villagesRes, complaintsRes, historyRes, assignmentsRes, workersRes] =
        await Promise.all([
          supabase
            .from('villages')
            .select('*')
            .order('village_name', { ascending: true }),
          supabase
            .from('complaints')
            .select('*')
            .order('submitted_at', { ascending: false }),
          supabase
            .from('complaint_status_history')
            .select('*')
            .order('changed_at', { ascending: true }),
          supabase
            .from('worker_assignments')
            .select('*')
            .order('assigned_at', { ascending: false }),
          supabase
            .from('profiles')
            .select('id, full_name, village_id, account_status, role')
            .eq('role', 'FIELD_WORKER')
            .order('full_name', { ascending: true }),
        ]);

      const firstError =
        villagesRes.error ||
        complaintsRes.error ||
        historyRes.error ||
        assignmentsRes.error ||
        workersRes.error;

      if (firstError) {
        return {
          data: null,
          error: firstError.message,
          errorCode: firstError.code ?? null,
          configured: true,
        };
      }

      return {
        data: {
          villages: villagesRes.data ?? [],
          complaints: complaintsRes.data ?? [],
          statusHistory: historyRes.data ?? [],
          assignments: assignmentsRes.data ?? [],
          workers: workersRes.data ?? [],
          fetchedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load analytics data from Supabase right now.',
        errorCode: null,
        configured: true,
      };
    }
  },
};

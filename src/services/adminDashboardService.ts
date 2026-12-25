import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintRow,
  ComplaintStatus,
  ProfileRow,
  ServiceResult,
  VillageRow,
  WaterSupplyScheduleRow,
  WorkerAssignmentRow,
} from '../types/database';

export const PENDING_VERIFICATION_STATUSES: readonly ComplaintStatus[] = [
  'Submitted',
  'Pending Verification',
  'Clarification Required',
] as const;

export const VERIFIED_OR_ASSIGNED_STATUSES: readonly ComplaintStatus[] = [
  'Verified',
  'Assigned',
  'Accepted',
] as const;

export const IN_PROGRESS_STATUSES: readonly ComplaintStatus[] = [
  'Inspection Started',
  'Repair In Progress',
  'Waiting for Materials',
  'Completion Submitted',
  'Rework Required',
] as const;

export interface AdminDashboardSummary {
  totalComplaints: number;
  pendingVerification: number;
  verifiedOrAssigned: number;
  inProgress: number;
  resolved: number;
}

export interface WorkerOverviewStats {
  totalFieldWorkers: number;
  activeWorkers: number;
  workersWithAssignedTasks: number;
  workersWithPendingTasks: number;
}

export interface ComplaintTrendPoint {
  dateKey: string; // YYYY-MM-DD
  received: number;
  resolved: number;
  pending: number;
}

export interface AdminDashboardData {
  profile: ProfileRow | null;
  village: VillageRow | null;
  villagesById: Record<string, VillageRow>;
  summary: AdminDashboardSummary;
  recentComplaints: ComplaintRow[];
  verificationQueue: ComplaintRow[];
  workerStats: WorkerOverviewStats;
  waterSchedules: WaterSupplyScheduleRow[];
  trends: ComplaintTrendPoint[];
  unreadNotificationsCount: number;
  lastRefreshedAt: string;
}

export interface AdminDashboardParams {
  adminUserId: string;
  /** Optional explicit village filter for future multi-village/district views. */
  villageIdOverride?: string | null;
}

function buildTrendSeries(complaints: ComplaintRow[]): ComplaintTrendPoint[] {
  if (complaints.length === 0) {
    return [];
  }

  const byDate = new Map<
    string,
    { received: number; resolved: number; pending: number }
  >();

  for (const complaint of complaints) {
    const rawDate = complaint.submitted_at;
    if (!rawDate) continue;
    const dateKey = rawDate.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;

    const bucket = byDate.get(dateKey) ?? {
      received: 0,
      resolved: 0,
      pending: 0,
    };

    bucket.received += 1;
    if (complaint.status === 'Resolved') {
      bucket.resolved += 1;
    } else if (
      complaint.status !== 'Rejected' &&
      complaint.status !== 'Duplicate Linked'
    ) {
      bucket.pending += 1;
    }

    byDate.set(dateKey, bucket);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([dateKey, counts]) => ({
      dateKey,
      received: counts.received,
      resolved: counts.resolved,
      pending: counts.pending,
    }));
}

function computeSummary(complaints: ComplaintRow[]): AdminDashboardSummary {
  const pendingSet = new Set<ComplaintStatus>(PENDING_VERIFICATION_STATUSES);
  const verifiedAssignedSet = new Set<ComplaintStatus>(
    VERIFIED_OR_ASSIGNED_STATUSES
  );
  const inProgressSet = new Set<ComplaintStatus>(IN_PROGRESS_STATUSES);

  let pendingVerification = 0;
  let verifiedOrAssigned = 0;
  let inProgress = 0;
  let resolved = 0;

  for (const complaint of complaints) {
    if (pendingSet.has(complaint.status)) {
      pendingVerification += 1;
    } else if (verifiedAssignedSet.has(complaint.status)) {
      verifiedOrAssigned += 1;
    } else if (inProgressSet.has(complaint.status)) {
      inProgress += 1;
    } else if (complaint.status === 'Resolved') {
      resolved += 1;
    }
  }

  return {
    totalComplaints: complaints.length,
    pendingVerification,
    verifiedOrAssigned,
    inProgress,
    resolved,
  };
}

function computeWorkerStats(
  workers: ProfileRow[],
  assignments: WorkerAssignmentRow[],
  scopedComplaintIds: Set<string>,
  hasVillageFilter: boolean
): WorkerOverviewStats {
  const workerIdSet = new Set(workers.map((w) => w.id));
  const assignedWorkers = new Set<string>();
  const pendingWorkers = new Set<string>();

  for (const assignment of assignments) {
    if (!workerIdSet.has(assignment.worker_id)) continue;
    if (hasVillageFilter && !scopedComplaintIds.has(assignment.complaint_id)) {
      continue;
    }

    if (
      assignment.assignment_status === 'ASSIGNED' ||
      assignment.assignment_status === 'ACCEPTED' ||
      assignment.assignment_status === 'COMPLETED_SUBMITTED'
    ) {
      assignedWorkers.add(assignment.worker_id);
    }

    if (assignment.assignment_status === 'ASSIGNED') {
      pendingWorkers.add(assignment.worker_id);
    }
  }

  return {
    totalFieldWorkers: workers.length,
    activeWorkers: workers.filter((w) => w.account_status === 'ACTIVE').length,
    workersWithAssignedTasks: assignedWorkers.size,
    workersWithPendingTasks: pendingWorkers.size,
  };
}

export const adminDashboardService = {
  /**
   * Loads live dashboard metrics exclusively from Supabase PostgreSQL under RLS.
   * Dynamically scopes to the authenticated administrator's `village_id` from
   * `public.profiles` (never hardcoded), while staying multi-village ready.
   */
  async fetchDashboardData(
    params: AdminDashboardParams
  ): Promise<ServiceResult<AdminDashboardData>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        configured: false,
      };
    }

    try {
      // 1. Fetch authenticated administrator profile first so we know their real village_id
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', params.adminUserId)
        .maybeSingle();

      if (profileError) {
        return {
          data: null,
          error: profileError.message,
          errorCode: profileError.code ?? null,
          configured: true,
        };
      }

      const activeVillageId =
        params.villageIdOverride !== undefined
          ? params.villageIdOverride
          : (profileData?.village_id ?? null);
      const hasVillageFilter = Boolean(activeVillageId);

      // 2. Build RLS-protected queries in parallel
      const villagesPromise = supabase
        .from('villages')
        .select('*')
        .order('village_name', { ascending: true });

      let complaintsQuery = supabase
        .from('complaints')
        .select('*')
        .order('submitted_at', { ascending: false });
      if (activeVillageId) {
        complaintsQuery = complaintsQuery.eq('village_id', activeVillageId);
      }

      let workersQuery = supabase
        .from('profiles')
        .select('*')
        .eq('role', 'FIELD_WORKER')
        .order('created_at', { ascending: false });
      if (activeVillageId) {
        workersQuery = workersQuery.eq('village_id', activeVillageId);
      }

      const assignmentsPromise = supabase
        .from('worker_assignments')
        .select('*')
        .order('assigned_at', { ascending: false });

      let schedulesQuery = supabase
        .from('water_supply_schedules')
        .select('*')
        .order('supply_day', { ascending: true })
        .order('start_time', { ascending: true });
      if (activeVillageId) {
        schedulesQuery = schedulesQuery.eq('village_id', activeVillageId);
      }

      const notificationsPromise = supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('recipient_id', params.adminUserId)
        .eq('is_read', false);

      const [
        villagesRes,
        complaintsRes,
        workersRes,
        assignmentsRes,
        schedulesRes,
        notificationsRes,
      ] = await Promise.all([
        villagesPromise,
        complaintsQuery,
        workersQuery,
        assignmentsPromise,
        schedulesQuery,
        notificationsPromise,
      ]);

      const firstError =
        villagesRes.error ||
        complaintsRes.error ||
        workersRes.error ||
        assignmentsRes.error ||
        schedulesRes.error ||
        notificationsRes.error;

      if (firstError) {
        return {
          data: null,
          error: firstError.message,
          errorCode: firstError.code ?? null,
          configured: true,
        };
      }

      const villages = villagesRes.data ?? [];
      const villagesById: Record<string, VillageRow> = {};
      for (const village of villages) {
        villagesById[village.id] = village;
      }

      const activeVillage = activeVillageId
        ? (villagesById[activeVillageId] ?? null)
        : null;

      const complaints = complaintsRes.data ?? [];
      const workers = workersRes.data ?? [];
      const assignments = assignmentsRes.data ?? [];
      const waterSchedules = schedulesRes.data ?? [];

      const pendingSet = new Set<ComplaintStatus>(PENDING_VERIFICATION_STATUSES);
      const verificationQueue = complaints.filter((c) => pendingSet.has(c.status));
      const scopedComplaintIds = new Set(complaints.map((c) => c.id));

      return {
        data: {
          profile: profileData ?? null,
          village: activeVillage,
          villagesById,
          summary: computeSummary(complaints),
          recentComplaints: complaints.slice(0, 8),
          verificationQueue: verificationQueue.slice(0, 6),
          workerStats: computeWorkerStats(
            workers,
            assignments,
            scopedComplaintIds,
            hasVillageFilter
          ),
          waterSchedules: waterSchedules.slice(0, 6),
          trends: buildTrendSeries(complaints),
          unreadNotificationsCount: notificationsRes.count ?? 0,
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load dashboard data from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },
};

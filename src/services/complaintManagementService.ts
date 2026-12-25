import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintMediaRow,
  ComplaintPriority,
  ComplaintRow,
  ComplaintStatus,
  ComplaintStatusHistoryRow,
  ProfileRow,
  ServiceResult,
  VillageRow,
  WorkerAssignmentRow,
} from '../types/database';

export const NEW_COMPLAINT_STATUSES: readonly ComplaintStatus[] = [
  'Submitted',
] as const;

export const AWAITING_VERIFICATION_STATUSES: readonly ComplaintStatus[] = [
  'Submitted',
  'Pending Verification',
  'Clarification Required',
] as const;

export const VERIFIED_STATUSES: readonly ComplaintStatus[] = [
  'Verified',
] as const;

export const IN_PROGRESS_STATUSES: readonly ComplaintStatus[] = [
  'Assigned',
  'Accepted',
  'Inspection Started',
  'Repair In Progress',
  'Waiting for Materials',
  'Completion Submitted',
  'Rework Required',
] as const;

export const VERIFIABLE_SOURCE_STATUSES: readonly ComplaintStatus[] = [
  'Submitted',
  'Pending Verification',
  'Clarification Required',
] as const;

export const ACTIVE_ASSIGNMENT_STATUSES: readonly WorkerAssignmentRow['assignment_status'][] =
  ['ASSIGNED', 'ACCEPTED'] as const;

export interface ComplaintModuleSummary {
  total: number;
  newComplaints: number;
  awaitingVerification: number;
  verified: number;
  inProgress: number;
  resolved: number;
}

export interface ComplaintModuleData {
  adminProfile: ProfileRow | null;
  defaultVillageId: string | null;
  villages: VillageRow[];
  villagesById: Record<string, VillageRow>;
  complaints: ComplaintRow[];
  profilesById: Record<string, ProfileRow>;
  eligibleWorkers: ProfileRow[];
  activeAssignmentsByComplaint: Record<string, WorkerAssignmentRow>;
  allAssignmentsByComplaint: Record<string, WorkerAssignmentRow[]>;
  categories: string[];
  summary: ComplaintModuleSummary;
  lastRefreshedAt: string;
}

export interface ComplaintDetailBundle {
  complaint: ComplaintRow;
  village: VillageRow | null;
  citizen: ProfileRow | null;
  media: ComplaintMediaRow[];
  statusHistory: ComplaintStatusHistoryRow[];
  assignments: WorkerAssignmentRow[];
  duplicateTarget: ComplaintRow | null;
  profilesById: Record<string, ProfileRow>;
}

export interface TransitionStatusParams {
  complaintId: string;
  previousStatus: ComplaintStatus;
  newStatus:
    | 'Verified'
    | 'Clarification Required'
    | 'Duplicate Linked'
    | 'Rejected';
  adminUserId: string;
  remarks: string;
  duplicateOfComplaintId?: string | null;
}

export interface AssignWorkerParams {
  complaintId: string;
  currentStatus: ComplaintStatus;
  workerId: string;
  workerName: string;
  adminUserId: string;
  remarks?: string;
}

export function isVerifiableStatus(status: ComplaintStatus): boolean {
  return (VERIFIABLE_SOURCE_STATUSES as readonly ComplaintStatus[]).includes(
    status
  );
}

export function canAssignWorkerToComplaint(
  complaint: ComplaintRow,
  activeAssignment?: WorkerAssignmentRow | null
): boolean {
  if (complaint.status !== 'Verified') {
    return false;
  }
  return !activeAssignment;
}

export function computeComplaintModuleSummary(
  complaints: ComplaintRow[]
): ComplaintModuleSummary {
  const newSet = new Set<ComplaintStatus>(NEW_COMPLAINT_STATUSES);
  const awaitingSet = new Set<ComplaintStatus>(AWAITING_VERIFICATION_STATUSES);
  const inProgressSet = new Set<ComplaintStatus>(IN_PROGRESS_STATUSES);

  let newComplaints = 0;
  let awaitingVerification = 0;
  let verified = 0;
  let inProgress = 0;
  let resolved = 0;

  for (const row of complaints) {
    if (newSet.has(row.status)) {
      newComplaints += 1;
    }
    if (awaitingSet.has(row.status)) {
      awaitingVerification += 1;
    }
    if (row.status === 'Verified') {
      verified += 1;
    } else if (inProgressSet.has(row.status)) {
      inProgress += 1;
    } else if (row.status === 'Resolved') {
      resolved += 1;
    }
  }

  return {
    total: complaints.length,
    newComplaints,
    awaitingVerification,
    verified,
    inProgress,
    resolved,
  };
}

/**
 * Deduplicates adjacent trigger-generated NULL-remarks rows when a companion
 * admin remarks row was inserted immediately afterwards for the exact same
 * status transition and actor. Preserves all rows in PostgreSQL intact.
 */
export function mergeTimelineEntries(
  history: ComplaintStatusHistoryRow[]
): ComplaintStatusHistoryRow[] {
  // Incoming history is sorted newest-first (changed_at desc)
  const merged: ComplaintStatusHistoryRow[] = [];

  for (let i = 0; i < history.length; i += 1) {
    const current = history[i];
    const next = history[i + 1];

    if (
      next &&
      current.remarks &&
      !next.remarks &&
      current.previous_status === next.previous_status &&
      current.new_status === next.new_status &&
      current.changed_by === next.changed_by &&
      Math.abs(
        new Date(current.changed_at).getTime() -
          new Date(next.changed_at).getTime()
      ) < 15000
    ) {
      merged.push(current);
      i += 1; // Skip the redundant trigger row with null remarks
      continue;
    }

    merged.push(current);
  }

  return merged;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

export const complaintManagementService = {
  /**
   * Loads live Complaint Management data exclusively from Supabase under RLS.
   * Uses the authenticated admin's village_id from public.profiles as the
   * default initial village scope, while loading all accessible villages for
   * multi-village filtering.
   */
  async fetchModuleData(
    adminUserId: string
  ): Promise<ServiceResult<ComplaintModuleData>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const [
        adminProfileRes,
        villagesRes,
        complaintsRes,
        profilesRes,
        assignmentsRes,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', adminUserId)
          .maybeSingle(),
        supabase
          .from('villages')
          .select('*')
          .order('village_name', { ascending: true }),
        supabase
          .from('complaints')
          .select('*')
          .order('submitted_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('*')
          .order('full_name', { ascending: true }),
        supabase
          .from('worker_assignments')
          .select('*')
          .order('assigned_at', { ascending: false }),
      ]);

      const firstError =
        adminProfileRes.error ||
        villagesRes.error ||
        complaintsRes.error ||
        profilesRes.error ||
        assignmentsRes.error;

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

      const profiles = profilesRes.data ?? [];
      const profilesById: Record<string, ProfileRow> = {};
      const eligibleWorkers: ProfileRow[] = [];
      for (const profile of profiles) {
        profilesById[profile.id] = profile;
        if (
          profile.role === 'FIELD_WORKER' &&
          profile.account_status === 'ACTIVE'
        ) {
          eligibleWorkers.push(profile);
        }
      }

      const complaints = complaintsRes.data ?? [];
      const categorySet = new Set<string>();
      for (const c of complaints) {
        if (c.complaint_category.trim()) {
          categorySet.add(c.complaint_category.trim());
        }
      }

      const assignments = assignmentsRes.data ?? [];
      const activeAssignmentsByComplaint: Record<string, WorkerAssignmentRow> =
        {};
      const allAssignmentsByComplaint: Record<string, WorkerAssignmentRow[]> =
        {};

      for (const assignment of assignments) {
        if (!allAssignmentsByComplaint[assignment.complaint_id]) {
          allAssignmentsByComplaint[assignment.complaint_id] = [];
        }
        allAssignmentsByComplaint[assignment.complaint_id].push(assignment);

        if (
          !activeAssignmentsByComplaint[assignment.complaint_id] &&
          (assignment.assignment_status === 'ASSIGNED' ||
            assignment.assignment_status === 'ACCEPTED')
        ) {
          activeAssignmentsByComplaint[assignment.complaint_id] = assignment;
        }
      }

      return {
        data: {
          adminProfile: adminProfileRes.data ?? null,
          defaultVillageId: adminProfileRes.data?.village_id ?? null,
          villages,
          villagesById,
          complaints,
          profilesById,
          eligibleWorkers,
          activeAssignmentsByComplaint,
          allAssignmentsByComplaint,
          categories: Array.from(categorySet).sort((a, b) =>
            a.localeCompare(b)
          ),
          summary: computeComplaintModuleSummary(complaints),
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load complaint records from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async fetchComplaintDetail(
    complaintId: string
  ): Promise<ServiceResult<ComplaintDetailBundle>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data: complaint, error: complaintError } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', complaintId)
        .maybeSingle();

      if (complaintError) {
        return {
          data: null,
          error: complaintError.message,
          errorCode: complaintError.code ?? null,
          configured: true,
        };
      }

      if (!complaint) {
        return {
          data: null,
          error: 'Complaint record not found.',
          errorCode: 'NOT_FOUND',
          configured: true,
        };
      }

      const [
        villageRes,
        mediaRes,
        historyRes,
        assignmentsRes,
        profilesRes,
        duplicateRes,
      ] = await Promise.all([
        supabase
          .from('villages')
          .select('*')
          .eq('id', complaint.village_id)
          .maybeSingle(),
        supabase
          .from('complaint_media')
          .select('*')
          .eq('complaint_id', complaint.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('complaint_status_history')
          .select('*')
          .eq('complaint_id', complaint.id)
          .order('changed_at', { ascending: false }),
        supabase
          .from('worker_assignments')
          .select('*')
          .eq('complaint_id', complaint.id)
          .order('assigned_at', { ascending: false }),
        supabase.from('profiles').select('*'),
        complaint.duplicate_of_complaint_id
          ? supabase
              .from('complaints')
              .select('*')
              .eq('id', complaint.duplicate_of_complaint_id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      const firstError =
        villageRes.error ||
        mediaRes.error ||
        historyRes.error ||
        assignmentsRes.error ||
        profilesRes.error ||
        duplicateRes.error;

      if (firstError) {
        return {
          data: null,
          error: firstError.message,
          errorCode: firstError.code ?? null,
          configured: true,
        };
      }

      const profilesById: Record<string, ProfileRow> = {};
      for (const p of profilesRes.data ?? []) {
        profilesById[p.id] = p;
      }

      return {
        data: {
          complaint,
          village: villageRes.data ?? null,
          citizen: complaint.citizen_id
            ? (profilesById[complaint.citizen_id] ?? null)
            : null,
          media: mediaRes.data ?? [],
          statusHistory: mergeTimelineEntries(historyRes.data ?? []),
          assignments: assignmentsRes.data ?? [],
          duplicateTarget: duplicateRes.data ?? null,
          profilesById,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load complaint details from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async updateComplaintPriority(
    complaintId: string,
    priority: ComplaintPriority
  ): Promise<ServiceResult<ComplaintRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('complaints')
        .update({ priority })
        .eq('id', complaintId)
        .select('*')
        .single();

      if (error) {
        return {
          data: null,
          error: error.message,
          errorCode: error.code ?? null,
          configured: true,
        };
      }

      return {
        data,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to update complaint priority.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Executes an administrator verification workflow transition:
   * Verified | Clarification Required | Duplicate Linked | Rejected.
   * Respects database triggers and RLS. Duplicate records are preserved and
   * linked via duplicate_of_complaint_id (never deleted).
   */
  async transitionComplaintStatus(
    params: TransitionStatusParams
  ): Promise<ServiceResult<ComplaintRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const trimmedRemarks = params.remarks.trim();

    if (
      (params.newStatus === 'Clarification Required' ||
        params.newStatus === 'Rejected') &&
      !trimmedRemarks
    ) {
      return {
        data: null,
        error: 'Remarks are required for clarification requests and rejections.',
        errorCode: 'REMARKS_REQUIRED',
        configured: true,
      };
    }

    if (params.newStatus === 'Duplicate Linked') {
      if (!params.duplicateOfComplaintId) {
        return {
          data: null,
          error: 'Select the original complaint record before marking as duplicate.',
          errorCode: 'DUPLICATE_TARGET_REQUIRED',
          configured: true,
        };
      }
      if (params.duplicateOfComplaintId === params.complaintId) {
        return {
          data: null,
          error: 'A complaint cannot be marked as a duplicate of itself.',
          errorCode: 'INVALID_DUPLICATE_SELF',
          configured: true,
        };
      }
    }

    try {
      const updatePayload: {
        status: ComplaintStatus;
        duplicate_of_complaint_id?: string | null;
      } = {
        status: params.newStatus,
      };

      if (params.newStatus === 'Duplicate Linked') {
        updatePayload.duplicate_of_complaint_id = params.duplicateOfComplaintId;
      }

      const { data: updated, error: updateError } = await supabase
        .from('complaints')
        .update(updatePayload)
        .eq('id', params.complaintId)
        .select('*')
        .single();

      if (updateError || !updated) {
        return {
          data: null,
          error: updateError?.message || 'Unable to update complaint status.',
          errorCode: updateError?.code ?? null,
          configured: true,
        };
      }

      // Persist official remarks in complaint_status_history when provided
      // (DB trigger auto-inserts the transition row with remarks = NULL when
      // updated via PostgREST because app.status_change_remarks isn't set).
      if (trimmedRemarks) {
        const { error: historyError } = await supabase
          .from('complaint_status_history')
          .insert({
            complaint_id: params.complaintId,
            previous_status: params.previousStatus,
            new_status: params.newStatus,
            changed_by: params.adminUserId,
            remarks: trimmedRemarks,
          });

        if (historyError) {
          return {
            data: updated,
            error: `Status updated, but remarks could not be logged: ${historyError.message}`,
            errorCode: historyError.code ?? null,
            configured: true,
          };
        }
      }

      return {
        data: updated,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to complete verification status update.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Assigns an eligible active field worker to a Verified complaint.
   * Explicitly checks for existing active assignments (ASSIGNED / ACCEPTED)
   * before inserting, preventing duplicate active assignments.
   */
  async assignWorkerToComplaint(
    params: AssignWorkerParams
  ): Promise<ServiceResult<WorkerAssignmentRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    if (params.currentStatus !== 'Verified') {
      return {
        data: null,
        error: 'Only verified complaints can be assigned to a field worker.',
        errorCode: 'NOT_VERIFIED',
        configured: true,
      };
    }

    try {
      // 1. Prevent duplicate active assignments
      const { data: existingActive, error: checkError } = await supabase
        .from('worker_assignments')
        .select('id, assignment_status, worker_id')
        .eq('complaint_id', params.complaintId)
        .in('assignment_status', ['ASSIGNED', 'ACCEPTED']);

      if (checkError) {
        return {
          data: null,
          error: checkError.message,
          errorCode: checkError.code ?? null,
          configured: true,
        };
      }

      if (existingActive && existingActive.length > 0) {
        return {
          data: null,
          error:
            'This complaint already has an active worker assignment. Cancel or decline the existing assignment before reassigning.',
          errorCode: 'DUPLICATE_ACTIVE_ASSIGNMENT',
          configured: true,
        };
      }

      // 2. Insert assignment row recording the assigning administrator
      const { data: assignment, error: insertError } = await supabase
        .from('worker_assignments')
        .insert({
          complaint_id: params.complaintId,
          worker_id: params.workerId,
          assigned_by: params.adminUserId,
          assignment_status: 'ASSIGNED',
        })
        .select('*')
        .single();

      if (insertError || !assignment) {
        return {
          data: null,
          error: insertError?.message || 'Unable to create worker assignment.',
          errorCode: insertError?.code ?? null,
          configured: true,
        };
      }

      // 3. Transition complaint status Verified -> Assigned
      const { error: statusError } = await supabase
        .from('complaints')
        .update({ status: 'Assigned' })
        .eq('id', params.complaintId);

      if (statusError) {
        // Roll back the newly created assignment so complaint and assignment stay consistent
        await supabase
          .from('worker_assignments')
          .delete()
          .eq('id', assignment.id);

        return {
          data: null,
          error: `Unable to transition complaint to Assigned: ${statusError.message}`,
          errorCode: statusError.code ?? null,
          configured: true,
        };
      }

      // 4. Record assignment note in complaint_status_history
      const note = params.remarks?.trim()
        ? `Assigned to ${params.workerName}. ${params.remarks.trim()}`
        : `Assigned to field worker ${params.workerName}.`;

      await supabase.from('complaint_status_history').insert({
        complaint_id: params.complaintId,
        previous_status: 'Verified',
        new_status: 'Assigned',
        changed_by: params.adminUserId,
        remarks: note,
      });

      return {
        data: assignment,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to assign field worker right now.',
        errorCode: null,
        configured: true,
      };
    }
  },
};

import {
  createEphemeralAuthClient,
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  AccountStatus,
  ComplaintRow,
  ComplaintStatus,
  ProfileRow,
  ServiceResult,
  VillageRow,
  WorkerAssignmentRow,
} from '../types/database';

export interface WorkerSummaryStats {
  totalFieldWorkers: number;
  activeWorkers: number;
  inactiveWorkers: number;
  workersWithActiveAssignments: number;
  workersWithCompletedSubmissions: number;
}

export interface AssignmentSummaryStats {
  verifiedAwaitingAssignment: number;
  activeAssignments: number;
  acceptedTasks: number;
  declinedTasks: number;
  completionSubmissions: number;
}

export interface WorkerWorkload {
  workerId: string;
  activeAssignments: number;
  pendingAcceptance: number;
  acceptedTasks: number;
  inspectionInProgress: number;
  repairInProgress: number;
  completionSubmitted: number;
  totalAssignments: number;
  declinedCount: number;
}

export interface WorkerAssignmentModuleData {
  adminProfile: ProfileRow | null;
  defaultVillageId: string | null;
  villages: VillageRow[];
  villagesById: Record<string, VillageRow>;
  workers: ProfileRow[];
  profilesById: Record<string, ProfileRow>;
  complaints: ComplaintRow[];
  complaintsById: Record<string, ComplaintRow>;
  assignments: WorkerAssignmentRow[];
  activeAssignmentsByComplaint: Record<string, WorkerAssignmentRow>;
  verifiedAwaitingComplaints: ComplaintRow[];
  workloadByWorkerId: Record<string, WorkerWorkload>;
  workerSummary: WorkerSummaryStats;
  assignmentSummary: AssignmentSummaryStats;
  lastRefreshedAt: string;
}

export interface RegisterWorkerParams {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  villageId: string | null;
  accountStatus: 'ACTIVE' | 'PENDING';
}

export interface RegisterWorkerResult {
  profile: ProfileRow;
  emailConfirmationPending: boolean;
}

export interface AssignComplaintParams {
  complaintId: string;
  complaintNumber: string;
  currentStatus: ComplaintStatus;
  workerId: string;
  workerName: string;
  adminUserId: string;
  instructions: string;
}

export interface ReassignComplaintParams {
  complaintId: string;
  complaintNumber: string;
  currentComplaintStatus: ComplaintStatus;
  previousAssignment: WorkerAssignmentRow;
  previousWorkerName: string;
  newWorkerId: string;
  newWorkerName: string;
  adminUserId: string;
  reason: string;
  instructions: string;
}

export interface AssignmentActionResult {
  assignment: WorkerAssignmentRow;
  notificationSent: boolean;
  notificationWarning: string | null;
}

export function isActiveAssignmentStatus(
  status: WorkerAssignmentRow['assignment_status']
): boolean {
  return status === 'ASSIGNED' || status === 'ACCEPTED';
}

export function isComplaintReassignable(
  complaint: ComplaintRow,
  latestAssignment?: WorkerAssignmentRow | null
): boolean {
  if (!latestAssignment) return false;
  if (
    complaint.status === 'Resolved' ||
    complaint.status === 'Rejected' ||
    complaint.status === 'Duplicate Linked'
  ) {
    return false;
  }
  return (
    latestAssignment.assignment_status === 'ASSIGNED' ||
    latestAssignment.assignment_status === 'ACCEPTED' ||
    latestAssignment.assignment_status === 'DECLINED'
  );
}

export function computeWorkerWorkload(
  workerId: string,
  assignments: WorkerAssignmentRow[],
  complaintsById: Record<string, ComplaintRow>
): WorkerWorkload {
  let activeAssignments = 0;
  let pendingAcceptance = 0;
  let acceptedTasks = 0;
  let inspectionInProgress = 0;
  let repairInProgress = 0;
  let completionSubmitted = 0;
  let totalAssignments = 0;
  let declinedCount = 0;

  for (const a of assignments) {
    if (a.worker_id !== workerId) continue;
    totalAssignments += 1;

    if (a.assignment_status === 'ASSIGNED') {
      activeAssignments += 1;
      pendingAcceptance += 1;
    } else if (a.assignment_status === 'ACCEPTED') {
      activeAssignments += 1;
      acceptedTasks += 1;
    } else if (a.assignment_status === 'COMPLETED_SUBMITTED') {
      completionSubmitted += 1;
    } else if (a.assignment_status === 'DECLINED') {
      declinedCount += 1;
    }

    if (isActiveAssignmentStatus(a.assignment_status)) {
      const complaint = complaintsById[a.complaint_id];
      if (complaint) {
        if (complaint.status === 'Inspection Started') {
          inspectionInProgress += 1;
        } else if (
          complaint.status === 'Repair In Progress' ||
          complaint.status === 'Waiting for Materials' ||
          complaint.status === 'Rework Required'
        ) {
          repairInProgress += 1;
        } else if (complaint.status === 'Completion Submitted') {
          completionSubmitted += 1;
        }
      }
    }
  }

  return {
    workerId,
    activeAssignments,
    pendingAcceptance,
    acceptedTasks,
    inspectionInProgress,
    repairInProgress,
    completionSubmitted,
    totalAssignments,
    declinedCount,
  };
}

function computeWorkerSummary(
  workers: ProfileRow[],
  workloadByWorkerId: Record<string, WorkerWorkload>
): WorkerSummaryStats {
  let activeWorkers = 0;
  let inactiveWorkers = 0;
  let workersWithActiveAssignments = 0;
  let workersWithCompletedSubmissions = 0;

  for (const w of workers) {
    if (w.account_status === 'ACTIVE') {
      activeWorkers += 1;
    } else {
      inactiveWorkers += 1;
    }

    const workload = workloadByWorkerId[w.id];
    if (workload) {
      if (workload.activeAssignments > 0) {
        workersWithActiveAssignments += 1;
      }
      if (workload.completionSubmitted > 0) {
        workersWithCompletedSubmissions += 1;
      }
    }
  }

  return {
    totalFieldWorkers: workers.length,
    activeWorkers,
    inactiveWorkers,
    workersWithActiveAssignments,
    workersWithCompletedSubmissions,
  };
}

function computeAssignmentSummary(
  verifiedAwaitingComplaints: ComplaintRow[],
  assignments: WorkerAssignmentRow[]
): AssignmentSummaryStats {
  let activeAssignments = 0;
  let acceptedTasks = 0;
  let declinedTasks = 0;
  let completionSubmissions = 0;

  for (const a of assignments) {
    if (a.assignment_status === 'ASSIGNED') {
      activeAssignments += 1;
    } else if (a.assignment_status === 'ACCEPTED') {
      activeAssignments += 1;
      acceptedTasks += 1;
    } else if (a.assignment_status === 'DECLINED') {
      declinedTasks += 1;
    } else if (a.assignment_status === 'COMPLETED_SUBMITTED') {
      completionSubmissions += 1;
    }
  }

  return {
    verifiedAwaitingAssignment: verifiedAwaitingComplaints.length,
    activeAssignments,
    acceptedTasks,
    declinedTasks,
    completionSubmissions,
  };
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

export const workerAssignmentService = {
  async fetchModuleData(
    adminUserId: string
  ): Promise<ServiceResult<WorkerAssignmentModuleData>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const [
        adminProfileRes,
        villagesRes,
        profilesRes,
        complaintsRes,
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
          .from('profiles')
          .select('*')
          .order('full_name', { ascending: true }),
        supabase
          .from('complaints')
          .select('*')
          .order('submitted_at', { ascending: false }),
        supabase
          .from('worker_assignments')
          .select('*')
          .order('assigned_at', { ascending: false }),
      ]);

      const firstError =
        adminProfileRes.error ||
        villagesRes.error ||
        profilesRes.error ||
        complaintsRes.error ||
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
      for (const v of villages) {
        villagesById[v.id] = v;
      }

      const allProfiles = profilesRes.data ?? [];
      const profilesById: Record<string, ProfileRow> = {};
      const workers: ProfileRow[] = [];
      for (const p of allProfiles) {
        profilesById[p.id] = p;
        if (p.role === 'FIELD_WORKER') {
          workers.push(p);
        }
      }

      const complaints = complaintsRes.data ?? [];
      const complaintsById: Record<string, ComplaintRow> = {};
      for (const c of complaints) {
        complaintsById[c.id] = c;
      }

      const assignments = assignmentsRes.data ?? [];
      const activeAssignmentsByComplaint: Record<string, WorkerAssignmentRow> =
        {};
      for (const a of assignments) {
        if (
          !activeAssignmentsByComplaint[a.complaint_id] &&
          isActiveAssignmentStatus(a.assignment_status)
        ) {
          activeAssignmentsByComplaint[a.complaint_id] = a;
        }
      }

      const verifiedAwaitingComplaints = complaints.filter(
        (c) => c.status === 'Verified' && !activeAssignmentsByComplaint[c.id]
      );

      const workloadByWorkerId: Record<string, WorkerWorkload> = {};
      for (const w of workers) {
        workloadByWorkerId[w.id] = computeWorkerWorkload(
          w.id,
          assignments,
          complaintsById
        );
      }

      return {
        data: {
          adminProfile: adminProfileRes.data ?? null,
          defaultVillageId: adminProfileRes.data?.village_id ?? null,
          villages,
          villagesById,
          workers,
          profilesById,
          complaints,
          complaintsById,
          assignments,
          activeAssignmentsByComplaint,
          verifiedAwaitingComplaints,
          workloadByWorkerId,
          workerSummary: computeWorkerSummary(workers, workloadByWorkerId),
          assignmentSummary: computeAssignmentSummary(
            verifiedAwaitingComplaints,
            assignments
          ),
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load workers and assignments from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Registers a new FIELD_WORKER using an isolated ephemeral Supabase Auth
   * client (so the administrator session is never overwritten), then inserts
   * the protected public.profiles row using the authenticated administrator's
   * RLS privileges (profiles_admin_insert).
   */
  async registerFieldWorker(
    params: RegisterWorkerParams
  ): Promise<ServiceResult<RegisterWorkerResult>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const fullName = params.fullName.trim();
    const email = params.email.trim().toLowerCase();
    const mobileNumber = params.mobileNumber.trim();
    const password = params.password;

    if (!fullName || !email || !password) {
      return {
        data: null,
        error: 'Full name, email address, and password are required.',
        errorCode: 'MISSING_FIELDS',
        configured: true,
      };
    }
    if (password.length < 8) {
      return {
        data: null,
        error: 'Password must be at least 8 characters long.',
        errorCode: 'WEAK_PASSWORD',
        configured: true,
      };
    }

    const ephemeral = createEphemeralAuthClient();
    if (!ephemeral) {
      return NOT_CONFIGURED();
    }

    try {
      const { data: signUpData, error: signUpError } =
        await ephemeral.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });

      if (signUpError) {
        return {
          data: null,
          error: signUpError.message,
          errorCode: signUpError.code ?? null,
          configured: true,
        };
      }

      const newUserId = signUpData.user?.id;
      if (!newUserId) {
        return {
          data: null,
          error:
            'Supabase Auth did not return a user ID for the newly registered account.',
          errorCode: 'USER_ID_MISSING',
          configured: true,
        };
      }

      const emailConfirmationPending = !signUpData.session;
      const effectiveStatus: AccountStatus = emailConfirmationPending
        ? 'PENDING'
        : params.accountStatus;

      // Insert public.profiles row strictly as FIELD_WORKER using the active admin session
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: newUserId,
          full_name: fullName,
          mobile_number: mobileNumber || null,
          email,
          role: 'FIELD_WORKER',
          village_id: params.villageId || null,
          account_status: effectiveStatus,
        })
        .select('*')
        .single();

      if (profileError || !profile) {
        return {
          data: null,
          error:
            profileError?.message ||
            'Auth account created, but creating public.profiles failed.',
          errorCode: profileError?.code ?? null,
          configured: true,
        };
      }

      return {
        data: {
          profile,
          emailConfirmationPending,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to register field worker account right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async updateWorkerAccountStatus(
    workerId: string,
    nextStatus: AccountStatus
  ): Promise<ServiceResult<ProfileRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ account_status: nextStatus })
        .eq('id', workerId)
        .eq('role', 'FIELD_WORKER')
        .select('*')
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || 'Unable to update worker account status.',
          errorCode: error?.code ?? null,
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
        error: 'Unable to update worker account status.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async assignComplaintToWorker(
    params: AssignComplaintParams
  ): Promise<ServiceResult<AssignmentActionResult>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    if (params.currentStatus !== 'Verified') {
      return {
        data: null,
        error:
          'Only complaints with status Verified can be assigned to a field worker.',
        errorCode: 'NOT_VERIFIED',
        configured: true,
      };
    }

    try {
      // Prevent duplicate active assignments
      const { data: existingActive, error: checkError } = await supabase
        .from('worker_assignments')
        .select('id, assignment_status')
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
            'This complaint already has an active assignment. Use Reassign to preserve history and transfer work.',
          errorCode: 'DUPLICATE_ACTIVE_ASSIGNMENT',
          configured: true,
        };
      }

      // 1. Insert worker_assignments record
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

      // 2. Update complaint status Verified -> Assigned
      const { error: statusError } = await supabase
        .from('complaints')
        .update({ status: 'Assigned' })
        .eq('id', params.complaintId);

      if (statusError) {
        // Roll back newly inserted row to avoid dangling state
        await supabase
          .from('worker_assignments')
          .delete()
          .eq('id', assignment.id);

        return {
          data: null,
          error: `Unable to update complaint status to Assigned: ${statusError.message}`,
          errorCode: statusError.code ?? null,
          configured: true,
        };
      }

      // 3. Log instructions & assignment actor in complaint_status_history
      const instructions = params.instructions.trim();
      const remarks = instructions
        ? `Assigned to ${params.workerName}. Instructions: ${instructions}`
        : `Assigned to field worker ${params.workerName}.`;

      await supabase.from('complaint_status_history').insert({
        complaint_id: params.complaintId,
        previous_status: 'Verified',
        new_status: 'Assigned',
        changed_by: params.adminUserId,
        remarks,
      });

      // 4. Notify assigned field worker (best-effort; report warning if blocked)
      let notificationSent = false;
      let notificationWarning: string | null = null;

      const notifMessage = instructions
        ? `You have been assigned complaint ${params.complaintNumber}. Instructions: ${instructions}`
        : `You have been assigned complaint ${params.complaintNumber}. Open your task queue to accept and inspect.`;

      const { error: notifError } = await supabase.from('notifications').insert({
        recipient_id: params.workerId,
        complaint_id: params.complaintId,
        title: `New Assignment: ${params.complaintNumber}`,
        message: notifMessage,
        notification_type: 'ASSIGNMENT_CREATED',
        is_read: false,
      });

      if (notifError) {
        notificationWarning = notifError.message;
      } else {
        notificationSent = true;
      }

      return {
        data: {
          assignment,
          notificationSent,
          notificationWarning,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to assign complaint right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Reassigns a complaint while preserving full assignment history.
   * Existing ASSIGNED/ACCEPTED rows are marked CANCELLED (never deleted or
   * overwritten with another worker_id), and a new ASSIGNED row is inserted.
   */
  async reassignComplaint(
    params: ReassignComplaintParams
  ): Promise<ServiceResult<AssignmentActionResult>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const reason = params.reason.trim();
    if (!reason) {
      return {
        data: null,
        error: 'Please enter a reason for reassigning this complaint.',
        errorCode: 'REASON_REQUIRED',
        configured: true,
      };
    }

    try {
      // 1. Mark previous active assignment CANCELLED (keep DECLINED rows untouched)
      if (isActiveAssignmentStatus(params.previousAssignment.assignment_status)) {
        const { error: cancelError } = await supabase
          .from('worker_assignments')
          .update({
            assignment_status: 'CANCELLED',
            decline_reason: `Reassigned by administrator: ${reason}`,
          })
          .eq('id', params.previousAssignment.id);

        if (cancelError) {
          return {
            data: null,
            error: `Unable to close previous assignment record: ${cancelError.message}`,
            errorCode: cancelError.code ?? null,
            configured: true,
          };
        }
      }

      // 2. Insert new assignment record preserving old row intact
      const { data: newAssignment, error: insertError } = await supabase
        .from('worker_assignments')
        .insert({
          complaint_id: params.complaintId,
          worker_id: params.newWorkerId,
          assigned_by: params.adminUserId,
          assignment_status: 'ASSIGNED',
        })
        .select('*')
        .single();

      if (insertError || !newAssignment) {
        return {
          data: null,
          error:
            insertError?.message || 'Unable to create replacement assignment.',
          errorCode: insertError?.code ?? null,
          configured: true,
        };
      }

      // 3. Move complaint status back to Assigned if it was in another active stage
      if (params.currentComplaintStatus !== 'Assigned') {
        await supabase
          .from('complaints')
          .update({ status: 'Assigned' })
          .eq('id', params.complaintId);
      }

      // 4. Record full audit remark in complaint_status_history
      const instructions = params.instructions.trim();
      const remarksParts = [
        `Reassigned from ${params.previousWorkerName} to ${params.newWorkerName}.`,
        `Reason: ${reason}.`,
      ];
      if (instructions) {
        remarksParts.push(`Instructions: ${instructions}`);
      }

      await supabase.from('complaint_status_history').insert({
        complaint_id: params.complaintId,
        previous_status: params.currentComplaintStatus,
        new_status: 'Assigned',
        changed_by: params.adminUserId,
        remarks: remarksParts.join(' '),
      });

      // 5. Notify the newly assigned field worker
      let notificationSent = false;
      let notificationWarning: string | null = null;

      const message = instructions
        ? `Complaint ${params.complaintNumber} has been reassigned to you. Instructions: ${instructions}`
        : `Complaint ${params.complaintNumber} has been reassigned to you.`;

      const { error: notifError } = await supabase.from('notifications').insert({
        recipient_id: params.newWorkerId,
        complaint_id: params.complaintId,
        title: `Reassigned Task: ${params.complaintNumber}`,
        message,
        notification_type: 'ASSIGNMENT_CREATED',
        is_read: false,
      });

      if (notifError) {
        notificationWarning = notifError.message;
      } else {
        notificationSent = true;
      }

      return {
        data: {
          assignment: newAssignment,
          notificationSent,
          notificationWarning,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to reassign complaint right now.',
        errorCode: null,
        configured: true,
      };
    }
  },
};

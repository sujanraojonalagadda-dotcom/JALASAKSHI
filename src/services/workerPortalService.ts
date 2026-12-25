import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintMediaRow,
  ComplaintRow,
  ComplaintStatus,
  ComplaintStatusHistoryRow,
  MediaType,
  NotificationRow,
  ProfileRow,
  ServiceResult,
  VillageRow,
  WorkerAssignmentRow,
} from '../types/database';
import {
  isSafeHttpUrl,
  mergeTimelineEntries,
} from './complaintManagementService';

/**
 * Storage bucket expected for worker-uploaded photographs & evidence.
 * If the bucket is not created in Supabase Storage yet, uploads fail honestly
 * and remain queued in the local offline queue until configured.
 */
export const COMPLAINT_MEDIA_BUCKET = 'complaint-media';

/**
 * Strictly matches database RLS policy & enforce_complaint_status_rules trigger.
 * Workers may NEVER transition complaints to Resolved, Verified, Rejected, or
 * Duplicate Linked.
 */
export type WorkerProgressStatus =
  | 'Accepted'
  | 'Inspection Started'
  | 'Repair In Progress'
  | 'Waiting for Materials';

export interface WorkerDashboardSummary {
  newAssignments: number;
  acceptedTasks: number;
  inspectionInProgress: number;
  repairInProgress: number;
  waitingForMaterials: number;
  completionSubmissions: number;
  declinedAssignments: number;
  reassignedAssignments: number;
  unreadNotifications: number;
}

export interface WorkerTaskRecord {
  assignment: WorkerAssignmentRow;
  complaint: ComplaintRow | null;
  village: VillageRow | null;
}

export interface WorkerPortalData {
  profile: ProfileRow | null;
  village: VillageRow | null;
  villagesById: Record<string, VillageRow>;
  assignments: WorkerAssignmentRow[];
  complaintsById: Record<string, ComplaintRow>;
  activeTasks: WorkerTaskRecord[];
  historyTasks: WorkerTaskRecord[];
  notifications: NotificationRow[];
  historyRemarksByComplaint: Record<string, ComplaintStatusHistoryRow[]>;
  summary: WorkerDashboardSummary;
  lastRefreshedAt: string;
}

export interface WorkerTaskDetailBundle {
  assignment: WorkerAssignmentRow;
  complaint: ComplaintRow;
  village: VillageRow | null;
  media: ComplaintMediaRow[];
  statusHistory: ComplaintStatusHistoryRow[];
  verificationRemarks: ComplaintStatusHistoryRow[];
  instructionEntries: string[];
  taskNotifications: NotificationRow[];
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');
  return cleaned.slice(-80) || 'evidence';
}

function isNetworkFailure(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network')
  );
}

function computeWorkerSummary(
  assignments: WorkerAssignmentRow[],
  complaintsById: Record<string, ComplaintRow>,
  notifications: NotificationRow[]
): WorkerDashboardSummary {
  let newAssignments = 0;
  let acceptedTasks = 0;
  let inspectionInProgress = 0;
  let repairInProgress = 0;
  let waitingForMaterials = 0;
  let completionSubmissions = 0;
  let declinedAssignments = 0;
  let reassignedAssignments = 0;

  for (const a of assignments) {
    if (a.assignment_status === 'ASSIGNED') {
      newAssignments += 1;
      continue;
    }
    if (a.assignment_status === 'DECLINED') {
      declinedAssignments += 1;
      continue;
    }
    if (a.assignment_status === 'CANCELLED') {
      reassignedAssignments += 1;
      continue;
    }
    if (a.assignment_status === 'COMPLETED_SUBMITTED') {
      completionSubmissions += 1;
      continue;
    }

    // Active ACCEPTED assignment
    const complaint = complaintsById[a.complaint_id];
    if (!complaint || complaint.status === 'Accepted' || complaint.status === 'Assigned') {
      acceptedTasks += 1;
    } else if (complaint.status === 'Inspection Started') {
      inspectionInProgress += 1;
    } else if (
      complaint.status === 'Repair In Progress' ||
      complaint.status === 'Rework Required'
    ) {
      repairInProgress += 1;
    } else if (complaint.status === 'Waiting for Materials') {
      waitingForMaterials += 1;
    } else if (complaint.status === 'Completion Submitted') {
      completionSubmissions += 1;
    } else {
      acceptedTasks += 1;
    }
  }

  return {
    newAssignments,
    acceptedTasks,
    inspectionInProgress,
    repairInProgress,
    waitingForMaterials,
    completionSubmissions,
    declinedAssignments,
    reassignedAssignments,
    unreadNotifications: notifications.filter((n) => !n.is_read).length,
  };
}

export const workerPortalService = {
  /**
   * Loads live data strictly scoped to the authenticated FIELD_WORKER under RLS.
   * Workers can only read their own profile, own assignments, currently assigned
   * complaints, and own notifications.
   */
  async fetchPortalData(
    workerId: string
  ): Promise<ServiceResult<WorkerPortalData>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const [
        profileRes,
        villagesRes,
        assignmentsRes,
        complaintsRes,
        notificationsRes,
        historyRes,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', workerId)
          .maybeSingle(),
        supabase
          .from('villages')
          .select('*')
          .order('village_name', { ascending: true }),
        supabase
          .from('worker_assignments')
          .select('*')
          .eq('worker_id', workerId)
          .order('assigned_at', { ascending: false }),
        supabase
          .from('complaints')
          .select('*')
          .order('submitted_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('*')
          .eq('recipient_id', workerId)
          .order('created_at', { ascending: false }),
        supabase
          .from('complaint_status_history')
          .select('*')
          .order('changed_at', { ascending: false }),
      ]);

      const firstError =
        profileRes.error ||
        villagesRes.error ||
        assignmentsRes.error ||
        complaintsRes.error ||
        notificationsRes.error ||
        historyRes.error;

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

      const complaints = complaintsRes.data ?? [];
      const complaintsById: Record<string, ComplaintRow> = {};
      for (const c of complaints) {
        complaintsById[c.id] = c;
      }

      const assignments = assignmentsRes.data ?? [];
      const notifications = notificationsRes.data ?? [];

      const historyRemarksByComplaint: Record<string, ComplaintStatusHistoryRow[]> = {};
      for (const row of historyRes.data ?? []) {
        if (!row.remarks) continue;
        if (!historyRemarksByComplaint[row.complaint_id]) {
          historyRemarksByComplaint[row.complaint_id] = [];
        }
        historyRemarksByComplaint[row.complaint_id].push(row);
      }

      const activeTasks: WorkerTaskRecord[] = [];
      const historyTasks: WorkerTaskRecord[] = [];

      for (const assignment of assignments) {
        const complaint = complaintsById[assignment.complaint_id] ?? null;
        const village = complaint ? (villagesById[complaint.village_id] ?? null) : null;
        const record: WorkerTaskRecord = { assignment, complaint, village };

        if (
          assignment.assignment_status === 'ASSIGNED' ||
          assignment.assignment_status === 'ACCEPTED' ||
          assignment.assignment_status === 'COMPLETED_SUBMITTED'
        ) {
          activeTasks.push(record);
        }

        if (
          assignment.assignment_status === 'COMPLETED_SUBMITTED' ||
          assignment.assignment_status === 'DECLINED' ||
          assignment.assignment_status === 'CANCELLED'
        ) {
          historyTasks.push(record);
        }
      }

      const profile = profileRes.data ?? null;
      const village = profile?.village_id
        ? (villagesById[profile.village_id] ?? null)
        : null;

      return {
        data: {
          profile,
          village,
          villagesById,
          assignments,
          complaintsById,
          activeTasks,
          historyTasks,
          notifications,
          historyRemarksByComplaint,
          summary: computeWorkerSummary(assignments, complaintsById, notifications),
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load your field worker tasks from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Loads full authorized details for a single assigned complaint under RLS.
   * Accepts either complaint_id or assignment_id as the route identifier.
   */
  async fetchTaskDetail(
    workerId: string,
    routeId: string
  ): Promise<ServiceResult<WorkerTaskDetailBundle>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      // Find matching assignment owned by this worker (by complaint_id first, then assignment id)
      const { data: assignments, error: assignmentError } = await supabase
        .from('worker_assignments')
        .select('*')
        .eq('worker_id', workerId)
        .order('assigned_at', { ascending: false });

      if (assignmentError) {
        return {
          data: null,
          error: assignmentError.message,
          errorCode: assignmentError.code ?? null,
          configured: true,
        };
      }

      const list = assignments ?? [];
      const matchingAssignment =
        list.find(
          (a) =>
            a.complaint_id === routeId &&
            (a.assignment_status === 'ASSIGNED' ||
              a.assignment_status === 'ACCEPTED' ||
              a.assignment_status === 'COMPLETED_SUBMITTED')
        ) ??
        list.find((a) => a.complaint_id === routeId) ??
        list.find((a) => a.id === routeId) ??
        null;

      if (!matchingAssignment) {
        return {
          data: null,
          error: 'Assignment not found or you are not authorized to view this task.',
          errorCode: 'NOT_FOUND',
          configured: true,
        };
      }

      const complaintId = matchingAssignment.complaint_id;

      const [complaintRes, mediaRes, historyRes, notifRes] = await Promise.all([
        supabase
          .from('complaints')
          .select('*')
          .eq('id', complaintId)
          .maybeSingle(),
        supabase
          .from('complaint_media')
          .select('*')
          .eq('complaint_id', complaintId)
          .order('created_at', { ascending: true }),
        supabase
          .from('complaint_status_history')
          .select('*')
          .eq('complaint_id', complaintId)
          .order('changed_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('*')
          .eq('recipient_id', workerId)
          .eq('complaint_id', complaintId)
          .order('created_at', { ascending: false }),
      ]);

      const firstError =
        complaintRes.error || mediaRes.error || historyRes.error || notifRes.error;

      if (firstError) {
        return {
          data: null,
          error: firstError.message,
          errorCode: firstError.code ?? null,
          configured: true,
        };
      }

      if (!complaintRes.data) {
        return {
          data: null,
          error:
            'This complaint is no longer accessible to your account (it may have been declined or reassigned).',
          errorCode: 'COMPLAINT_RESTRICTED',
          configured: true,
        };
      }

      const complaint = complaintRes.data;
      const { data: villageData } = await supabase
        .from('villages')
        .select('*')
        .eq('id', complaint.village_id)
        .maybeSingle();

      const statusHistory = mergeTimelineEntries(historyRes.data ?? []);
      const verificationRemarks = statusHistory.filter(
        (h) => h.new_status === 'Verified' && Boolean(h.remarks?.trim())
      );

      const instructionEntries: string[] = [];
      for (const h of statusHistory) {
        if (h.new_status === 'Assigned' && h.remarks?.trim()) {
          instructionEntries.push(h.remarks.trim());
        }
      }
      const taskNotifications = notifRes.data ?? [];
      for (const n of taskNotifications) {
        if (n.notification_type === 'ASSIGNMENT_CREATED' && n.message.trim()) {
          if (!instructionEntries.some((existing) => existing === n.message.trim())) {
            instructionEntries.push(n.message.trim());
          }
        }
      }

      return {
        data: {
          assignment: matchingAssignment,
          complaint,
          village: villageData ?? null,
          media: mediaRes.data ?? [],
          statusHistory,
          verificationRemarks,
          instructionEntries,
          taskNotifications,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load task details from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Accepts an ASSIGNED task. Updates ONLY assignment_status on
   * worker_assignments (trigger sets accepted_at and locks ownership columns),
   * then transitions complaint.status to 'Accepted'.
   */
  async acceptAssignment(
    assignmentId: string,
    complaintId: string,
    workerId: string,
    remarks?: string
  ): Promise<ServiceResult<WorkerAssignmentRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data: updatedAssignment, error: assignmentError } = await supabase
        .from('worker_assignments')
        .update({ assignment_status: 'ACCEPTED' })
        .eq('id', assignmentId)
        .eq('worker_id', workerId)
        .select('*')
        .single();

      if (assignmentError || !updatedAssignment) {
        return {
          data: null,
          error: assignmentError?.message || 'Unable to accept assignment.',
          errorCode: assignmentError?.code ?? null,
          configured: true,
        };
      }

      const { error: statusError } = await supabase
        .from('complaints')
        .update({ status: 'Accepted' })
        .eq('id', complaintId);

      if (statusError) {
        return {
          data: updatedAssignment,
          error: `Assignment accepted, but complaint status could not update: ${statusError.message}`,
          errorCode: statusError.code ?? null,
          configured: true,
        };
      }

      const trimmedRemarks = remarks?.trim() || 'Assignment accepted by field worker.';
      await supabase.from('complaint_status_history').insert({
        complaint_id: complaintId,
        previous_status: 'Assigned',
        new_status: 'Accepted',
        changed_by: workerId,
        remarks: trimmedRemarks,
      });

      return {
        data: updatedAssignment,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to accept assignment right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Declines an assignment with a mandatory reason. Only updates
   * assignment_status and decline_reason; trigger populates declined_at and
   * blocks reopening.
   */
  async declineAssignment(
    assignmentId: string,
    workerId: string,
    reason: string
  ): Promise<ServiceResult<WorkerAssignmentRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      return {
        data: null,
        error: 'Please enter a reason before declining this assignment.',
        errorCode: 'REASON_REQUIRED',
        configured: true,
      };
    }

    try {
      const { data: updated, error } = await supabase
        .from('worker_assignments')
        .update({
          assignment_status: 'DECLINED',
          decline_reason: trimmedReason,
        })
        .eq('id', assignmentId)
        .eq('worker_id', workerId)
        .select('*')
        .single();

      if (error || !updated) {
        return {
          data: null,
          error: error?.message || 'Unable to decline assignment.',
          errorCode: error?.code ?? null,
          configured: true,
        };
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
        error: 'Unable to decline assignment right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Updates ONLY complaints.status to an allowed field-worker workflow status
   * and logs a companion remarks row matching the complaint's new status
   * (passes tightened policy 3C).
   */
  async updateComplaintWorkflowStatus(params: {
    complaintId: string;
    workerId: string;
    previousStatus: ComplaintStatus;
    nextStatus: WorkerProgressStatus;
    remarks: string;
  }): Promise<ServiceResult<ComplaintRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const trimmedRemarks = params.remarks.trim();
    if (params.nextStatus === 'Waiting for Materials' && !trimmedRemarks) {
      return {
        data: null,
        error: 'Please describe the required materials or reason for delay.',
        errorCode: 'REMARKS_REQUIRED',
        configured: true,
      };
    }

    try {
      const { data: updated, error: updateError } = await supabase
        .from('complaints')
        .update({ status: params.nextStatus })
        .eq('id', params.complaintId)
        .select('*')
        .single();

      if (updateError || !updated) {
        return {
          data: null,
          error: updateError?.message || 'Unable to update task status.',
          errorCode: updateError?.code ?? null,
          configured: true,
        };
      }

      if (trimmedRemarks) {
        await supabase.from('complaint_status_history').insert({
          complaint_id: params.complaintId,
          previous_status: params.previousStatus,
          new_status: params.nextStatus,
          changed_by: params.workerId,
          remarks: trimmedRemarks,
        });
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
        error: 'Unable to update complaint workflow status right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Appends a progress/inspection remark row matching the complaint's actual
   * current status (respects tightened status_history_insert policy).
   */
  async addProgressRemark(params: {
    complaintId: string;
    workerId: string;
    currentStatus: ComplaintStatus;
    remarks: string;
  }): Promise<ServiceResult<ComplaintStatusHistoryRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const trimmed = params.remarks.trim();
    if (!trimmed) {
      return {
        data: null,
        error: 'Please enter remarks before submitting.',
        errorCode: 'REMARKS_REQUIRED',
        configured: true,
      };
    }

    try {
      const { data, error } = await supabase
        .from('complaint_status_history')
        .insert({
          complaint_id: params.complaintId,
          previous_status: params.currentStatus,
          new_status: params.currentStatus,
          changed_by: params.workerId,
          remarks: trimmed,
        })
        .select('*')
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || 'Unable to save remarks.',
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
        error: 'Unable to save remarks right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Uploads an evidence file to Supabase Storage bucket `complaint-media` and
   * registers the confirmed URL in public.complaint_media. Never fakes success.
   */
  async uploadEvidenceFile(params: {
    complaintId: string;
    workerId: string;
    file: Blob;
    fileName: string;
    mimeType: string;
    mediaType: MediaType;
  }): Promise<ServiceResult<ComplaintMediaRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const safeName = sanitizeFileName(params.fileName);
    const storagePath = `${params.complaintId}/${params.workerId}/${Date.now()}_${safeName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from(COMPLAINT_MEDIA_BUCKET)
        .upload(storagePath, params.file, {
          contentType: params.mimeType || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) {
        const lower = uploadError.message.toLowerCase();
        const friendly = lower.includes('bucket')
          ? `Supabase Storage bucket "${COMPLAINT_MEDIA_BUCKET}" is not configured yet. Evidence remains queued locally.`
          : uploadError.message;
        return {
          data: null,
          error: friendly,
          errorCode: isNetworkFailure(uploadError.message) ? 'NETWORK_ERROR' : 'STORAGE_ERROR',
          configured: true,
        };
      }

      const { data: publicUrlData } = supabase.storage
        .from(COMPLAINT_MEDIA_BUCKET)
        .getPublicUrl(storagePath);

      const fileUrl = publicUrlData?.publicUrl;
      if (!fileUrl || !isSafeHttpUrl(fileUrl)) {
        return {
          data: null,
          error: 'Storage upload succeeded, but no valid file URL was returned.',
          errorCode: 'MISSING_URL',
          configured: true,
        };
      }

      const { data: mediaRow, error: insertError } = await supabase
        .from('complaint_media')
        .insert({
          complaint_id: params.complaintId,
          media_type: params.mediaType,
          file_url: fileUrl,
          uploaded_by: params.workerId,
        })
        .select('*')
        .single();

      if (insertError || !mediaRow) {
        return {
          data: null,
          error: insertError?.message || 'Unable to register uploaded evidence record.',
          errorCode: insertError?.code ?? null,
          configured: true,
        };
      }

      return {
        data: mediaRow,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Network error while uploading evidence. Item kept in pending queue.',
        errorCode: 'NETWORK_ERROR',
        configured: true,
      };
    }
  },

  /**
   * Registers an already-hosted HTTPS/HTTP evidence URL in public.complaint_media.
   */
  async addEvidenceByUrl(params: {
    complaintId: string;
    workerId: string;
    fileUrl: string;
    mediaType: MediaType;
  }): Promise<ServiceResult<ComplaintMediaRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const trimmedUrl = params.fileUrl.trim();
    if (!isSafeHttpUrl(trimmedUrl)) {
      return {
        data: null,
        error: 'Enter a valid http:// or https:// evidence URL.',
        errorCode: 'INVALID_URL',
        configured: true,
      };
    }

    try {
      const { data, error } = await supabase
        .from('complaint_media')
        .insert({
          complaint_id: params.complaintId,
          media_type: params.mediaType,
          file_url: trimmedUrl,
          uploaded_by: params.workerId,
        })
        .select('*')
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || 'Unable to save evidence link.',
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
        error: 'Unable to save evidence link right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Submits work completion strictly to 'Completion Submitted' /
   * 'COMPLETED_SUBMITTED' (NEVER 'Resolved'). Runs in trigger-safe order:
   *   1. complaints.status -> 'Completion Submitted'
   *   2. complaint_status_history remark matching 'Completion Submitted'
   *   3. worker_assignments.assignment_status -> 'COMPLETED_SUBMITTED'
   */
  async submitCompletion(params: {
    assignmentId: string;
    complaintId: string;
    workerId: string;
    previousComplaintStatus: ComplaintStatus;
    completionRemarks: string;
  }): Promise<ServiceResult<WorkerAssignmentRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const trimmed = params.completionRemarks.trim();
    if (!trimmed) {
      return {
        data: null,
        error: 'Completion remarks are required before submitting.',
        errorCode: 'REMARKS_REQUIRED',
        configured: true,
      };
    }

    try {
      if (params.previousComplaintStatus !== 'Completion Submitted') {
        const { error: statusError } = await supabase
          .from('complaints')
          .update({ status: 'Completion Submitted' })
          .eq('id', params.complaintId);

        if (statusError) {
          return {
            data: null,
            error: `Unable to submit complaint completion: ${statusError.message}`,
            errorCode: statusError.code ?? null,
            configured: true,
          };
        }
      }

      await supabase.from('complaint_status_history').insert({
        complaint_id: params.complaintId,
        previous_status: params.previousComplaintStatus,
        new_status: 'Completion Submitted',
        changed_by: params.workerId,
        remarks: `Completion submitted: ${trimmed}`,
      });

      const { data: updatedAssignment, error: assignmentError } = await supabase
        .from('worker_assignments')
        .update({ assignment_status: 'COMPLETED_SUBMITTED' })
        .eq('id', params.assignmentId)
        .eq('worker_id', params.workerId)
        .select('*')
        .single();

      if (assignmentError || !updatedAssignment) {
        return {
          data: null,
          error:
            assignmentError?.message ||
            'Complaint updated, but assignment status could not be finalized.',
          errorCode: assignmentError?.code ?? null,
          configured: true,
        };
      }

      return {
        data: updatedAssignment,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to submit completion right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Marks a single notification owned by the worker as read.
   * Updates ONLY is_read to satisfy trg_notifications_prevent_tampering.
   */
  async markNotificationRead(
    notificationId: string,
    workerId: string
  ): Promise<ServiceResult<NotificationRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('recipient_id', workerId)
        .select('*')
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || 'Unable to mark notification as read.',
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
        error: 'Unable to update notification right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async markAllNotificationsRead(
    workerId: string
  ): Promise<ServiceResult<number>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', workerId)
        .eq('is_read', false)
        .select('id');

      if (error) {
        return {
          data: null,
          error: error.message,
          errorCode: error.code ?? null,
          configured: true,
        };
      }

      return {
        data: data?.length ?? 0,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to update notifications right now.',
        errorCode: null,
        configured: true,
      };
    }
  },
};

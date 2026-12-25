import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintInsert,
  ComplaintMediaRow,
  ComplaintRow,
  ComplaintStatus,
  ComplaintStatusHistoryRow,
  ServiceResult,
  WorkerAssignmentRow,
} from '../types/database';

export interface ComplaintQueryFilters {
  status?: ComplaintStatus;
  villageId?: string;
  limit?: number;
}

export interface ComplaintStatusSummary {
  total: number;
  pendingVerification: number;
  assigned: number;
  inProgress: number;
  resolved: number;
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

export const complaintService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async listComplaints(
    filters: ComplaintQueryFilters = {}
  ): Promise<ServiceResult<ComplaintRow[]>> {
    if (!supabase) return NOT_CONFIGURED();

    let query = supabase
      .from('complaints')
      .select('*')
      .order('submitted_at', { ascending: false });

    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.villageId) {
      query = query.eq('village_id', filters.villageId);
    }
    if (typeof filters.limit === 'number' && filters.limit > 0) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async getComplaintById(
    complaintId: string
  ): Promise<ServiceResult<ComplaintRow>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .eq('id', complaintId)
      .maybeSingle();

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async createComplaint(
    payload: ComplaintInsert
  ): Promise<ServiceResult<ComplaintRow>> {
    if (!supabase) return NOT_CONFIGURED();

    // Enforce initial status at application boundary as well as DB trigger.
    const sanitizedPayload: ComplaintInsert = {
      ...payload,
      status: 'Submitted',
    };

    const { data, error } = await supabase
      .from('complaints')
      .insert(sanitizedPayload)
      .select('*')
      .single();

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  /**
   * Updates complaint status. Database triggers and RLS strictly enforce which
   * roles may transition to each status and automatically append to
   * complaint_status_history.
   */
  async updateComplaintStatus(
    complaintId: string,
    newStatus: ComplaintStatus
  ): Promise<ServiceResult<ComplaintRow>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('complaints')
      .update({ status: newStatus })
      .eq('id', complaintId)
      .select('*')
      .single();

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async getStatusHistory(
    complaintId: string
  ): Promise<ServiceResult<ComplaintStatusHistoryRow[]>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('complaint_status_history')
      .select('*')
      .eq('complaint_id', complaintId)
      .order('changed_at', { ascending: false });

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async listComplaintMedia(
    complaintId: string
  ): Promise<ServiceResult<ComplaintMediaRow[]>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('complaint_media')
      .select('*')
      .eq('complaint_id', complaintId)
      .order('created_at', { ascending: false });

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async listWorkerAssignments(
    complaintId?: string
  ): Promise<ServiceResult<WorkerAssignmentRow[]>> {
    if (!supabase) return NOT_CONFIGURED();

    let query = supabase
      .from('worker_assignments')
      .select('*')
      .order('assigned_at', { ascending: false });

    if (complaintId) {
      query = query.eq('complaint_id', complaintId);
    }

    const { data, error } = await query;
    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async getStatusSummary(): Promise<ServiceResult<ComplaintStatusSummary>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('complaints')
      .select('status');

    if (error) {
      return { data: null, error: error.message, configured: true };
    }

    const rows = data ?? [];
    const summary: ComplaintStatusSummary = {
      total: rows.length,
      pendingVerification: rows.filter(
        (r) =>
          r.status === 'Submitted' ||
          r.status === 'Pending Verification' ||
          r.status === 'Clarification Required'
      ).length,
      assigned: rows.filter(
        (r) => r.status === 'Assigned' || r.status === 'Accepted'
      ).length,
      inProgress: rows.filter(
        (r) =>
          r.status === 'Inspection Started' ||
          r.status === 'Repair In Progress' ||
          r.status === 'Waiting for Materials' ||
          r.status === 'Completion Submitted' ||
          r.status === 'Rework Required'
      ).length,
      resolved: rows.filter((r) => r.status === 'Resolved').length,
    };

    return { data: summary, error: null, configured: true };
  },
};

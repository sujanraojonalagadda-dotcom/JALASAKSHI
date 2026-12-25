import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintMediaRow,
  ComplaintRow,
  ComplaintStatusHistoryRow,
  MediaType,
  NotificationRow,
  ProfileRow,
  ServiceResult,
  VillageRow,
  WaterSupplyScheduleRow,
} from '../types/database';
import {
  isSafeHttpUrl,
  mergeTimelineEntries,
} from './complaintManagementService';
import {
  makeCitizenId,
  type CitizenQueuedMedia,
} from './citizenOfflineQueue';

export const CITIZEN_MEDIA_BUCKET = 'complaint-media';

export interface CitizenDashboardSummary {
  totalComplaints: number;
  pendingComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  unreadNotifications: number;
}

export interface CitizenPortalData {
  profile: ProfileRow | null;
  village: VillageRow | null;
  allVillages: VillageRow[];
  villagesById: Record<string, VillageRow>;
  complaints: ComplaintRow[];
  recentUpdates: ComplaintStatusHistoryRow[];
  schedules: WaterSupplyScheduleRow[];
  notifications: NotificationRow[];
  summary: CitizenDashboardSummary;
  lastRefreshedAt: string;
}

export interface CitizenComplaintDetailBundle {
  complaint: ComplaintRow;
  village: VillageRow | null;
  media: ComplaintMediaRow[];
  statusHistory: ComplaintStatusHistoryRow[];
}

export interface SubmitCitizenComplaintInput {
  clientComplaintId?: string;
  citizenId: string;
  villageId: string;
  category: string;
  description: string;
  problemDate?: string;
  problemTime?: string;
  ward?: string;
  habitation?: string;
  landmark?: string;
  latitude: number | null;
  longitude: number | null;
  mediaItems?: CitizenQueuedMedia[];
}

export interface SubmitCitizenComplaintResult {
  complaint: ComplaintRow;
  uploadedMediaCount: number;
  failedMediaCount: number;
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

const PENDING_STATUSES = new Set([
  'Submitted',
  'Pending Verification',
  'Clarification Required',
]);
const CLOSED_NON_PROGRESS_STATUSES = new Set([
  'Resolved',
  'Rejected',
  'Duplicate Linked',
]);

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');
  return cleaned.slice(-80) || 'evidence';
}

function isDuplicateKeyError(
  code: string | null | undefined,
  message: string
): boolean {
  const lower = message.toLowerCase();
  return code === '23505' || lower.includes('duplicate key');
}

export function buildCitizenLandmark(params: {
  ward?: string;
  habitation?: string;
  landmark?: string;
}): string | null {
  const parts: string[] = [];
  if (params.ward?.trim()) parts.push(`Ward: ${params.ward.trim()}`);
  if (params.habitation?.trim()) {
    parts.push(`Habitation: ${params.habitation.trim()}`);
  }
  if (params.landmark?.trim()) parts.push(params.landmark.trim());
  return parts.length > 0 ? parts.join(' | ') : null;
}

export function buildCitizenDescription(params: {
  category: string;
  description: string;
  problemDate?: string;
  problemTime?: string;
}): string {
  const cleanDesc = params.description.trim();
  const whenParts: string[] = [];
  if (params.problemDate?.trim()) whenParts.push(params.problemDate.trim());
  if (params.problemTime?.trim()) whenParts.push(params.problemTime.trim());
  const whenSuffix =
    whenParts.length > 0 ? ` (Problem noticed: ${whenParts.join(' ')})` : '';

  if (cleanDesc) {
    return `${cleanDesc}${whenSuffix}`;
  }
  return `No typed description provided (${params.category}).${whenSuffix}`;
}

function computeSummary(
  complaints: ComplaintRow[],
  notifications: NotificationRow[]
): CitizenDashboardSummary {
  let pendingComplaints = 0;
  let inProgressComplaints = 0;
  let resolvedComplaints = 0;

  for (const c of complaints) {
    if (c.status === 'Resolved') {
      resolvedComplaints += 1;
    } else if (PENDING_STATUSES.has(c.status)) {
      pendingComplaints += 1;
    } else if (!CLOSED_NON_PROGRESS_STATUSES.has(c.status)) {
      inProgressComplaints += 1;
    }
  }

  return {
    totalComplaints: complaints.length,
    pendingComplaints,
    inProgressComplaints,
    resolvedComplaints,
    unreadNotifications: notifications.filter((n) => !n.is_read).length,
  };
}

export const citizenPortalService = {
  /**
   * Loads live data strictly scoped to the authenticated ACTIVE CITIZEN.
   * Never queries audit_logs, worker_assignments, or other citizens' records.
   */
  async fetchPortalData(
    citizenId: string
  ): Promise<ServiceResult<CitizenPortalData>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const [
        profileRes,
        villagesRes,
        complaintsRes,
        historyRes,
        notificationsRes,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', citizenId)
          .maybeSingle(),
        supabase
          .from('villages')
          .select('*')
          .order('village_name', { ascending: true }),
        supabase
          .from('complaints')
          .select('*')
          .eq('citizen_id', citizenId)
          .order('submitted_at', { ascending: false }),
        supabase
          .from('complaint_status_history')
          .select('*')
          .order('changed_at', { ascending: false })
          .limit(30),
        supabase
          .from('notifications')
          .select('*')
          .eq('recipient_id', citizenId)
          .order('created_at', { ascending: false }),
      ]);

      const firstError =
        profileRes.error ||
        villagesRes.error ||
        complaintsRes.error ||
        historyRes.error ||
        notificationsRes.error;

      if (firstError) {
        return {
          data: null,
          error: firstError.message,
          errorCode: firstError.code ?? null,
          configured: true,
        };
      }

      const profile = profileRes.data ?? null;
      if (
        !profile ||
        profile.role !== 'CITIZEN' ||
        profile.account_status !== 'ACTIVE'
      ) {
        return {
          data: null,
          error: 'Only active citizen accounts can access this portal.',
          errorCode: 'ACCOUNT_RESTRICTED',
          configured: true,
        };
      }

      const allVillages = villagesRes.data ?? [];
      const villagesById: Record<string, VillageRow> = {};
      for (const v of allVillages) {
        villagesById[v.id] = v;
      }

      const village = profile.village_id
        ? (villagesById[profile.village_id] ?? null)
        : null;

      let schedules: WaterSupplyScheduleRow[] = [];
      if (profile.village_id) {
        const { data: schedData, error: schedError } = await supabase
          .from('water_supply_schedules')
          .select('*')
          .eq('village_id', profile.village_id)
          .order('supply_day', { ascending: true })
          .order('start_time', { ascending: true });

        if (schedError) {
          return {
            data: null,
            error: schedError.message,
            errorCode: schedError.code ?? null,
            configured: true,
          };
        }
        schedules = schedData ?? [];
      }

      const complaints = complaintsRes.data ?? [];
      const ownedComplaintIds = new Set(complaints.map((c) => c.id));
      const recentUpdates = (historyRes.data ?? [])
        .filter((h) => ownedComplaintIds.has(h.complaint_id))
        .slice(0, 6);

      const notifications = notificationsRes.data ?? [];

      return {
        data: {
          profile,
          village,
          allVillages,
          villagesById,
          complaints,
          recentUpdates,
          schedules,
          notifications,
          summary: computeSummary(complaints, notifications),
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load your citizen portal data right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Loads one complaint owned by the authenticated citizen under RLS.
   * Never exposes internal audit logs or private worker details.
   */
  async fetchComplaintDetail(
    citizenId: string,
    complaintId: string
  ): Promise<ServiceResult<CitizenComplaintDetailBundle>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const [complaintRes, mediaRes, historyRes] = await Promise.all([
        supabase
          .from('complaints')
          .select('*')
          .eq('id', complaintId)
          .eq('citizen_id', citizenId)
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
      ]);

      const firstError =
        complaintRes.error || mediaRes.error || historyRes.error;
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
            'Complaint not found or you do not have permission to view it.',
          errorCode: 'NOT_FOUND',
          configured: true,
        };
      }

      const complaint = complaintRes.data;
      const { data: villageData } = await supabase
        .from('villages')
        .select('*')
        .eq('id', complaint.village_id)
        .maybeSingle();

      return {
        data: {
          complaint,
          village: villageData ?? null,
          media: mediaRes.data ?? [],
          statusHistory: mergeTimelineEntries(historyRes.data ?? []),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load complaint details right now.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async uploadEvidenceFile(params: {
    complaintId: string;
    citizenId: string;
    file: Blob;
    fileName: string;
    mimeType: string;
    mediaType: MediaType;
  }): Promise<ServiceResult<ComplaintMediaRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const safeName = sanitizeFileName(params.fileName);
    const storagePath = `${params.complaintId}/${params.citizenId}/${Date.now()}_${safeName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from(CITIZEN_MEDIA_BUCKET)
        .upload(storagePath, params.file, {
          contentType: params.mimeType || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) {
        return {
          data: null,
          error: uploadError.message,
          errorCode: 'STORAGE_ERROR',
          configured: true,
        };
      }

      const { data: urlData } = supabase.storage
        .from(CITIZEN_MEDIA_BUCKET)
        .getPublicUrl(storagePath);

      const fileUrl = urlData?.publicUrl;
      if (!fileUrl || !isSafeHttpUrl(fileUrl)) {
        return {
          data: null,
          error: 'Uploaded file did not return a valid URL.',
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
          uploaded_by: params.citizenId,
        })
        .select('*')
        .single();

      if (insertError || !mediaRow) {
        return {
          data: null,
          error: insertError?.message || 'Unable to save media record.',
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
        error: 'Unable to upload photo or voice note right now.',
        errorCode: 'NETWORK_ERROR',
        configured: true,
      };
    }
  },

  /**
   * Submits a citizen complaint strictly under RLS with status='Submitted',
   * citizen_id=auth.uid(), reporting_method='WEB', and priority='MEDIUM'.
   * Uses a pre-generated UUID to prevent duplicates on retry.
   */
  async submitCitizenComplaint(
    input: SubmitCitizenComplaintInput
  ): Promise<ServiceResult<SubmitCitizenComplaintResult>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const cleanCategory = input.category.trim();
    if (!cleanCategory) {
      return {
        data: null,
        error: 'Please select a water problem.',
        errorCode: 'MISSING_CATEGORY',
        configured: true,
      };
    }

    if (!input.villageId) {
      return {
        data: null,
        error: 'Please choose your village.',
        errorCode: 'MISSING_VILLAGE',
        configured: true,
      };
    }

    const complaintId = input.clientComplaintId || makeCitizenId();

    try {
      const { data: authUser, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authUser?.user || authUser.user.id !== input.citizenId) {
        return {
          data: null,
          error: 'Please sign in again to submit your complaint.',
          errorCode: 'UNAUTHENTICATED',
          configured: true,
        };
      }

      const hasCoords =
        typeof input.latitude === 'number' &&
        typeof input.longitude === 'number' &&
        Number.isFinite(input.latitude) &&
        Number.isFinite(input.longitude) &&
        input.latitude >= -90 &&
        input.latitude <= 90 &&
        input.longitude >= -180 &&
        input.longitude <= 180;

      const descriptionForDb = buildCitizenDescription({
        category: cleanCategory,
        description: input.description,
        problemDate: input.problemDate,
        problemTime: input.problemTime,
      });

      const landmarkForDb = buildCitizenLandmark({
        ward: input.ward,
        habitation: input.habitation,
        landmark: input.landmark,
      });

      let complaintRow: ComplaintRow | null = null;

      const { data: inserted, error: insertError } = await supabase
        .from('complaints')
        .insert({
          id: complaintId,
          citizen_id: authUser.user.id,
          village_id: input.villageId,
          complaint_category: cleanCategory,
          description: descriptionForDb,
          reporting_method: 'WEB',
          latitude: hasCoords ? input.latitude : null,
          longitude: hasCoords ? input.longitude : null,
          landmark: landmarkForDb,
          priority: 'MEDIUM',
          status: 'Submitted',
        })
        .select('*')
        .single();

      if (insertError) {
        if (isDuplicateKeyError(insertError.code, insertError.message)) {
          const { data: existing, error: fetchExistingErr } = await supabase
            .from('complaints')
            .select('*')
            .eq('id', complaintId)
            .eq('citizen_id', authUser.user.id)
            .single();

          if (fetchExistingErr || !existing) {
            return {
              data: null,
              error:
                'This complaint could not be confirmed yet. Please check My Complaints.',
              errorCode: insertError.code ?? 'DUPLICATE_CHECK_FAILED',
              configured: true,
            };
          }
          complaintRow = existing;
        } else {
          return {
            data: null,
            error: insertError.message,
            errorCode: insertError.code ?? null,
            configured: true,
          };
        }
      } else {
        complaintRow = inserted;
      }

      if (!complaintRow) {
        return {
          data: null,
          error: 'Could not confirm complaint submission with the server.',
          errorCode: 'CONFIRM_FAILED',
          configured: true,
        };
      }

      let uploadedMediaCount = 0;
      let failedMediaCount = 0;

      for (const item of input.mediaItems ?? []) {
        if (item.uploaded) {
          uploadedMediaCount += 1;
          continue;
        }
        const mediaRes = await citizenPortalService.uploadEvidenceFile({
          complaintId: complaintRow.id,
          citizenId: authUser.user.id,
          file: item.blob,
          fileName: item.fileName,
          mimeType: item.mimeType,
          mediaType: item.mediaType,
        });
        if (mediaRes.error || !mediaRes.data) {
          failedMediaCount += 1;
        } else {
          uploadedMediaCount += 1;
        }
      }

      return {
        data: {
          complaint: complaintRow,
          uploadedMediaCount,
          failedMediaCount,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error:
          'Unable to reach the server right now. Your report is saved on this device.',
        errorCode: 'NETWORK_ERROR',
        configured: true,
      };
    }
  },

  async markNotificationRead(
    notificationId: string,
    citizenId: string
  ): Promise<ServiceResult<NotificationRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('recipient_id', citizenId)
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
    citizenId: string
  ): Promise<ServiceResult<number>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', citizenId)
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

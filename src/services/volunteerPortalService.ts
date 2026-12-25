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
  VolunteerAssistanceRow,
} from '../types/database';
import {
  isSafeHttpUrl,
  mergeTimelineEntries,
} from './complaintManagementService';
import {
  generateUuidV4,
  type VolunteerQueuedMedia,
} from './volunteerOfflineQueue';

export const VOLUNTEER_MEDIA_BUCKET = 'complaint-media';

export const VOLUNTEER_ASSISTANCE_TYPE = 'VOLUNTEER_ASSISTED_WITH_CONSENT';

export type VolunteerCategoryKey =
  | 'NO_WATER_SUPPLY'
  | 'IRREGULAR_WATER_SUPPLY'
  | 'PIPELINE_LEAKAGE'
  | 'CONTAMINATED_WATER'
  | 'DAMAGED_PUBLIC_TAP'
  | 'BOREWELL_PROBLEM'
  | 'OTHER';

export const VOLUNTEER_CATEGORY_VALUES: Record<VolunteerCategoryKey, string> = {
  NO_WATER_SUPPLY: 'No water supply',
  IRREGULAR_WATER_SUPPLY: 'Irregular water supply',
  PIPELINE_LEAKAGE: 'Pipeline leakage',
  CONTAMINATED_WATER: 'Contaminated-looking water',
  DAMAGED_PUBLIC_TAP: 'Damaged public tap',
  BOREWELL_PROBLEM: 'Borewell problem',
  OTHER: 'Other',
};

export interface VolunteerDashboardSummary {
  totalAssisted: number;
  submittedToday: number;
  awaitingVerification: number;
  clarificationRequired: number;
  unreadNotifications: number;
}

export interface VolunteerAssistedRecord {
  assistance: VolunteerAssistanceRow;
  complaint: ComplaintRow | null;
  village: VillageRow | null;
}

export interface VolunteerPortalData {
  profile: ProfileRow | null;
  village: VillageRow | null;
  villagesById: Record<string, VillageRow>;
  records: VolunteerAssistedRecord[];
  notifications: NotificationRow[];
  summary: VolunteerDashboardSummary;
  lastRefreshedAt: string;
}

export interface VolunteerComplaintDetailBundle {
  assistance: VolunteerAssistanceRow;
  complaint: ComplaintRow;
  village: VillageRow | null;
  media: ComplaintMediaRow[];
  statusHistory: ComplaintStatusHistoryRow[];
  notifications: NotificationRow[];
}

export interface SubmitAssistedComplaintInput {
  clientComplaintId?: string;
  complaintRowCreated?: boolean;
  assistanceLinkCreated?: boolean;
  volunteerId: string;
  villageId: string;
  residentName: string;
  residentMobile: string;
  wardHabitation: string;
  landmark: string;
  category: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  consentConfirmed: boolean;
  consentConfirmedAt: string | null;
  mediaItems?: VolunteerQueuedMedia[];
}

export interface SubmitAssistedComplaintResult {
  complaint: ComplaintRow;
  assistance: VolunteerAssistanceRow;
  uploadedMediaCount: number;
  failedMediaItems: Array<{ id: string; fileName: string; error: string }>;
  complaintRowCreated: boolean;
  assistanceLinkCreated: boolean;
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

const MOBILE_PATTERN = /^[6-9]\d{9}$/;

export function normalizeResidentMobile(raw: string): string {
  return raw.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
}

export function isValidOptionalMobile(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return MOBILE_PATTERN.test(normalizeResidentMobile(trimmed));
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_');
  return cleaned.slice(-80) || 'evidence';
}

function isDuplicateKeyError(code: string | null | undefined, message: string): boolean {
  const lower = message.toLowerCase();
  return code === '23505' || lower.includes('duplicate key');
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

function isSameLocalDay(isoDate: string): boolean {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  return (
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate()
  );
}

export function buildCombinedLandmark(
  wardHabitation: string,
  landmark: string
): string | null {
  const cleanWard = wardHabitation.trim();
  const cleanLandmark = landmark.trim();
  if (cleanWard && cleanLandmark) {
    return `Ward/Habitation: ${cleanWard} | Landmark: ${cleanLandmark}`;
  }
  if (cleanWard) {
    return `Ward/Habitation: ${cleanWard}`;
  }
  if (cleanLandmark) {
    return cleanLandmark;
  }
  return null;
}

export function getVerificationStatusCategory(
  status: ComplaintStatus
): 'pending' | 'clarification' | 'rejected' | 'duplicate' | 'verified' {
  if (status === 'Submitted' || status === 'Pending Verification') {
    return 'pending';
  }
  if (status === 'Clarification Required') {
    return 'clarification';
  }
  if (status === 'Rejected') {
    return 'rejected';
  }
  if (status === 'Duplicate Linked') {
    return 'duplicate';
  }
  return 'verified';
}

function computeSummary(
  records: VolunteerAssistedRecord[],
  notifications: NotificationRow[]
): VolunteerDashboardSummary {
  let submittedToday = 0;
  let awaitingVerification = 0;
  let clarificationRequired = 0;

  for (const r of records) {
    const submittedAt = r.complaint?.submitted_at ?? r.assistance.created_at;
    if (isSameLocalDay(submittedAt)) {
      submittedToday += 1;
    }
    const status = r.complaint?.status;
    if (status === 'Submitted' || status === 'Pending Verification') {
      awaitingVerification += 1;
    } else if (status === 'Clarification Required') {
      clarificationRequired += 1;
    }
  }

  return {
    totalAssisted: records.length,
    submittedToday,
    awaitingVerification,
    clarificationRequired,
    unreadNotifications: notifications.filter((n) => !n.is_read).length,
  };
}

export const volunteerPortalService = {
  /**
   * Loads live volunteer data strictly scoped to the authenticated
   * VILLAGE_VOLUNTEER (and verifies ACTIVE status) under RLS.
   */
  async fetchPortalData(
    volunteerId: string
  ): Promise<ServiceResult<VolunteerPortalData>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const [profileRes, villagesRes, assistanceRes, complaintsRes, notificationsRes] =
        await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('id', volunteerId)
            .maybeSingle(),
          supabase
            .from('villages')
            .select('*')
            .order('village_name', { ascending: true }),
          supabase
            .from('volunteer_assistance')
            .select('*')
            .eq('volunteer_id', volunteerId)
            .order('created_at', { ascending: false }),
          supabase
            .from('complaints')
            .select('*')
            .order('submitted_at', { ascending: false }),
          supabase
            .from('notifications')
            .select('*')
            .eq('recipient_id', volunteerId)
            .order('created_at', { ascending: false }),
        ]);

      const firstError =
        profileRes.error ||
        villagesRes.error ||
        assistanceRes.error ||
        complaintsRes.error ||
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
      if (!profile || profile.role !== 'VILLAGE_VOLUNTEER' || profile.account_status !== 'ACTIVE') {
        return {
          data: null,
          error: 'Only active village volunteer accounts can access this portal.',
          errorCode: 'ACCOUNT_RESTRICTED',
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

      const records: VolunteerAssistedRecord[] = (assistanceRes.data ?? []).map(
        (assistance) => {
          const complaint = complaintsById[assistance.complaint_id] ?? null;
          const village = complaint
            ? (villagesById[complaint.village_id] ?? null)
            : null;
          return { assistance, complaint, village };
        }
      );

      const notifications = notificationsRes.data ?? [];
      const village = profile.village_id
        ? (villagesById[profile.village_id] ?? null)
        : null;

      return {
        data: {
          profile,
          village,
          villagesById,
          records,
          notifications,
          summary: computeSummary(records, notifications),
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load village volunteer data from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Loads a single complaint assisted by this volunteer under RLS.
   * Refuses access if no volunteer_assistance row connects this volunteer.
   */
  async fetchComplaintDetail(
    volunteerId: string,
    complaintId: string
  ): Promise<ServiceResult<VolunteerComplaintDetailBundle>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data: assistance, error: assistanceError } = await supabase
        .from('volunteer_assistance')
        .select('*')
        .eq('volunteer_id', volunteerId)
        .eq('complaint_id', complaintId)
        .maybeSingle();

      if (assistanceError) {
        return {
          data: null,
          error: assistanceError.message,
          errorCode: assistanceError.code ?? null,
          configured: true,
        };
      }

      if (!assistance) {
        return {
          data: null,
          error:
            'Complaint record not found or you are not authorized to view this report.',
          errorCode: 'NOT_FOUND',
          configured: true,
        };
      }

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
          .eq('recipient_id', volunteerId)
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
          error: 'Complaint details are currently unavailable.',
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
          assistance,
          complaint,
          village: villageData ?? null,
          media: mediaRes.data ?? [],
          statusHistory: mergeTimelineEntries(historyRes.data ?? []),
          notifications: notifRes.data ?? [],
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

  /**
   * Uploads one evidence file (photo or audio) to Storage bucket `complaint-media`
   * and registers the confirmed row in public.complaint_media.
   */
  async uploadEvidenceFile(params: {
    complaintId: string;
    volunteerId: string;
    file: Blob;
    fileName: string;
    mimeType: string;
    mediaType: MediaType;
  }): Promise<ServiceResult<ComplaintMediaRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const safeName = sanitizeFileName(params.fileName);
    const storagePath = `${params.complaintId}/${params.volunteerId}/${Date.now()}_${safeName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from(VOLUNTEER_MEDIA_BUCKET)
        .upload(storagePath, params.file, {
          contentType: params.mimeType || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) {
        const lower = uploadError.message.toLowerCase();
        const friendly = lower.includes('bucket')
          ? `Supabase Storage bucket "${VOLUNTEER_MEDIA_BUCKET}" is not configured yet.`
          : uploadError.message;
        return {
          data: null,
          error: friendly,
          errorCode: isNetworkFailure(uploadError.message)
            ? 'NETWORK_ERROR'
            : 'STORAGE_ERROR',
          configured: true,
        };
      }

      const { data: publicUrlData } = supabase.storage
        .from(VOLUNTEER_MEDIA_BUCKET)
        .getPublicUrl(storagePath);

      const fileUrl = publicUrlData?.publicUrl;
      if (!fileUrl || !isSafeHttpUrl(fileUrl)) {
        return {
          data: null,
          error: 'Storage upload finished, but no valid URL was returned.',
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
          uploaded_by: params.volunteerId,
        })
        .select('*')
        .single();

      if (insertError || !mediaRow) {
        return {
          data: null,
          error:
            insertError?.message ||
            'Unable to save media record for this complaint.',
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
        error: 'Network error while uploading evidence file.',
        errorCode: 'NETWORK_ERROR',
        configured: true,
      };
    }
  },

  /**
   * Registers an assisted complaint in strict RLS-safe order:
   * 1. Verify active session & volunteer role + village restriction + explicit resident consent.
   * 2. Insert public.complaints with pre-generated UUID and NO `.select()` (because
   *    complaints_select_by_role checks is_volunteer_for_complaint(id) which is
   *    only true AFTER volunteer_assistance is inserted!).
   * 3. Insert public.volunteer_assistance linking volunteer_id and complaint_id.
   * 4. SELECT public.complaints by id to confirm and retrieve server-generated complaint_number.
   * 5. Upload optional photo/audio items to complaint_media (only after assistance link exists).
   *
   * Never returns a fake complaint number or silent success.
   */
  async submitAssistedComplaint(
    input: SubmitAssistedComplaintInput
  ): Promise<ServiceResult<SubmitAssistedComplaintResult> & {
    complaintRowCreated?: boolean;
    assistanceLinkCreated?: boolean;
    clientComplaintId?: string;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    if (!input.consentConfirmed || !input.consentConfirmedAt) {
      return {
        data: null,
        error: 'Resident consent confirmation is required before submitting.',
        errorCode: 'CONSENT_REQUIRED',
        configured: true,
      };
    }

    const cleanName = input.residentName.trim();
    if (!cleanName) {
      return {
        data: null,
        error: 'Resident name is required.',
        errorCode: 'MISSING_NAME',
        configured: true,
      };
    }

    if (!isValidOptionalMobile(input.residentMobile)) {
      return {
        data: null,
        error: 'Enter a valid 10-digit Indian mobile number or leave it blank.',
        errorCode: 'INVALID_MOBILE',
        configured: true,
      };
    }

    const cleanCategory = input.category.trim();
    if (!cleanCategory) {
      return {
        data: null,
        error: 'Please select a complaint category.',
        errorCode: 'MISSING_CATEGORY',
        configured: true,
      };
    }

    const clientComplaintId = input.clientComplaintId || generateUuidV4();
    let complaintRowCreated = Boolean(input.complaintRowCreated);
    let assistanceLinkCreated = Boolean(input.assistanceLinkCreated);

    try {
      // Double-check live authenticated identity & assigned village from Supabase
      const { data: authUserData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authUserData?.user) {
        return {
          data: null,
          error: 'Your sign-in session has expired. Please sign in again.',
          errorCode: 'UNAUTHENTICATED',
          configured: true,
        };
      }

      const authenticatedUid = authUserData.user.id;
      if (authenticatedUid !== input.volunteerId) {
        return {
          data: null,
          error: 'Volunteer identity mismatch with active session.',
          errorCode: 'IDENTITY_MISMATCH',
          configured: true,
        };
      }

      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('id, role, account_status, village_id')
        .eq('id', authenticatedUid)
        .maybeSingle();

      if (profileErr || !profile) {
        return {
          data: null,
          error: profileErr?.message || 'Unable to verify volunteer profile.',
          errorCode: profileErr?.code ?? 'PROFILE_ERROR',
          configured: true,
        };
      }

      if (profile.role !== 'VILLAGE_VOLUNTEER' || profile.account_status !== 'ACTIVE') {
        return {
          data: null,
          error: 'Only active village volunteers can register assisted complaints.',
          errorCode: 'FORBIDDEN_ROLE',
          configured: true,
        };
      }

      if (profile.village_id && input.villageId !== profile.village_id) {
        return {
          data: null,
          error:
            'You can only register assisted complaints for your assigned village.',
          errorCode: 'VILLAGE_RESTRICTED',
          configured: true,
        };
      }

      const targetVillageId = profile.village_id || input.villageId;
      if (!targetVillageId) {
        return {
          data: null,
          error: 'No assigned village is linked to this complaint.',
          errorCode: 'MISSING_VILLAGE',
          configured: true,
        };
      }

      const cleanDescription = input.description.trim();
      const descriptionForDb =
        cleanDescription.length > 0
          ? cleanDescription
          : `No additional description provided (category: ${cleanCategory}).`;

      const hasCoords =
        typeof input.latitude === 'number' &&
        typeof input.longitude === 'number' &&
        Number.isFinite(input.latitude) &&
        Number.isFinite(input.longitude) &&
        input.latitude >= -90 &&
        input.latitude <= 90 &&
        input.longitude >= -180 &&
        input.longitude <= 180;

      // STEP 1: Insert complaint with minimal return (RLS SELECT policy requires
      // volunteer_assistance link to exist first before SELECT is permitted).
      if (!complaintRowCreated) {
        const { error: insertComplaintError } = await supabase
          .from('complaints')
          .insert(
            {
              id: clientComplaintId,
              citizen_id: null,
              village_id: targetVillageId,
              complaint_category: cleanCategory,
              description: descriptionForDb,
              reporting_method: 'VOLUNTEER_ASSISTED',
              latitude: hasCoords ? input.latitude : null,
              longitude: hasCoords ? input.longitude : null,
              landmark: buildCombinedLandmark(input.wardHabitation, input.landmark),
              priority: 'MEDIUM',
              status: 'Submitted',
            },
            { defaultToNull: false }
          );

        if (insertComplaintError) {
          if (
            isDuplicateKeyError(
              insertComplaintError.code,
              insertComplaintError.message
            )
          ) {
            // Safe retry: complaint UUID already inserted in an earlier attempt
            complaintRowCreated = true;
          } else {
            return {
              data: null,
              error: insertComplaintError.message,
              errorCode: isNetworkFailure(insertComplaintError.message)
                ? 'NETWORK_ERROR'
                : (insertComplaintError.code ?? null),
              configured: true,
              complaintRowCreated: false,
              assistanceLinkCreated: false,
              clientComplaintId,
            };
          }
        } else {
          complaintRowCreated = true;
        }
      }

      // STEP 2: Link volunteer and complaint in volunteer_assistance
      let assistanceRow: VolunteerAssistanceRow | null = null;
      if (!assistanceLinkCreated) {
        const cleanMobile = input.residentMobile.trim()
          ? normalizeResidentMobile(input.residentMobile)
          : null;

        const { data: insertedAssistance, error: assistError } = await supabase
          .from('volunteer_assistance')
          .insert({
            volunteer_id: authenticatedUid,
            citizen_name: cleanName,
            citizen_mobile: cleanMobile,
            complaint_id: clientComplaintId,
            assistance_type: VOLUNTEER_ASSISTANCE_TYPE,
          })
          .select('*')
          .single();

        if (assistError || !insertedAssistance) {
          if (isDuplicateKeyError(assistError?.code, assistError?.message ?? '')) {
            const { data: existingAssist } = await supabase
              .from('volunteer_assistance')
              .select('*')
              .eq('volunteer_id', authenticatedUid)
              .eq('complaint_id', clientComplaintId)
              .maybeSingle();
            if (existingAssist) {
              assistanceRow = existingAssist;
              assistanceLinkCreated = true;
            }
          }
          if (!assistanceLinkCreated) {
            return {
              data: null,
              error:
                assistError?.message ||
                'Complaint record created, but linking volunteer assistance failed. Retry to complete.',
              errorCode: assistError?.code ?? 'ASSISTANCE_LINK_FAILED',
              configured: true,
              complaintRowCreated,
              assistanceLinkCreated: false,
              clientComplaintId,
            };
          }
        } else {
          assistanceRow = insertedAssistance;
          assistanceLinkCreated = true;
        }
      } else {
        const { data: existingAssist } = await supabase
          .from('volunteer_assistance')
          .select('*')
          .eq('volunteer_id', authenticatedUid)
          .eq('complaint_id', clientComplaintId)
          .maybeSingle();
        assistanceRow = existingAssist ?? null;
      }

      // STEP 3: Fetch confirmed complaint row (now authorized by is_volunteer_for_complaint!)
      const { data: confirmedComplaint, error: fetchError } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', clientComplaintId)
        .single();

      if (fetchError || !confirmedComplaint || !assistanceRow) {
        return {
          data: null,
          error:
            fetchError?.message ||
            'Complaint could not be confirmed from the server yet. Please retry.',
          errorCode: fetchError?.code ?? 'CONFIRM_FAILED',
          configured: true,
          complaintRowCreated,
          assistanceLinkCreated,
          clientComplaintId,
        };
      }

      // STEP 4: Upload optional photo / audio evidence items
      let uploadedMediaCount = 0;
      const failedMediaItems: Array<{ id: string; fileName: string; error: string }> =
        [];

      for (const item of input.mediaItems ?? []) {
        if (item.uploaded) {
          uploadedMediaCount += 1;
          continue;
        }
        const mediaRes = await volunteerPortalService.uploadEvidenceFile({
          complaintId: confirmedComplaint.id,
          volunteerId: authenticatedUid,
          file: item.blob,
          fileName: item.fileName,
          mimeType: item.mimeType,
          mediaType: item.mediaType,
        });
        if (mediaRes.error || !mediaRes.data) {
          failedMediaItems.push({
            id: item.id,
            fileName: item.fileName,
            error: mediaRes.error || 'Upload failed.',
          });
        } else {
          uploadedMediaCount += 1;
        }
      }

      return {
        data: {
          complaint: confirmedComplaint,
          assistance: assistanceRow,
          uploadedMediaCount,
          failedMediaItems,
          complaintRowCreated,
          assistanceLinkCreated,
        },
        error: null,
        errorCode: null,
        configured: true,
        complaintRowCreated,
        assistanceLinkCreated,
        clientComplaintId,
      };
    } catch {
      return {
        data: null,
        error:
          'Network error while submitting complaint. Draft remains saved locally for retry.',
        errorCode: 'NETWORK_ERROR',
        configured: true,
        complaintRowCreated,
        assistanceLinkCreated,
        clientComplaintId,
      };
    }
  },

  /**
   * Marks one notification read (updates ONLY is_read for trigger compliance).
   */
  async markNotificationRead(
    notificationId: string,
    volunteerId: string
  ): Promise<ServiceResult<NotificationRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('recipient_id', volunteerId)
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
    volunteerId: string
  ): Promise<ServiceResult<number>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', volunteerId)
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

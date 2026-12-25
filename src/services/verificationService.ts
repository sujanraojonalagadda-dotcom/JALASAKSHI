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
  NotificationType,
  ProfileRow,
  ServiceResult,
  VillageRow,
} from '../types/database';
import {
  complaintManagementService,
  mergeTimelineEntries,
} from './complaintManagementService';

export const VERIFICATION_PENDING_STATUSES: readonly ComplaintStatus[] = [
  'Submitted',
  'Pending Verification',
  'Clarification Required',
] as const;

export interface VerificationSummary {
  awaitingVerification: number;
  verifiedToday: number;
  clarificationRequired: number;
  rejected: number;
  duplicateComplaints: number;
}

export interface VerificationWorkspaceData {
  adminProfile: ProfileRow | null;
  defaultVillageId: string | null;
  villages: VillageRow[];
  villagesById: Record<string, VillageRow>;
  complaints: ComplaintRow[];
  profilesById: Record<string, ProfileRow>;
  verifiedTodayComplaintIds: string[];
  categories: string[];
  summary: VerificationSummary;
  lastRefreshedAt: string;
}

export interface SimilarComplaintItem {
  complaint: ComplaintRow;
  sameCategory: boolean;
  sharedKeywords: string[];
}

export interface VerificationReviewBundle {
  complaint: ComplaintRow;
  village: VillageRow | null;
  citizen: ProfileRow | null;
  media: ComplaintMediaRow[];
  statusHistory: ComplaintStatusHistoryRow[];
  duplicateTarget: ComplaintRow | null;
  sameVillageComplaints: SimilarComplaintItem[];
  profilesById: Record<string, ProfileRow>;
}

export interface UpdateLocationParams {
  complaintId: string;
  latitude: number | null;
  longitude: number | null;
  landmark: string | null;
}

export interface SubmitDecisionParams {
  complaintId: string;
  complaintNumber: string;
  previousStatus: ComplaintStatus;
  newStatus:
    | 'Verified'
    | 'Clarification Required'
    | 'Duplicate Linked'
    | 'Rejected';
  adminUserId: string;
  citizenId: string | null;
  remarks: string;
  duplicateOfComplaintId?: string | null;
}

export interface SubmitDecisionResult {
  complaint: ComplaintRow;
  notificationSent: boolean;
  notificationWarning: string | null;
}

function getLocalDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function computeVerificationSummary(
  complaints: ComplaintRow[],
  verifiedTodayIdSet: Set<string>
): VerificationSummary {
  const pendingSet = new Set<ComplaintStatus>(VERIFICATION_PENDING_STATUSES);
  const scopedIds = new Set(complaints.map((c) => c.id));

  let awaitingVerification = 0;
  let clarificationRequired = 0;
  let rejected = 0;
  let duplicateComplaints = 0;
  let verifiedToday = 0;

  for (const complaint of complaints) {
    if (pendingSet.has(complaint.status)) {
      awaitingVerification += 1;
    }
    if (complaint.status === 'Clarification Required') {
      clarificationRequired += 1;
    } else if (complaint.status === 'Rejected') {
      rejected += 1;
    } else if (complaint.status === 'Duplicate Linked') {
      duplicateComplaints += 1;
    }
  }

  for (const verifiedId of verifiedTodayIdSet) {
    if (scopedIds.has(verifiedId)) {
      verifiedToday += 1;
    }
  }

  return {
    awaitingVerification,
    verifiedToday,
    clarificationRequired,
    rejected,
    duplicateComplaints,
  };
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'near',
  'have',
  'been',
  'water',
  'not',
  'are',
  'was',
  'were',
  'our',
  'please',
  'issue',
  'problem',
  'complaint',
]);

function extractKeywords(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return new Set(words);
}

function buildSimilarComplaints(
  current: ComplaintRow,
  allSameVillage: ComplaintRow[]
): SimilarComplaintItem[] {
  const currentKeywords = extractKeywords(
    `${current.complaint_category} ${current.description} ${current.landmark ?? ''}`
  );
  const currentCategoryLower = current.complaint_category.trim().toLowerCase();

  const items: SimilarComplaintItem[] = [];

  for (const candidate of allSameVillage) {
    if (candidate.id === current.id) continue;

    const sameCategory =
      candidate.complaint_category.trim().toLowerCase() ===
      currentCategoryLower;

    const candidateKeywords = extractKeywords(
      `${candidate.complaint_category} ${candidate.description} ${candidate.landmark ?? ''}`
    );

    const sharedKeywords: string[] = [];
    for (const kw of currentKeywords) {
      if (candidateKeywords.has(kw)) {
        sharedKeywords.push(kw);
      }
    }

    items.push({
      complaint: candidate,
      sameCategory,
      sharedKeywords: sharedKeywords.slice(0, 5),
    });
  }

  // Sort possible matches (same category or shared keywords) first, then newest
  return items.sort((a, b) => {
    const scoreA = (a.sameCategory ? 10 : 0) + a.sharedKeywords.length * 2;
    const scoreB = (b.sameCategory ? 10 : 0) + b.sharedKeywords.length * 2;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return b.complaint.submitted_at.localeCompare(a.complaint.submitted_at);
  });
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

export const verificationService = {
  async fetchWorkspaceData(
    adminUserId: string
  ): Promise<ServiceResult<VerificationWorkspaceData>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    try {
      const todayKey = getLocalDateKey(new Date());
      // Query slightly wider window in UTC so timezone offsets around midnight never miss today's verifications
      const sinceIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

      const [
        adminProfileRes,
        villagesRes,
        complaintsRes,
        profilesRes,
        verifiedHistoryRes,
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
          .from('complaint_status_history')
          .select('complaint_id, new_status, changed_at')
          .eq('new_status', 'Verified')
          .gte('changed_at', sinceIso),
      ]);

      const firstError =
        adminProfileRes.error ||
        villagesRes.error ||
        complaintsRes.error ||
        profilesRes.error ||
        verifiedHistoryRes.error;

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

      const profilesById: Record<string, ProfileRow> = {};
      for (const p of profilesRes.data ?? []) {
        profilesById[p.id] = p;
      }

      const complaints = complaintsRes.data ?? [];
      const categorySet = new Set<string>();
      for (const c of complaints) {
        if (c.complaint_category.trim()) {
          categorySet.add(c.complaint_category.trim());
        }
      }

      const verifiedTodaySet = new Set<string>();
      for (const h of verifiedHistoryRes.data ?? []) {
        if (getLocalDateKey(h.changed_at) === todayKey) {
          verifiedTodaySet.add(h.complaint_id);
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
          verifiedTodayComplaintIds: Array.from(verifiedTodaySet),
          categories: Array.from(categorySet).sort((a, b) =>
            a.localeCompare(b)
          ),
          summary: computeVerificationSummary(complaints, verifiedTodaySet),
          lastRefreshedAt: new Date().toISOString(),
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load verification workspace data from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  async fetchReviewBundle(
    complaintId: string
  ): Promise<ServiceResult<VerificationReviewBundle>> {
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
        profilesRes,
        sameVillageRes,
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
        supabase.from('profiles').select('*'),
        supabase
          .from('complaints')
          .select('*')
          .eq('village_id', complaint.village_id)
          .order('submitted_at', { ascending: false })
          .limit(100),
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
        profilesRes.error ||
        sameVillageRes.error ||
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
          duplicateTarget: duplicateRes.data ?? null,
          sameVillageComplaints: buildSimilarComplaints(
            complaint,
            sameVillageRes.data ?? []
          ),
          profilesById,
        },
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to load complaint review details from Supabase.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Allows authorised administrators to update or correct location metadata
   * (latitude, longitude, landmark) on public.complaints under RLS.
   * GPS coordinates remain optional (both null is valid).
   */
  async updateComplaintLocation(
    params: UpdateLocationParams
  ): Promise<ServiceResult<ComplaintRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return NOT_CONFIGURED();
    }

    const hasLat = params.latitude !== null;
    const hasLng = params.longitude !== null;

    if (hasLat !== hasLng) {
      return {
        data: null,
        error: 'Provide both latitude and longitude together, or leave both blank.',
        errorCode: 'INCOMPLETE_COORDINATES',
        configured: true,
      };
    }

    if (
      hasLat &&
      (typeof params.latitude !== 'number' ||
        !Number.isFinite(params.latitude) ||
        params.latitude < -90 ||
        params.latitude > 90)
    ) {
      return {
        data: null,
        error: 'Latitude must be a number between -90 and 90.',
        errorCode: 'INVALID_LATITUDE',
        configured: true,
      };
    }

    if (
      hasLng &&
      (typeof params.longitude !== 'number' ||
        !Number.isFinite(params.longitude) ||
        params.longitude < -180 ||
        params.longitude > 180)
    ) {
      return {
        data: null,
        error: 'Longitude must be a number between -180 and 180.',
        errorCode: 'INVALID_LONGITUDE',
        configured: true,
      };
    }

    try {
      const { data, error } = await supabase
        .from('complaints')
        .update({
          latitude: params.latitude,
          longitude: params.longitude,
          landmark: params.landmark?.trim() ? params.landmark.trim() : null,
        })
        .eq('id', params.complaintId)
        .select('*')
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || 'Unable to update complaint location.',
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
        error: 'Unable to update complaint location.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Executes an official verification decision using existing status rules
   * and logs a citizen notification in public.notifications when citizen_id
   * is linked and notifications table access is granted.
   */
  async submitVerificationDecision(
    params: SubmitDecisionParams
  ): Promise<ServiceResult<SubmitDecisionResult>> {
    const transitionResult =
      await complaintManagementService.transitionComplaintStatus({
        complaintId: params.complaintId,
        previousStatus: params.previousStatus,
        newStatus: params.newStatus,
        adminUserId: params.adminUserId,
        remarks: params.remarks,
        duplicateOfComplaintId: params.duplicateOfComplaintId,
      });

    if (transitionResult.error || !transitionResult.data) {
      return {
        data: null,
        error: transitionResult.error || 'Unable to submit verification decision.',
        errorCode: transitionResult.errorCode ?? null,
        configured: transitionResult.configured,
      };
    }

    let notificationSent = false;
    let notificationWarning: string | null = null;

    if (params.citizenId && supabase) {
      const notificationType: NotificationType =
        params.newStatus === 'Clarification Required'
          ? 'CLARIFICATION_REQUESTED'
          : 'VERIFICATION_UPDATE';

      const titleMap: Record<SubmitDecisionParams['newStatus'], string> = {
        Verified: `Complaint ${params.complaintNumber} Verified`,
        'Clarification Required': `Clarification Required: ${params.complaintNumber}`,
        'Duplicate Linked': `Complaint ${params.complaintNumber} Linked as Duplicate`,
        Rejected: `Complaint ${params.complaintNumber} Rejected`,
      };

      const defaultBodyMap: Record<SubmitDecisionParams['newStatus'], string> = {
        Verified:
          'Your water complaint has been verified by the Panchayat Administrator and is eligible for worker assignment.',
        'Clarification Required':
          'Please provide additional details so the Panchayat office can complete verification of your complaint.',
        'Duplicate Linked':
          'Your complaint has been linked to an existing complaint record so both remain traceable.',
        Rejected:
          'Your complaint could not be accepted after official verification.',
      };

      const trimmedRemarks = params.remarks.trim();
      const message = trimmedRemarks
        ? `${defaultBodyMap[params.newStatus]} Remarks: ${trimmedRemarks}`
        : defaultBodyMap[params.newStatus];

      const { error: notifError } = await supabase.from('notifications').insert({
        recipient_id: params.citizenId,
        complaint_id: params.complaintId,
        title: titleMap[params.newStatus],
        message,
        notification_type: notificationType,
        is_read: false,
      });

      if (notifError) {
        notificationWarning = notifError.message;
      } else {
        notificationSent = true;
      }
    }

    return {
      data: {
        complaint: transitionResult.data,
        notificationSent,
        notificationWarning,
      },
      error: null,
      errorCode: null,
      configured: true,
    };
  },
};

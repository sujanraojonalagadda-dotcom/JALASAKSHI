import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  AuditLogRow,
  ComplaintStatus,
  DistrictRow,
  GramPanchayatRow,
  MandalRow,
  OutreachActivityStatus,
  ProfileRow,
  ServiceResult,
  StateRow,
  VillageRow,
  VolunteerAssistanceRow,
  VolunteerAvailabilityHistoryRow,
  VolunteerAvailabilityStatus,
  VolunteerOutreachActivityRow,
  VolunteerWardAssignmentRow,
  WardRow,
} from '../types/database';

export interface AssistedComplaintLite {
  id: string;
  complaint_number: string;
  complaint_category: string;
  status: ComplaintStatus;
  village_id: string;
  submitted_at: string;
}

export interface VolunteerAdminSnapshot {
  volunteers: ProfileRow[];
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  wards: WardRow[];
  wardAssignments: VolunteerWardAssignmentRow[];
  assistanceRows: VolunteerAssistanceRow[];
  assistedComplaintsById: Record<string, AssistedComplaintLite>;
  outreachActivities: VolunteerOutreachActivityRow[];
  migrationPending: boolean;
  serverProvisioningConfigured: boolean;
  fetchedAt: string;
}

export interface VolunteerDetailExtras {
  availabilityHistory: VolunteerAvailabilityHistoryRow[];
  auditLogs: AuditLogRow[];
}

function isMissingRelationOrColumn(code?: string | null, msg?: string | null): boolean {
  const m = (msg ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42703' ||
    code === 'PGRST204' ||
    m.includes('does not exist') ||
    m.includes('could not find the table')
  );
}

async function checkProvisioningStatus(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return false;
  try {
    const res = await fetch('/api/admin/users/provisioning-status', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { serverProvisioningConfigured?: boolean };
    return Boolean(json.serverProvisioningConfigured);
  } catch {
    return false;
  }
}

export async function fetchVolunteerAdminSnapshot(): Promise<
  ServiceResult<VolunteerAdminSnapshot>
> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  try {
    let migrationPending = false;
    let volunteers: ProfileRow[] = [];

    const volRes = await supabase
      .from('profiles')
      .select(
        'id, full_name, mobile_number, email, role, village_id, ward_id, account_status, admin_remarks, last_status_reason, address, profile_photo_url, availability_status, availability_reason, availability_updated_at, created_at, updated_at'
      )
      .eq('role', 'VILLAGE_VOLUNTEER')
      .order('created_at', { ascending: false });

    if (volRes.error && isMissingRelationOrColumn(volRes.error.code, volRes.error.message)) {
      migrationPending = true;
      const fallback = await supabase
        .from('profiles')
        .select(
          'id, full_name, mobile_number, email, role, village_id, ward_id, account_status, admin_remarks, last_status_reason, created_at, updated_at'
        )
        .eq('role', 'VILLAGE_VOLUNTEER')
        .order('created_at', { ascending: false });
      if (fallback.error) {
        return { data: null, error: fallback.error.message, configured: true };
      }
      volunteers = (fallback.data ?? []) as ProfileRow[];
    } else if (volRes.error) {
      return { data: null, error: volRes.error.message, configured: true };
    } else {
      volunteers = (volRes.data ?? []) as ProfileRow[];
    }

    const [statesRes, districtsRes, mandalsRes, gpsRes, villagesRes, wardsRes, assistRes, serverProvisioningConfigured] =
      await Promise.all([
        supabase.from('states').select('*').order('state_name', { ascending: true }),
        supabase.from('districts').select('*').order('district_name', { ascending: true }),
        supabase.from('mandals').select('*').order('mandal_name', { ascending: true }),
        supabase.from('gram_panchayats').select('*').order('panchayat_name', { ascending: true }),
        supabase
          .from('villages')
          .select('id, village_name, mandal, district, state, pincode, mandal_id, gram_panchayat_id, status, habitation_type, created_at, updated_at')
          .order('village_name', { ascending: true }),
        supabase
          .from('wards')
          .select('id, village_id, ward_number, ward_name, status, created_at, updated_at')
          .order('ward_number', { ascending: true }),
        supabase
          .from('volunteer_assistance')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(2000),
        checkProvisioningStatus(),
      ]);

    const assistanceRows = (assistRes.data ?? []) as VolunteerAssistanceRow[];
    const complaintIds = Array.from(new Set(assistanceRows.map((a) => a.complaint_id).filter(Boolean)));
    const assistedComplaintsById: Record<string, AssistedComplaintLite> = {};
    if (complaintIds.length > 0) {
      const cRes = await supabase
        .from('complaints')
        .select('id, complaint_number, complaint_category, status, village_id, submitted_at')
        .in('id', complaintIds);
      for (const c of cRes.data ?? []) {
        assistedComplaintsById[c.id] = c as AssistedComplaintLite;
      }
    }

    let wardAssignments: VolunteerWardAssignmentRow[] = [];
    const waRes = await supabase
      .from('volunteer_ward_assignments')
      .select('*')
      .eq('status', 'ACTIVE');
    if (waRes.error) {
      if (isMissingRelationOrColumn(waRes.error.code, waRes.error.message)) {
        migrationPending = true;
      }
    } else {
      wardAssignments = (waRes.data ?? []) as VolunteerWardAssignmentRow[];
    }

    let outreachActivities: VolunteerOutreachActivityRow[] = [];
    const outRes = await supabase
      .from('volunteer_outreach_activities')
      .select('*')
      .order('activity_date', { ascending: false })
      .limit(500);
    if (outRes.error) {
      if (isMissingRelationOrColumn(outRes.error.code, outRes.error.message)) {
        migrationPending = true;
      }
    } else {
      outreachActivities = (outRes.data ?? []) as VolunteerOutreachActivityRow[];
    }

    return {
      data: {
        volunteers,
        states: (statesRes.data ?? []) as StateRow[],
        districts: (districtsRes.data ?? []) as DistrictRow[],
        mandals: (mandalsRes.data ?? []) as MandalRow[],
        gramPanchayats: (gpsRes.data ?? []) as GramPanchayatRow[],
        villages: (villagesRes.data ?? []) as VillageRow[],
        wards: (wardsRes.data ?? []) as WardRow[],
        wardAssignments,
        assistanceRows,
        assistedComplaintsById,
        outreachActivities,
        migrationPending,
        serverProvisioningConfigured,
        fetchedAt: new Date().toISOString(),
      },
      error: null,
      configured: true,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load volunteer data.',
      configured: true,
    };
  }
}

export async function fetchVolunteerDetailExtras(
  volunteerId: string
): Promise<ServiceResult<VolunteerDetailExtras>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  const [histRes, auditRes] = await Promise.all([
    supabase
      .from('volunteer_availability_history')
      .select('*')
      .eq('volunteer_id', volunteerId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('audit_logs')
      .select('*')
      .or(`entity_id.eq.${volunteerId},actor_id.eq.${volunteerId}`)
      .order('created_at', { ascending: false })
      .limit(25),
  ]);

  return {
    data: {
      availabilityHistory: histRes.error
        ? []
        : ((histRes.data ?? []) as VolunteerAvailabilityHistoryRow[]),
      auditLogs: auditRes.error ? [] : ((auditRes.data ?? []) as AuditLogRow[]),
    },
    error: null,
    configured: true,
  };
}

export async function updateVolunteerAvailability(params: {
  volunteerId: string;
  status: VolunteerAvailabilityStatus;
  reason: string;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  const { error } = await supabase
    .from('profiles')
    .update({
      availability_status: params.status,
      availability_reason: params.reason.trim() || null,
      availability_updated_at: new Date().toISOString(),
    })
    .eq('id', params.volunteerId);

  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function assignVolunteerToWard(params: {
  volunteerId: string;
  villageId: string;
  wardId: string;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  const { error } = await supabase.from('volunteer_ward_assignments').upsert(
    {
      volunteer_id: params.volunteerId,
      village_id: params.villageId,
      ward_id: params.wardId,
      status: 'ACTIVE',
    },
    { onConflict: 'volunteer_id,ward_id' }
  );
  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function removeVolunteerWardAssignment(
  assignmentId: string
): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  const { error } = await supabase
    .from('volunteer_ward_assignments')
    .delete()
    .eq('id', assignmentId);
  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function saveOutreachActivity(params: {
  id?: string;
  volunteerId: string;
  villageId: string;
  wardId: string | null;
  activityTitle: string;
  activityDate: string;
  householdsContacted: number;
  followUpRequired: boolean;
  followUpNotes: string | null;
  status: OutreachActivityStatus;
  remarks: string | null;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  if (!params.activityTitle.trim()) {
    return { data: null, error: 'Activity title is required.', configured: true };
  }

  const updatePayload = {
    ward_id: params.wardId || null,
    activity_title: params.activityTitle.trim(),
    activity_date: params.activityDate,
    households_contacted: Math.max(0, Math.floor(params.householdsContacted)),
    follow_up_required: params.followUpRequired,
    follow_up_notes: params.followUpNotes?.trim() || null,
    status: params.status,
    remarks: params.remarks?.trim() || null,
  };

  const { error } = params.id
    ? await supabase
        .from('volunteer_outreach_activities')
        .update(updatePayload)
        .eq('id', params.id)
    : await supabase.from('volunteer_outreach_activities').insert({
        volunteer_id: params.volunteerId,
        village_id: params.villageId,
        ...updatePayload,
      });

  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function sendVolunteerAnnouncement(params: {
  recipientIds: string[] | null;
  villageId: string | null;
  title: string;
  message: string;
}): Promise<ServiceResult<number>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  const { data, error } = await supabase.rpc('send_volunteer_announcement', {
    p_recipient_ids: params.recipientIds,
    p_village_id: params.villageId,
    p_title: params.title.trim(),
    p_message: params.message.trim(),
  });
  if (error) return { data: null, error: error.message, configured: true };
  return { data: typeof data === 'number' ? data : 0, error: null, configured: true };
}

export function exportVolunteersCsv(
  rows: Array<{
    name: string;
    mobile: string;
    email: string;
    village: string;
    panchayat: string;
    wards: string;
    accountStatus: string;
    availability: string;
    registered: string;
    assistedCount: number;
  }>
): void {
  const headers = [
    'Name',
    'Mobile',
    'Email',
    'Village',
    'Gram Panchayat',
    'Assigned Wards',
    'Account Status',
    'Availability',
    'Registered',
    'Assisted Complaints',
  ];
  const escapeCsv = (val: string | number) => {
    const s = String(val ?? '');
    return `"${s.replaceAll('"', '""')}"`;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.name,
        r.mobile,
        r.email,
        r.village,
        r.panchayat,
        r.wards,
        r.accountStatus,
        r.availability,
        r.registered,
        r.assistedCount,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jalasakhi-volunteers-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

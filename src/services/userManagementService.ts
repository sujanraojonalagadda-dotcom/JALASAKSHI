import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  AccountStatus,
  AuditLogRow,
  Database,
  DbUserRole,
  DistrictRow,
  GramPanchayatRow,
  MandalRow,
  ProfileRow,
  ServiceResult,
  StateRow,
  VillageRow,
  WardRow,
} from '../types/database';

export interface UserDirectorySnapshot {
  users: ProfileRow[];
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  wards: WardRow[];
  migrationPending: boolean;
  serverProvisioningConfigured: boolean;
  fetchedAt: string;
}

export interface ProvisionUserInput {
  fullName: string;
  email: string;
  mobileNumber: string | null;
  role: DbUserRole;
  villageId: string | null;
  wardId: string | null;
  globalScope: boolean;
  adminRemarks: string | null;
}

export interface UserProfileHistory {
  complaints: Array<{
    id: string;
    complaint_number: string;
    complaint_category: string;
    status: string;
    submitted_at: string;
  }>;
  assignments: Array<{
    id: string;
    complaint_id: string;
    assignment_status: string;
    assigned_at: string;
  }>;
  volunteerReports: Array<{
    id: string;
    complaint_id: string;
    assistance_type: string;
    created_at: string;
  }>;
  auditLogs: AuditLogRow[];
  lastSignInAt: string | null;
  lastSignInAvailable: boolean;
}

function isMissingColumnError(code?: string | null, message?: string | null): boolean {
  const m = (message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (m.includes('column') && m.includes('does not exist'))
  );
}

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function fetchUserDirectorySnapshot(): Promise<
  ServiceResult<UserDirectorySnapshot>
> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  try {
    let migrationPending = false;
    let users: ProfileRow[] = [];

    const profilesRes = await supabase
      .from('profiles')
      .select(
        'id, full_name, mobile_number, email, role, village_id, ward_id, account_status, admin_remarks, last_status_reason, created_at, updated_at'
      )
      .order('created_at', { ascending: false });

    if (
      profilesRes.error &&
      isMissingColumnError(profilesRes.error.code, profilesRes.error.message)
    ) {
      migrationPending = true;
      const fallback = await supabase
        .from('profiles')
        .select(
          'id, full_name, mobile_number, email, role, village_id, account_status, created_at, updated_at'
        )
        .order('created_at', { ascending: false });
      if (fallback.error) {
        return { data: null, error: fallback.error.message, configured: true };
      }
      users = (fallback.data ?? []) as ProfileRow[];
    } else if (profilesRes.error) {
      return { data: null, error: profilesRes.error.message, configured: true };
    } else {
      users = (profilesRes.data ?? []) as ProfileRow[];
    }

    const [statesRes, districtsRes, mandalsRes, gpsRes, villagesRes, wardsRes] =
      await Promise.all([
        supabase.from('states').select('*').order('state_name', { ascending: true }),
        supabase.from('districts').select('*').order('district_name', { ascending: true }),
        supabase.from('mandals').select('*').order('mandal_name', { ascending: true }),
        supabase
          .from('gram_panchayats')
          .select('*')
          .order('panchayat_name', { ascending: true }),
        supabase
          .from('villages')
          .select(
            'id, village_name, mandal, district, state, pincode, mandal_id, gram_panchayat_id, status, habitation_type, created_at, updated_at'
          )
          .order('village_name', { ascending: true }),
        supabase
          .from('wards')
          .select('id, village_id, ward_number, ward_name, status, created_at, updated_at')
          .order('ward_number', { ascending: true }),
      ]);

    // Check server-side provisioning availability via trusted backend endpoint
    let serverProvisioningConfigured = false;
    const token = await getAccessToken();
    if (token) {
      try {
        const statusRes = await fetch('/api/admin/users/provisioning-status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (statusRes.ok) {
          const json = (await statusRes.json()) as {
            serverProvisioningConfigured?: boolean;
          };
          serverProvisioningConfigured = Boolean(json.serverProvisioningConfigured);
        }
      } catch {
        serverProvisioningConfigured = false;
      }
    }

    return {
      data: {
        users,
        states: (statesRes.data ?? []) as StateRow[],
        districts: (districtsRes.data ?? []) as DistrictRow[],
        mandals: (mandalsRes.data ?? []) as MandalRow[],
        gramPanchayats: (gpsRes.data ?? []) as GramPanchayatRow[],
        villages: (villagesRes.data ?? []) as VillageRow[],
        wards: (wardsRes.data ?? []) as WardRow[],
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
      error: err instanceof Error ? err.message : 'Unable to load user directory.',
      configured: true,
    };
  }
}

export async function provisionUserSecurely(
  input: ProvisionUserInput
): Promise<ServiceResult<{ id: string; email: string | null }>> {
  const token = await getAccessToken();
  if (!token) {
    return {
      data: null,
      error: 'Active administrator session required.',
      configured: true,
    };
  }

  try {
    const res = await fetch('/api/admin/users/provision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });

    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      user?: { id: string; email: string | null };
    };

    if (!res.ok || !json.user) {
      return {
        data: null,
        error: json.error || 'Unable to register user account.',
        errorCode: json.code || String(res.status),
        configured: true,
      };
    }

    return {
      data: { id: json.user.id, email: json.user.email },
      error: null,
      configured: true,
    };
  } catch {
    return {
      data: null,
      error: 'Network error while contacting provisioning backend.',
      configured: true,
    };
  }
}

export async function updateUserAccountStatus(params: {
  userId: string;
  status: AccountStatus;
  reason?: string;
  migrationPending?: boolean;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  const updatePayload: Database['public']['Tables']['profiles']['Update'] = {
    account_status: params.status,
  };
  if (!params.migrationPending && params.reason !== undefined) {
    updatePayload.last_status_reason = params.reason.trim() || null;
  }

  const { error } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('id', params.userId);

  if (error) {
    return { data: null, error: error.message, configured: true };
  }
  return { data: true, error: null, configured: true };
}

export async function updateUserAssignment(params: {
  userId: string;
  role: DbUserRole;
  villageId: string | null;
  wardId: string | null;
  adminRemarks: string | null;
  migrationPending?: boolean;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  const payload: Database['public']['Tables']['profiles']['Update'] = {
    role: params.role,
    village_id: params.villageId,
  };
  if (!params.migrationPending) {
    payload.ward_id = params.wardId;
    payload.admin_remarks = params.adminRemarks?.trim() || null;
  }

  const { error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', params.userId);

  if (error) {
    return { data: null, error: error.message, configured: true };
  }
  return { data: true, error: null, configured: true };
}

export async function sendUserPasswordReset(
  userId: string
): Promise<ServiceResult<string>> {
  const token = await getAccessToken();
  if (!token) {
    return { data: null, error: 'Administrator session required.', configured: true };
  }

  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      return {
        data: null,
        error: json.error || 'Unable to send password recovery email.',
        configured: true,
      };
    }
    return {
      data: json.message || 'Password recovery email sent.',
      error: null,
      configured: true,
    };
  } catch {
    return {
      data: null,
      error: 'Network error while requesting password recovery.',
      configured: true,
    };
  }
}

export async function fetchUserProfileHistory(
  userId: string
): Promise<ServiceResult<UserProfileHistory>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  try {
    const [complaintsRes, assignRes, volRes, auditRes] = await Promise.all([
      supabase
        .from('complaints')
        .select('id, complaint_number, complaint_category, status, submitted_at')
        .eq('citizen_id', userId)
        .order('submitted_at', { ascending: false })
        .limit(20),
      supabase
        .from('worker_assignments')
        .select('id, complaint_id, assignment_status, assigned_at')
        .eq('worker_id', userId)
        .order('assigned_at', { ascending: false })
        .limit(20),
      supabase
        .from('volunteer_assistance')
        .select('id, complaint_id, assistance_type, created_at')
        .eq('volunteer_id', userId)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('audit_logs')
        .select('*')
        .or(`entity_id.eq.${userId},actor_id.eq.${userId}`)
        .order('created_at', { ascending: false })
        .limit(25),
    ]);

    let lastSignInAt: string | null = null;
    let lastSignInAvailable = false;
    const token = await getAccessToken();
    if (token) {
      try {
        const res = await fetch(
          `/api/admin/users/${encodeURIComponent(userId)}/last-login`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok) {
          const json = (await res.json()) as {
            available?: boolean;
            lastSignInAt?: string | null;
          };
          lastSignInAvailable = Boolean(json.available);
          lastSignInAt = json.lastSignInAt ?? null;
        }
      } catch {
        lastSignInAvailable = false;
      }
    }

    return {
      data: {
        complaints: complaintsRes.data ?? [],
        assignments: assignRes.data ?? [],
        volunteerReports: volRes.data ?? [],
        auditLogs: (auditRes.data ?? []) as AuditLogRow[],
        lastSignInAt,
        lastSignInAvailable,
      },
      error: null,
      configured: true,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load user history.',
      configured: true,
    };
  }
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getIvrConfig, maskPhoneNumber, normalizeIndianPhone } from './ivrConfig.ts';
import { isValidHttpUrl } from './ivrSecurity.ts';

export interface IvrVillageItem {
  id: string;
  village_name: string;
  mandal: string;
  district: string;
}

export interface IvrScheduleItem {
  id: string;
  supply_day: string;
  supply_area: string;
  start_time: string;
  end_time: string;
}

export interface IvrStatusLookupResult {
  complaint_number: string;
  complaint_category: string;
  status: string;
  village_name: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface CreateIvrComplaintInput {
  callId: string;
  callerPhone: string | null;
  language: 'te' | 'en';
  villageId: string;
  villageName: string;
  wardLabel: string | null;
  categoryDbValue: string;
  voiceTranscriptOrNote: string | null;
  recordingUrl: string | null;
  consentConfirmedAt: string;
}

let cachedAdminClient: SupabaseClient | null = null;
let cachedKey = '';

function getServiceClient(): SupabaseClient | null {
  const cfg = getIvrConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  if (!cfg.supabaseUrl || !serviceKey) return null;

  const cacheKey = `${cfg.supabaseUrl}:${serviceKey.slice(0, 8)}`;
  if (cachedAdminClient && cachedKey === cacheKey) {
    return cachedAdminClient;
  }

  cachedAdminClient = createClient(cfg.supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  cachedKey = cacheKey;
  return cachedAdminClient;
}

export function isIvrDatabaseReady(): boolean {
  return Boolean(getServiceClient());
}

export async function fetchVillagesForIvr(): Promise<IvrVillageItem[]> {
  const client = getServiceClient();
  if (!client) return [];

  const { data, error } = await client
    .from('villages')
    .select('id, village_name, mandal, district')
    .order('village_name', { ascending: true })
    .limit(40);

  if (error || !data) return [];
  return data as IvrVillageItem[];
}

export async function fetchSchedulesForIvr(
  villageId: string
): Promise<IvrScheduleItem[]> {
  const client = getServiceClient();
  if (!client) return [];

  const { data, error } = await client
    .from('water_supply_schedules')
    .select('id, supply_day, supply_area, start_time, end_time')
    .eq('village_id', villageId)
    .order('supply_day', { ascending: true })
    .order('start_time', { ascending: true })
    .limit(12);

  if (error || !data) return [];
  return data as IvrScheduleItem[];
}

export async function findCitizenProfileByMobile(
  rawPhone: string | null
): Promise<{ id: string; village_id: string | null } | null> {
  const client = getServiceClient();
  const normalized = normalizeIndianPhone(rawPhone);
  if (!client || !normalized) return null;

  const tail10 = normalized.replace(/\D/g, '').slice(-10);
  const { data, error } = await client
    .from('profiles')
    .select('id, village_id, mobile_number')
    .or(`mobile_number.eq.${normalized},mobile_number.eq.${tail10}`)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return { id: data.id as string, village_id: (data.village_id as string | null) ?? null };
}

/**
 * Looks up a complaint strictly by numeric suffix or exact complaint_number.
 * Returns only non-PII status fields suitable for reading aloud on a phone call.
 */
export async function lookupComplaintStatusByDigits(
  rawDigits: string
): Promise<IvrStatusLookupResult | null> {
  const client = getServiceClient();
  if (!client) return null;

  const digitsOnly = rawDigits.replace(/\D/g, '');
  if (digitsOnly.length < 4 || digitsOnly.length > 12) return null;

  const suffix = digitsOnly.slice(-6).padStart(6, '0');
  const { data, error } = await client
    .from('complaints')
    .select('complaint_number, complaint_category, status, village_id, submitted_at, updated_at')
    .ilike('complaint_number', `%-${suffix}`)
    .order('submitted_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  let villageName: string | null = null;
  if (data.village_id) {
    const { data: vData } = await client
      .from('villages')
      .select('village_name')
      .eq('id', data.village_id)
      .maybeSingle();
    villageName = (vData?.village_name as string | undefined) ?? null;
  }

  return {
    complaint_number: data.complaint_number as string,
    complaint_category: data.complaint_category as string,
    status: data.status as string,
    village_name: villageName,
    submitted_at: data.submitted_at as string,
    updated_at: data.updated_at as string,
  };
}

export async function createIvrComplaint(
  input: CreateIvrComplaintInput
): Promise<{ id: string; complaint_number: string; submitted_at: string } | null> {
  const client = getServiceClient();
  if (!client) return null;

  const cfg = getIvrConfig();
  const matchedProfile = await findCitizenProfileByMobile(input.callerPhone);
  const maskedCaller = maskPhoneNumber(input.callerPhone);
  const safeRecordingUrl = isValidHttpUrl(input.recordingUrl)
    ? input.recordingUrl
    : null;

  const descriptionParts = [
    `Reported via IVR keypad phone call (${input.language === 'te' ? 'Telugu' : 'English'}).`,
    `Problem: ${input.categoryDbValue}.`,
    `Village: ${input.villageName}.`,
    input.wardLabel ? `Ward/Habitation: ${input.wardLabel}.` : null,
    `Caller ID: ${maskedCaller}.`,
    `Consent confirmed: ${input.consentConfirmedAt}.`,
    input.voiceTranscriptOrNote
      ? `Voice note: ${input.voiceTranscriptOrNote.trim().slice(0, 400)}`
      : null,
    safeRecordingUrl && !(matchedProfile?.id || cfg.systemProfileId)
      ? `Recording attached (provider URL recorded in server call log).`
      : null,
  ].filter(Boolean);

  const { data: inserted, error: insertError } = await client
    .from('complaints')
    .insert({
      citizen_id: matchedProfile?.id ?? null,
      village_id: input.villageId,
      complaint_category: input.categoryDbValue,
      description: descriptionParts.join(' '),
      reporting_method: 'IVR',
      landmark: input.wardLabel ? `Ward/Habitation: ${input.wardLabel}` : null,
      priority: 'MEDIUM',
      status: 'Submitted',
    })
    .select('id, complaint_number, submitted_at')
    .single();

  if (insertError || !inserted) {
    return null;
  }

  const complaintId = inserted.id as string;
  const complaintNumber = inserted.complaint_number as string;

  // Store audio URL in complaint_media only when a valid uploaded_by profile exists
  const uploaderId = matchedProfile?.id || cfg.systemProfileId;
  if (safeRecordingUrl && uploaderId) {
    await client.from('complaint_media').insert({
      complaint_id: complaintId,
      media_type: 'AUDIO',
      file_url: safeRecordingUrl,
      uploaded_by: uploaderId,
    });
  }

  // Notify active Panchayat Administrators immediately
  const { data: admins } = await client
    .from('profiles')
    .select('id')
    .eq('role', 'ADMINISTRATOR')
    .eq('account_status', 'ACTIVE');

  if (admins && admins.length > 0) {
    const notifications = admins.map((admin) => ({
      recipient_id: admin.id as string,
      complaint_id: complaintId,
      title: `New IVR Complaint: ${complaintNumber}`,
      message: `${input.categoryDbValue} reported via keypad phone call from ${input.villageName} (${maskedCaller}).`,
      notification_type: 'COMPLAINT_SUBMITTED',
      is_read: false,
    }));
    await client.from('notifications').insert(notifications);
  }

  // Best-effort optional call log (silently skipped if optional table not migrated yet)
  try {
    await client.from('ivr_call_logs').insert({
      call_id: input.callId,
      caller_masked: maskedCaller,
      language: input.language,
      action_taken: 'COMPLAINT_SUBMITTED',
      complaint_id: complaintId,
      village_id: input.villageId,
      consent_confirmed: true,
      consent_confirmed_at: input.consentConfirmedAt,
      recording_url: safeRecordingUrl,
      provider: cfg.provider,
    });
  } catch {
    // Optional migration table may not be applied yet
  }

  return {
    id: complaintId,
    complaint_number: complaintNumber,
    submitted_at: inserted.submitted_at as string,
  };
}

export async function fetchIvrComplaintsForAdmin(): Promise<{
  configured: boolean;
  complaints: Array<{
    id: string;
    complaint_number: string;
    complaint_category: string;
    status: string;
    description: string;
    landmark: string | null;
    submitted_at: string;
    village_name: string | null;
  }>;
}> {
  const client = getServiceClient();
  if (!client) {
    return { configured: false, complaints: [] };
  }

  const { data, error } = await client
    .from('complaints')
    .select('id, complaint_number, complaint_category, status, description, landmark, submitted_at, village_id')
    .eq('reporting_method', 'IVR')
    .order('submitted_at', { ascending: false })
    .limit(25);

  if (error || !data) {
    return { configured: true, complaints: [] };
  }

  const villageIds = Array.from(
    new Set(data.map((r) => r.village_id as string).filter(Boolean))
  );
  const villageNames = new Map<string, string>();
  if (villageIds.length > 0) {
    const { data: vRows } = await client
      .from('villages')
      .select('id, village_name')
      .in('id', villageIds);
    for (const v of vRows ?? []) {
      villageNames.set(v.id as string, v.village_name as string);
    }
  }

  return {
    configured: true,
    complaints: data.map((r) => ({
      id: r.id as string,
      complaint_number: r.complaint_number as string,
      complaint_category: r.complaint_category as string,
      status: r.status as string,
      description: r.description as string,
      landmark: (r.landmark as string | null) ?? null,
      submitted_at: r.submitted_at as string,
      village_name: villageNames.get(r.village_id as string) ?? null,
    })),
  };
}

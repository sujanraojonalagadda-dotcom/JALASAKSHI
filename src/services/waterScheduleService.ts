import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type { Language } from '../types/app';
import type {
  ProfileRow,
  VillageRow,
  WaterSupplyScheduleRow,
} from '../types/database';

export type ScheduleStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
export type ScheduleFrequency =
  | 'DAILY'
  | 'SELECTED_WEEKDAYS'
  | 'SPECIFIC_DATES'
  | 'TEMPORARY';

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const WEEKDAY_TE: Record<string, string> = {
  Monday: 'సోమవారం',
  Tuesday: 'మంగళవారం',
  Wednesday: 'బుధవారం',
  Thursday: 'గురువారం',
  Friday: 'శుక్రవారం',
  Saturday: 'శనివారం',
  Sunday: 'ఆదివారం',
  Daily: 'ప్రతిరోజూ',
  Everyday: 'ప్రతిరోజూ',
  'Every Day': 'ప్రతిరోజూ',
};

export interface ScheduleRecord {
  id: string;
  villageId: string;
  district: string;
  mandal: string;
  villageName: string;
  gramPanchayat: string | null;
  habitationWard: string | null;
  supplyArea: string;
  waterSource: string | null;
  supplyDay: string;
  startTime: string;
  endTime: string;
  frequency: ScheduleFrequency;
  effectiveStartDate: string;
  effectiveEndDate: string | null;
  specificDates: string[];
  instructions: string | null;
  status: ScheduleStatus;
  createdBy: string | null;
  updatedBy: string | null;
  publishedAt: string | null;
  versionNumber: number;
  changeReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleVersionEntry {
  id: string;
  scheduleId: string;
  versionNumber: number;
  changeType:
    | 'CREATED'
    | 'UPDATED'
    | 'ACTIVATED'
    | 'SUSPENDED'
    | 'CANCELLED'
    | 'RESTORED';
  changeReason: string | null;
  changedBy: string | null;
  changedByName: string | null;
  snapshot: Record<string, unknown>;
  createdAt: string;
}

export interface ScheduleFormInput {
  villageId: string;
  gramPanchayat: string;
  habitationWard: string;
  supplyArea: string;
  waterSource: string;
  supplyDay: string;
  startTime: string;
  endTime: string;
  frequency: ScheduleFrequency;
  effectiveStartDate: string;
  effectiveEndDate: string;
  specificDates: string[];
  instructions: string;
  status: ScheduleStatus;
  changeReason: string;
}

export interface ScheduleSummary {
  totalActive: number;
  todayCount: number;
  upcomingCount: number;
  recentlyUpdatedCount: number;
  inactiveCount: number;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekdayNameForDate(dateIso: string): string {
  const dt = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return 'Monday';
  const jsDay = dt.getDay(); // 0=Sun..6=Sat
  return WEEKDAYS[(jsDay + 6) % 7];
}

export function normalizeTimeHHMM(timeVal: string): string {
  return (timeVal || '').slice(0, 5);
}

export function parseTimeToMinutes(timeVal: string): number {
  const parts = normalizeTimeHHMM(timeVal).split(':');
  if (parts.length !== 2) return -1;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

export function getScheduleStatusLabel(
  status: ScheduleStatus,
  language: Language
): string {
  const map: Record<ScheduleStatus, { en: string; te: string }> = {
    DRAFT: { en: 'Draft', te: 'డ్రాఫ్ట్' },
    ACTIVE: { en: 'Active', te: 'చురుకుగా ఉంది' },
    SUSPENDED: { en: 'Suspended', te: 'తాత్కాలికంగా నిలిపివేయబడింది' },
    CANCELLED: { en: 'Cancelled', te: 'రద్దు చేయబడింది' },
  };
  return map[status][language];
}

export function getFrequencyLabel(
  frequency: ScheduleFrequency,
  language: Language
): string {
  const map: Record<ScheduleFrequency, { en: string; te: string }> = {
    DAILY: { en: 'Daily', te: 'ప్రతిరోజూ' },
    SELECTED_WEEKDAYS: { en: 'Selected Weekdays', te: 'ఎంచుకున్న వారపు రోజులు' },
    SPECIFIC_DATES: { en: 'Specific Dates', te: 'నిర్దిష్ట తేదీలు' },
    TEMPORARY: { en: 'Temporary Schedule', te: 'తాత్కాలిక షెడ్యూల్' },
  };
  return map[frequency][language];
}

export function formatSupplyDayLabel(dayStr: string, language: Language): string {
  if (language === 'en') return dayStr;
  return dayStr
    .split(',')
    .map((part) => {
      const trimmed = part.trim();
      return WEEKDAY_TE[trimmed] ?? trimmed;
    })
    .join(', ');
}

export function doesScheduleApplyOnDate(
  sched: Pick<
    ScheduleRecord,
    'frequency' | 'supplyDay' | 'effectiveStartDate' | 'effectiveEndDate' | 'specificDates'
  >,
  dateIso: string
): boolean {
  if (sched.effectiveStartDate && dateIso < sched.effectiveStartDate) {
    return false;
  }
  if (sched.effectiveEndDate && dateIso > sched.effectiveEndDate) {
    return false;
  }
  if (sched.frequency === 'DAILY') {
    return true;
  }
  if (sched.frequency === 'SPECIFIC_DATES') {
    return sched.specificDates.includes(dateIso);
  }
  const dayName = getWeekdayNameForDate(dateIso).toLowerCase();
  const raw = sched.supplyDay.toLowerCase();
  if (raw.includes('daily') || raw.includes('every day') || raw.includes('everyday')) {
    return true;
  }
  return raw
    .split(',')
    .map((d) => d.trim())
    .includes(dayName);
}

export function computeScheduleSummary(records: ScheduleRecord[]): ScheduleSummary {
  const todayIso = getTodayIsoDate();
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  let totalActive = 0;
  let todayCount = 0;
  let upcomingCount = 0;
  let recentlyUpdatedCount = 0;
  let inactiveCount = 0;

  for (const rec of records) {
    if (rec.status === 'ACTIVE') {
      totalActive += 1;
      if (doesScheduleApplyOnDate(rec, todayIso)) {
        todayCount += 1;
      }
      if (rec.effectiveStartDate > todayIso) {
        upcomingCount += 1;
      }
    } else if (rec.status === 'SUSPENDED' || rec.status === 'CANCELLED') {
      inactiveCount += 1;
    }

    const updatedMs = new Date(rec.updatedAt).getTime();
    if (!Number.isNaN(updatedMs) && updatedMs >= sevenDaysAgo) {
      recentlyUpdatedCount += 1;
    }
  }

  return {
    totalActive,
    todayCount,
    upcomingCount,
    recentlyUpdatedCount,
    inactiveCount,
  };
}

export function validateScheduleInput(
  input: ScheduleFormInput,
  language: Language
): string[] {
  const isTe = language === 'te';
  const errors: string[] = [];

  if (!input.villageId) {
    errors.push(isTe ? 'దయచేసి గ్రామాన్ని ఎంచుకోండి.' : 'Please select a village.');
  }
  if (!input.supplyArea.trim()) {
    errors.push(
      isTe ? 'సరఫరా ప్రదేశం తప్పనిసరి.' : 'Supply location / area is required.'
    );
  }
  if (!input.supplyDay.trim() && input.frequency !== 'SPECIFIC_DATES') {
    errors.push(
      isTe ? 'సరఫరా రోజును ఎంచుకోండి.' : 'Supply day selection is required.'
    );
  }
  if (input.frequency === 'SPECIFIC_DATES' && input.specificDates.length === 0) {
    errors.push(
      isTe
        ? 'కనీసం ఒక నిర్దిష్ట తేదీని జోడించండి.'
        : 'Add at least one specific date.'
    );
  }

  const startMins = parseTimeToMinutes(input.startTime);
  const endMins = parseTimeToMinutes(input.endTime);
  if (startMins < 0 || endMins < 0) {
    errors.push(
      isTe
        ? 'సరైన ప్రారంభ మరియు ముగింపు సమయాలను నమోదు చేయండి.'
        : 'Enter valid start and end times.'
    );
  } else if (endMins <= startMins) {
    errors.push(
      isTe
        ? 'ముగింపు సమయం ప్రారంభ సమయం కంటే తర్వాత ఉండాలి.'
        : 'End time must be later than start time.'
    );
  }

  if (!input.effectiveStartDate) {
    errors.push(
      isTe
        ? 'అమలు ప్రారంభ తేదీ తప్పనిసరి.'
        : 'Effective start date is required.'
    );
  }
  if (
    input.effectiveEndDate &&
    input.effectiveStartDate &&
    input.effectiveEndDate < input.effectiveStartDate
  ) {
    errors.push(
      isTe
        ? 'ముగింపు తేదీ ప్రారంభ తేదీ కంటే ముందు ఉండకూడదు.'
        : 'Effective end date cannot precede effective start date.'
    );
  }

  return errors;
}

/** Detects overlapping ACTIVE schedules for the same village & supply area. */
export function detectScheduleOverlaps(
  input: ScheduleFormInput,
  existing: ScheduleRecord[],
  excludeId?: string | null
): ScheduleRecord[] {
  if (input.status !== 'ACTIVE' || !input.villageId || !input.supplyArea.trim()) {
    return [];
  }

  const startMins = parseTimeToMinutes(input.startTime);
  const endMins = parseTimeToMinutes(input.endTime);
  if (startMins < 0 || endMins <= startMins) return [];

  const targetArea = input.supplyArea.trim().toLowerCase();
  const targetDays = new Set(
    input.supplyDay
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
  );

  return existing.filter((rec) => {
    if (excludeId && rec.id === excludeId) return false;
    if (rec.status !== 'ACTIVE') return false;
    if (rec.villageId !== input.villageId) return false;
    if (rec.supplyArea.trim().toLowerCase() !== targetArea) return false;

    // Date window overlap
    const aStart = input.effectiveStartDate || '0000-01-01';
    const aEnd = input.effectiveEndDate || '9999-12-31';
    const bStart = rec.effectiveStartDate || '0000-01-01';
    const bEnd = rec.effectiveEndDate || '9999-12-31';
    if (aEnd < bStart || bEnd < aStart) return false;

    // Time overlap
    const recStart = parseTimeToMinutes(rec.startTime);
    const recEnd = parseTimeToMinutes(rec.endTime);
    if (endMins <= recStart || recEnd <= startMins) return false;

    // Day / frequency overlap
    if (input.frequency === 'DAILY' || rec.frequency === 'DAILY') return true;
    if (input.frequency === 'SPECIFIC_DATES' && rec.frequency === 'SPECIFIC_DATES') {
      return input.specificDates.some((d) => rec.specificDates.includes(d));
    }
    const recDays = rec.supplyDay
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    return recDays.some((d) => targetDays.has(d));
  });
}

function isMissingColumnError(message: string | undefined): boolean {
  if (!message) return false;
  return /column .* does not exist/i.test(message) || /relation .* does not exist/i.test(message) || /42703/.test(message) || /42P01/.test(message);
}

export function normalizeScheduleRow(
  row: WaterSupplyScheduleRow,
  villagesById: Map<string, VillageRow>
): ScheduleRecord {
  const village = villagesById.get(row.village_id);
  const validStatuses: ScheduleStatus[] = ['DRAFT', 'ACTIVE', 'SUSPENDED', 'CANCELLED'];
  const validFrequencies: ScheduleFrequency[] = [
    'DAILY',
    'SELECTED_WEEKDAYS',
    'SPECIFIC_DATES',
    'TEMPORARY',
  ];

  const status: ScheduleStatus =
    row.status && validStatuses.includes(row.status) ? row.status : 'ACTIVE';
  const frequency: ScheduleFrequency =
    row.frequency && validFrequencies.includes(row.frequency)
      ? row.frequency
      : 'SELECTED_WEEKDAYS';

  return {
    id: row.id,
    villageId: row.village_id,
    district: village?.district ?? '',
    mandal: village?.mandal ?? '',
    villageName: village?.village_name ?? '',
    gramPanchayat: row.gram_panchayat ?? null,
    habitationWard: row.habitation_ward ?? null,
    supplyArea: row.supply_area,
    waterSource: row.water_source ?? null,
    supplyDay: row.supply_day,
    startTime: normalizeTimeHHMM(row.start_time),
    endTime: normalizeTimeHHMM(row.end_time),
    frequency,
    effectiveStartDate: row.effective_start_date ?? row.created_at.slice(0, 10),
    effectiveEndDate: row.effective_end_date ?? null,
    specificDates: Array.isArray(row.specific_dates) ? row.specific_dates : [],
    instructions: row.instructions ?? null,
    status,
    createdBy: row.created_by ?? null,
    updatedBy: row.updated_by ?? null,
    publishedAt: row.published_at ?? null,
    versionNumber: row.version_number ?? 1,
    changeReason: row.change_reason ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const waterScheduleService = {
  async fetchAdminData(): Promise<{
    schedules: ScheduleRecord[];
    villages: VillageRow[];
    profilesById: Record<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>;
    error: string | null;
    migrationPending: boolean;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        schedules: [],
        villages: [],
        profilesById: {},
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        migrationPending: false,
      };
    }

    const [schedRes, villagesRes, profilesRes] = await Promise.all([
      supabase
        .from('water_supply_schedules')
        .select('*')
        .order('updated_at', { ascending: false }),
      supabase
        .from('villages')
        .select('*')
        .order('village_name', { ascending: true }),
      supabase.from('profiles').select('id, full_name, role'),
    ]);

    if (schedRes.error || villagesRes.error) {
      return {
        schedules: [],
        villages: villagesRes.data ?? [],
        profilesById: {},
        error: schedRes.error?.message || villagesRes.error?.message || 'Failed to load schedules.',
        migrationPending: false,
      };
    }

    const villages = villagesRes.data ?? [];
    const villagesById = new Map(villages.map((v) => [v.id, v]));
    const rows = (schedRes.data ?? []) as WaterSupplyScheduleRow[];
    const migrationPending =
      rows.length > 0 && rows[0].status === undefined && rows[0].frequency === undefined;

    const profilesById: Record<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>> = {};
    for (const p of profilesRes.data ?? []) {
      profilesById[p.id] = p;
    }

    return {
      schedules: rows.map((r) => normalizeScheduleRow(r, villagesById)),
      villages,
      profilesById,
      error: null,
      migrationPending,
    };
  },

  async fetchVersionHistory(
    scheduleId: string,
    profilesById: Record<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>
  ): Promise<{
    versions: ScheduleVersionEntry[];
    error: string | null;
    migrationPending: boolean;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        versions: [],
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        migrationPending: false,
      };
    }

    const res = await supabase
      .from('water_supply_schedule_versions')
      .select('*')
      .eq('schedule_id', scheduleId)
      .order('version_number', { ascending: false });

    if (res.error) {
      return {
        versions: [],
        error: res.error.message,
        migrationPending: isMissingColumnError(res.error.message),
      };
    }

    const versions: ScheduleVersionEntry[] = (res.data ?? []).map((row) => ({
      id: row.id,
      scheduleId: row.schedule_id,
      versionNumber: row.version_number,
      changeType: row.change_type,
      changeReason: row.change_reason,
      changedBy: row.changed_by,
      changedByName: row.changed_by ? (profilesById[row.changed_by]?.full_name ?? null) : null,
      snapshot:
        row.snapshot && typeof row.snapshot === 'object' && !Array.isArray(row.snapshot)
          ? (row.snapshot as Record<string, unknown>)
          : {},
      createdAt: row.created_at,
    }));

    return { versions, error: null, migrationPending: false };
  },

  async createSchedule(input: ScheduleFormInput): Promise<{
    id: string | null;
    error: string | null;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return { id: null, error: SUPABASE_NOT_CONFIGURED_ERROR };
    }

    const supplyDayVal =
      input.frequency === 'DAILY'
        ? 'Daily'
        : input.frequency === 'SPECIFIC_DATES'
          ? input.specificDates.join(', ')
          : input.supplyDay.trim();

    const payload = {
      village_id: input.villageId,
      gram_panchayat: input.gramPanchayat.trim() || null,
      habitation_ward: input.habitationWard.trim() || null,
      supply_area: input.supplyArea.trim(),
      water_source: input.waterSource.trim() || null,
      supply_day: supplyDayVal,
      start_time: input.startTime,
      end_time: input.endTime,
      frequency: input.frequency,
      effective_start_date: input.effectiveStartDate,
      effective_end_date: input.effectiveEndDate || null,
      specific_dates:
        input.frequency === 'SPECIFIC_DATES' ? input.specificDates : null,
      instructions: input.instructions.trim() || null,
      status: input.status,
      change_reason: input.changeReason.trim() || null,
    };

    const res = await supabase
      .from('water_supply_schedules')
      .insert(payload)
      .select('id')
      .single();

    if (res.error) {
      return { id: null, error: res.error.message };
    }
    return { id: res.data.id, error: null };
  },

  async updateSchedule(
    scheduleId: string,
    input: ScheduleFormInput
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: SUPABASE_NOT_CONFIGURED_ERROR };
    }

    const supplyDayVal =
      input.frequency === 'DAILY'
        ? 'Daily'
        : input.frequency === 'SPECIFIC_DATES'
          ? input.specificDates.join(', ')
          : input.supplyDay.trim();

    const res = await supabase
      .from('water_supply_schedules')
      .update({
        village_id: input.villageId,
        gram_panchayat: input.gramPanchayat.trim() || null,
        habitation_ward: input.habitationWard.trim() || null,
        supply_area: input.supplyArea.trim(),
        water_source: input.waterSource.trim() || null,
        supply_day: supplyDayVal,
        start_time: input.startTime,
        end_time: input.endTime,
        frequency: input.frequency,
        effective_start_date: input.effectiveStartDate,
        effective_end_date: input.effectiveEndDate || null,
        specific_dates:
          input.frequency === 'SPECIFIC_DATES' ? input.specificDates : null,
        instructions: input.instructions.trim() || null,
        status: input.status,
        change_reason: input.changeReason.trim() || null,
      })
      .eq('id', scheduleId);

    return { error: res.error?.message ?? null };
  },

  async setScheduleStatus(
    scheduleId: string,
    status: ScheduleStatus,
    changeReason?: string
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: SUPABASE_NOT_CONFIGURED_ERROR };
    }

    const res = await supabase
      .from('water_supply_schedules')
      .update({
        status,
        change_reason: changeReason?.trim() || null,
      })
      .eq('id', scheduleId);

    return { error: res.error?.message ?? null };
  },

  async deleteDraftSchedule(scheduleId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: SUPABASE_NOT_CONFIGURED_ERROR };
    }

    const res = await supabase
      .from('water_supply_schedules')
      .delete()
      .eq('id', scheduleId)
      .eq('status', 'DRAFT');

    return { error: res.error?.message ?? null };
  },
};

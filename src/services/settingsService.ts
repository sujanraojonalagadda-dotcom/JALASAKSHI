import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ApplicationSettingRow,
  ComplaintCategoryRow,
  DistrictRow,
  GramPanchayatRow,
  Json,
  MandalRow,
  ServiceResult,
  SettingCategory,
  SettingScopeType,
  StateRow,
  VillageRow,
  WardRow,
} from '../types/database';

export const APP_DISPLAY_VERSION = '1.0.0';

export interface GeneralSettingsConfig {
  displayName: string;
  description: string;
  officialEmail: string;
  officialPhone: string;
  defaultLanguage: 'en' | 'te';
  timezone: string;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'DD MMM YYYY';
  timeFormat: '12h' | '24h';
  defaultState: string;
}

export interface PanchayatContactConfig {
  officialPhone: string;
  officialEmail: string;
  officeAddress: string;
  officerName: string;
}

export interface NotificationSettingsConfig {
  inAppEnabled: boolean;
  complaintSubmitted: boolean;
  verificationUpdates: boolean;
  workerAssignments: boolean;
  resolutionApproved: boolean;
  scheduleChanges: boolean;
  volunteerAnnouncements: boolean;
  adminAnnouncements: boolean;
}

export interface LanguageAccessibilityConfig {
  defaultLanguage: 'en' | 'te';
  fontScale: 'STANDARD' | 'LARGE';
  highContrast: boolean;
}

export interface MapSettingsConfig {
  defaultZoom: number;
  defaultVillageId: string;
  showComplaints: boolean;
  showInfrastructure: boolean;
  showWardBoundaries: boolean;
  enableClustering: boolean;
}

export interface OperationalSettingsConfig {
  workingHours: string;
  officeContactInfo: string;
  followUpReminderHours: number | null;
  notifyOnWorkerAssignment: boolean;
  notifyOnVolunteerAnnouncement: boolean;
  notifyOnSchedulePublish: boolean;
}

export interface SettingsDraftState {
  general: GeneralSettingsConfig;
  panchayat: PanchayatContactConfig;
  notifications: NotificationSettingsConfig;
  language: LanguageAccessibilityConfig;
  map: MapSettingsConfig;
  operational: OperationalSettingsConfig;
}

export const INITIAL_DEFAULTS: SettingsDraftState = {
  general: {
    displayName: 'JALASAKHI',
    description: 'Village Drinking Water Supply Monitoring & Grievance Portal',
    officialEmail: '',
    officialPhone: '',
    defaultLanguage: 'en',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    defaultState: 'Andhra Pradesh',
  },
  panchayat: {
    officialPhone: '',
    officialEmail: '',
    officeAddress: '',
    officerName: '',
  },
  notifications: {
    inAppEnabled: true,
    complaintSubmitted: true,
    verificationUpdates: true,
    workerAssignments: true,
    resolutionApproved: true,
    scheduleChanges: true,
    volunteerAnnouncements: true,
    adminAnnouncements: true,
  },
  language: {
    defaultLanguage: 'en',
    fontScale: 'STANDARD',
    highContrast: false,
  },
  map: {
    defaultZoom: 7,
    defaultVillageId: '',
    showComplaints: true,
    showInfrastructure: true,
    showWardBoundaries: true,
    enableClustering: true,
  },
  operational: {
    workingHours: '',
    officeContactInfo: '',
    followUpReminderHours: null,
    notifyOnWorkerAssignment: true,
    notifyOnVolunteerAnnouncement: true,
    notifyOnSchedulePublish: true,
  },
};

export interface SystemHealthSnapshot {
  checkedAt: string;
  supabaseConfigured: boolean;
  databaseReachable: boolean;
  authActive: boolean;
  notificationsAvailable: boolean;
  gisAvailable: boolean;
  apiHealthy: boolean;
  environment: 'Development' | 'Production';
  ivrStatus: 'Not Configured – Integration Postponed';
}

export interface SettingsSnapshot {
  rawSettings: ApplicationSettingRow[];
  draft: SettingsDraftState;
  categories: ComplaintCategoryRow[];
  categoryUsageCounts: Record<string, number>;
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  wards: WardRow[];
  profileNamesById: Record<string, string>;
  health: SystemHealthSnapshot;
  migrationPending: boolean;
  lastUpdatedAt: string | null;
  lastUpdatedBy: string | null;
}

function isMissingRelation(code?: string | null, message?: string | null): boolean {
  const m = (message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    m.includes('does not exist') ||
    m.includes('could not find the table')
  );
}

function asObj(value: Json | undefined): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function asStr(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback;
}

function asBool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function asNum(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function asNullableNum(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function hydrateDraftFromRows(
  rows: ApplicationSettingRow[],
  targetVillageId: string | null
): SettingsDraftState {
  const findSetting = (
    category: SettingCategory,
    key: string,
    preferVillage = false
  ): Record<string, unknown> | null => {
    if (preferVillage && targetVillageId) {
      const villageMatch = rows.find(
        (r) =>
          r.category === category &&
          r.setting_key === key &&
          r.scope_type === 'VILLAGE' &&
          r.village_id === targetVillageId
      );
      if (villageMatch) return asObj(villageMatch.setting_value);
    }
    const globalMatch = rows.find(
      (r) =>
        r.category === category &&
        r.setting_key === key &&
        r.scope_type === 'GLOBAL'
    );
    return globalMatch ? asObj(globalMatch.setting_value) : null;
  };

  const gen = findSetting('GENERAL', 'application_profile') ?? {};
  const pan = findSetting('PANCHAYAT', 'office_contacts', true) ?? {};
  const notif = findSetting('NOTIFICATIONS', 'in_app_preferences') ?? {};
  const lang = findSetting('LANGUAGE', 'language_accessibility') ?? {};
  const map = findSetting('MAP', 'gis_defaults', true) ?? {};
  const ops = findSetting('OPERATIONAL', 'operational_defaults', true) ?? {};

  const defLang = asStr(gen.defaultLanguage, 'en') === 'te' ? 'te' : 'en';
  const langDefault = asStr(lang.defaultLanguage, defLang) === 'te' ? 'te' : 'en';
  const df = asStr(gen.dateFormat, 'DD/MM/YYYY');
  const validDateFormat =
    df === 'YYYY-MM-DD' || df === 'DD MMM YYYY' ? df : 'DD/MM/YYYY';

  return {
    general: {
      displayName: asStr(gen.displayName, INITIAL_DEFAULTS.general.displayName),
      description: asStr(gen.description, INITIAL_DEFAULTS.general.description),
      officialEmail: asStr(gen.officialEmail, ''),
      officialPhone: asStr(gen.officialPhone, ''),
      defaultLanguage: defLang,
      timezone: asStr(gen.timezone, INITIAL_DEFAULTS.general.timezone),
      dateFormat: validDateFormat,
      timeFormat: asStr(gen.timeFormat, '12h') === '24h' ? '24h' : '12h',
      defaultState: asStr(gen.defaultState, INITIAL_DEFAULTS.general.defaultState),
    },
    panchayat: {
      officialPhone: asStr(pan.officialPhone, ''),
      officialEmail: asStr(pan.officialEmail, ''),
      officeAddress: asStr(pan.officeAddress, ''),
      officerName: asStr(pan.officerName, ''),
    },
    notifications: {
      inAppEnabled: true, // Always on for operational integrity
      complaintSubmitted: asBool(notif.complaintSubmitted, true),
      verificationUpdates: asBool(notif.verificationUpdates, true),
      workerAssignments: asBool(notif.workerAssignments, true),
      resolutionApproved: asBool(notif.resolutionApproved, true),
      scheduleChanges: asBool(notif.scheduleChanges, true),
      volunteerAnnouncements: asBool(notif.volunteerAnnouncements, true),
      adminAnnouncements: asBool(notif.adminAnnouncements, true),
    },
    language: {
      defaultLanguage: langDefault,
      fontScale: asStr(lang.fontScale, 'STANDARD') === 'LARGE' ? 'LARGE' : 'STANDARD',
      highContrast: asBool(lang.highContrast, false),
    },
    map: {
      defaultZoom: Math.min(18, Math.max(5, asNum(map.defaultZoom, 7))),
      defaultVillageId: asStr(map.defaultVillageId, ''),
      showComplaints: asBool(map.showComplaints, true),
      showInfrastructure: asBool(map.showInfrastructure, true),
      showWardBoundaries: asBool(map.showWardBoundaries, true),
      enableClustering: asBool(map.enableClustering, true),
    },
    operational: {
      workingHours: asStr(ops.workingHours, ''),
      officeContactInfo: asStr(ops.officeContactInfo, ''),
      followUpReminderHours: asNullableNum(ops.followUpReminderHours),
      notifyOnWorkerAssignment: asBool(ops.notifyOnWorkerAssignment, true),
      notifyOnVolunteerAnnouncement: asBool(ops.notifyOnVolunteerAnnouncement, true),
      notifyOnSchedulePublish: asBool(ops.notifyOnSchedulePublish, true),
    },
  };
}

export async function checkSystemHealth(): Promise<SystemHealthSnapshot> {
  const isProd = import.meta.env.PROD === true;
  let databaseReachable = false;
  let authActive = false;
  let notificationsAvailable = false;
  let gisAvailable = false;
  let apiHealthy = false;

  if (isSupabaseConfigured && supabase) {
    const [sessionRes, dbRes, notifRes, gisRes] = await Promise.all([
      supabase.auth.getSession(),
      supabase.from('villages').select('id').limit(1),
      supabase.from('notifications').select('id').limit(1),
      supabase.from('water_infrastructure').select('id').limit(1),
    ]);
    authActive = Boolean(sessionRes.data.session?.user?.id);
    databaseReachable = !dbRes.error;
    notificationsAvailable = !notifRes.error;
    gisAvailable = !gisRes.error;
  }

  try {
    const res = await fetch('/api/health');
    apiHealthy = res.ok;
  } catch {
    apiHealthy = false;
  }

  return {
    checkedAt: new Date().toISOString(),
    supabaseConfigured: isSupabaseConfigured,
    databaseReachable,
    authActive,
    notificationsAvailable,
    gisAvailable,
    apiHealthy,
    environment: isProd ? 'Production' : 'Development',
    ivrStatus: 'Not Configured – Integration Postponed',
  };
}

export async function fetchSettingsSnapshot(
  targetVillageId: string | null
): Promise<ServiceResult<SettingsSnapshot>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  let migrationPending = false;

  const [
    settingsRes,
    categoriesRes,
    statesRes,
    districtsRes,
    mandalsRes,
    gpsRes,
    villagesRes,
    wardsRes,
    complaintsCatsRes,
    health,
  ] = await Promise.all([
    supabase
      .from('application_settings')
      .select('*')
      .order('updated_at', { ascending: false }),
    supabase
      .from('complaint_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('category_name', { ascending: true }),
    supabase.from('states').select('*').order('state_name', { ascending: true }),
    supabase.from('districts').select('*').order('district_name', { ascending: true }),
    supabase.from('mandals').select('*').order('mandal_name', { ascending: true }),
    supabase.from('gram_panchayats').select('*').order('panchayat_name', { ascending: true }),
    supabase
      .from('villages')
      .select('id, village_name, mandal, district, state, pincode, mandal_id, gram_panchayat_id, status, habitation_type, latitude, longitude, created_at, updated_at')
      .order('village_name', { ascending: true }),
    supabase
      .from('wards')
      .select('id, village_id, ward_number, ward_name, status, latitude, longitude, created_at, updated_at')
      .order('ward_number', { ascending: true }),
    supabase.from('complaints').select('complaint_category').limit(5000),
    checkSystemHealth(),
  ]);

  let rawSettings: ApplicationSettingRow[] = [];
  if (settingsRes.error) {
    if (isMissingRelation(settingsRes.error.code, settingsRes.error.message)) {
      migrationPending = true;
    } else {
      return { data: null, error: settingsRes.error.message, configured: true };
    }
  } else {
    rawSettings = (settingsRes.data ?? []) as ApplicationSettingRow[];
  }

  let categories: ComplaintCategoryRow[] = [];
  if (categoriesRes.error) {
    if (isMissingRelation(categoriesRes.error.code, categoriesRes.error.message)) {
      migrationPending = true;
    }
  } else {
    categories = (categoriesRes.data ?? []) as ComplaintCategoryRow[];
  }

  const categoryUsageCounts: Record<string, number> = {};
  for (const row of complaintsCatsRes.data ?? []) {
    const key = String(row.complaint_category ?? '').trim().toLowerCase();
    if (!key) continue;
    categoryUsageCounts[key] = (categoryUsageCounts[key] ?? 0) + 1;
  }

  // Resolve actor names for "Updated by"
  const actorIds = Array.from(
    new Set(
      rawSettings
        .map((r) => r.updated_by)
        .filter((id): id is string => Boolean(id))
    )
  );
  const profileNamesById: Record<string, string> = {};
  if (actorIds.length > 0) {
    const pRes = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', actorIds);
    for (const p of pRes.data ?? []) {
      profileNamesById[p.id] = p.full_name;
    }
  }

  const latestSetting = rawSettings[0] ?? null;

  return {
    data: {
      rawSettings,
      draft: hydrateDraftFromRows(rawSettings, targetVillageId),
      categories,
      categoryUsageCounts,
      states: (statesRes.data ?? []) as StateRow[],
      districts: (districtsRes.data ?? []) as DistrictRow[],
      mandals: (mandalsRes.data ?? []) as MandalRow[],
      gramPanchayats: (gpsRes.data ?? []) as GramPanchayatRow[],
      villages: (villagesRes.data ?? []) as VillageRow[],
      wards: (wardsRes.data ?? []) as WardRow[],
      profileNamesById,
      health,
      migrationPending,
      lastUpdatedAt: latestSetting?.updated_at ?? null,
      lastUpdatedBy: latestSetting?.updated_by
        ? profileNamesById[latestSetting.updated_by] ?? null
        : null,
    },
    error: null,
    configured: true,
  };
}

export async function saveSettingRecord(params: {
  existingRows: ApplicationSettingRow[];
  scopeType: SettingScopeType;
  villageId: string | null;
  category: SettingCategory;
  settingKey: string;
  settingValue: Json;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  const resolvedVillageId =
    params.scopeType === 'VILLAGE' ? params.villageId : null;

  const existing = params.existingRows.find(
    (r) =>
      r.scope_type === params.scopeType &&
      r.village_id === resolvedVillageId &&
      r.gram_panchayat_id === null &&
      r.category === params.category &&
      r.setting_key === params.settingKey
  );

  if (existing) {
    const { error } = await supabase
      .from('application_settings')
      .update({ setting_value: params.settingValue })
      .eq('id', existing.id);
    if (error) return { data: null, error: error.message, configured: true };
    return { data: true, error: null, configured: true };
  }

  const { error } = await supabase.from('application_settings').insert({
    scope_type: params.scopeType,
    gram_panchayat_id: null,
    village_id: resolvedVillageId,
    category: params.category,
    setting_key: params.settingKey,
    setting_value: params.settingValue,
  });

  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function upsertComplaintCategory(params: {
  id?: string;
  categoryKey: string;
  categoryName: string;
  nameTe: string;
  description: string;
  advisoryTargetHours: number | null;
  sortOrder: number;
  isActive: boolean;
}): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  const normalizedKey = params.categoryKey
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_');

  if (params.id) {
    const { error } = await supabase
      .from('complaint_categories')
      .update({
        category_name: params.categoryName.trim(),
        name_te: params.nameTe.trim() || null,
        description: params.description.trim() || null,
        advisory_target_hours: params.advisoryTargetHours,
        sort_order: params.sortOrder,
        is_active: params.isActive,
      })
      .eq('id', params.id);
    if (error) return { data: null, error: error.message, configured: true };
    return { data: true, error: null, configured: true };
  }

  const { error } = await supabase.from('complaint_categories').insert({
    category_key: normalizedKey,
    category_name: params.categoryName.trim(),
    name_te: params.nameTe.trim() || null,
    description: params.description.trim() || null,
    advisory_target_hours: params.advisoryTargetHours,
    sort_order: params.sortOrder,
    is_active: params.isActive,
  });
  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function toggleComplaintCategoryActive(
  id: string,
  isActive: boolean
): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  const { error } = await supabase
    .from('complaint_categories')
    .update({ is_active: isActive })
    .eq('id', id);
  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

export async function deleteComplaintCategory(
  id: string
): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }
  const { error } = await supabase
    .from('complaint_categories')
    .delete()
    .eq('id', id);
  if (error) return { data: null, error: error.message, configured: true };
  return { data: true, error: null, configured: true };
}

import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type { Language } from '../types/app';
import type { AuditLogRow, Json, ProfileRow, VillageRow } from '../types/database';

export type AuditCategory =
  | 'COMPLAINT'
  | 'WORKER'
  | 'VOLUNTEER'
  | 'CITIZEN'
  | 'ADMINISTRATIVE'
  | 'SECURITY';

export type AuditResult = 'SUCCESS' | 'DENIED' | 'FAILED';

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  actorName: string | null;
  actorRole: string;
  actorType: 'USER' | 'SYSTEM';
  action: string;
  category: AuditCategory;
  entityType: string;
  entityId: string | null;
  villageId: string | null;
  villageName: string | null;
  description: string;
  result: AuditResult;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  eventKey: string | null;
  createdAt: string;
}

export interface AuditLogFilters {
  dateFrom?: string;
  dateTo?: string;
  actorId?: string;
  role?: string;
  category?: AuditCategory | 'ALL';
  entityType?: string;
  villageId?: string;
  searchEntityId?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditSummaryCounts {
  total: number;
  today: number;
  complaintChanges: number;
  assignmentChanges: number;
  accountChanges: number;
  securityEvents: number;
}

export interface AuditFilterOptions {
  villages: Array<Pick<VillageRow, 'id' | 'village_name' | 'mandal' | 'district'>>;
  actors: Array<Pick<ProfileRow, 'id' | 'full_name' | 'role'>>;
  entityTypes: string[];
}

export const AUDIT_PAGE_SIZE = 20;

const SENSITIVE_KEY_PATTERN =
  /(password|passwd|secret|token|api_?key|authorization|cookie|credential|service_role|private_key|otp|pin|hash)/i;

/** Defense-in-depth client-side redaction so credentials/tokens are never rendered. */
export function redactSensitiveObject(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveObject(item));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = redactSensitiveObject(val);
      }
    }
    return out;
  }
  return value;
}

function asRecord(value: Json | null | undefined): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return redactSensitiveObject(value) as Record<string, unknown>;
}

function inferCategoryFromAction(action: string, entityType: string): AuditCategory {
  const act = action.toUpperCase();
  const ent = entityType.toLowerCase();
  if (act.includes('SECURITY') || act.includes('UNAUTHORIZED') || act.includes('DENIED') || act.includes('FORBIDDEN')) {
    return 'SECURITY';
  }
  if (act.includes('ASSISTED') || act.includes('VOLUNTEER') || ent.includes('volunteer')) {
    return 'VOLUNTEER';
  }
  if (act.includes('CITIZEN')) {
    return 'CITIZEN';
  }
  if (
    act.includes('WORKER') ||
    act.includes('ASSIGNMENT_ACCEPTED') ||
    act.includes('ASSIGNMENT_DECLINED')
  ) {
    return 'WORKER';
  }
  if (act.includes('COMPLAINT') || act.includes('CLARIFICATION') || act.includes('COMPLETION') || act.includes('ASSIGN')) {
    return 'COMPLAINT';
  }
  return 'ADMINISTRATIVE';
}

function formatActionLabelFallback(action: string): string {
  return action
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getAuditCategoryLabel(category: AuditCategory, language: Language): string {
  const labels: Record<AuditCategory, { en: string; te: string }> = {
    COMPLAINT: { en: 'Complaint', te: 'ఫిర్యాదు' },
    WORKER: { en: 'Worker', te: 'కార్మికుడు' },
    VOLUNTEER: { en: 'Volunteer', te: 'వాలంటీర్' },
    CITIZEN: { en: 'Citizen', te: 'పౌరుడు' },
    ADMINISTRATIVE: { en: 'Administrative', te: 'పరిపాలన' },
    SECURITY: { en: 'Security', te: 'భద్రత' },
  };
  return labels[category][language];
}

export function getAuditEntityTypeLabel(entityType: string, language: Language): string {
  const map: Record<string, { en: string; te: string }> = {
    complaint: { en: 'Complaint', te: 'ఫిర్యాదు' },
    worker_assignment: { en: 'Assignment', te: 'అసైన్‌మెంట్' },
    volunteer_assistance: { en: 'Volunteer Report', te: 'వాలంటీర్ నివేదిక' },
    profile: { en: 'Account / Profile', te: 'ఖాతా / ప్రొఫైల్' },
    water_schedule: { en: 'Water Schedule', te: 'నీటి సరఫరా షెడ్యూల్' },
    village: { en: 'Village', te: 'గ్రామం' },
  };
  const entry = map[entityType.toLowerCase()];
  return entry ? entry[language] : entityType || (language === 'te' ? 'అందుబాటులో లేదు' : 'Not available');
}

export function getAuditRoleLabel(role: string, language: Language): string {
  const map: Record<string, { en: string; te: string }> = {
    ADMINISTRATOR: { en: 'Administrator', te: 'నిర్వాహకుడు' },
    FIELD_WORKER: { en: 'Field Worker', te: 'ఫీల్డ్ వర్కర్' },
    VILLAGE_VOLUNTEER: { en: 'Village Volunteer', te: 'గ్రామ వాలంటీర్' },
    CITIZEN: { en: 'Citizen', te: 'పౌరుడు' },
    SYSTEM: { en: 'System', te: 'సిస్టమ్' },
    UNKNOWN: { en: 'Not available', te: 'అందుబాటులో లేదు' },
  };
  return map[role]?.[language] ?? role;
}

export function getAuditResultLabel(result: AuditResult, language: Language): string {
  const map: Record<AuditResult, { en: string; te: string }> = {
    SUCCESS: { en: 'Success', te: 'విజయం' },
    DENIED: { en: 'Denied', te: 'నిరాకరించబడింది' },
    FAILED: { en: 'Failed', te: 'విఫలమైంది' },
  };
  return map[result][language];
}

function normalizeRow(
  row: AuditLogRow,
  profilesById: Map<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>,
  villagesById: Map<string, Pick<VillageRow, 'id' | 'village_name' | 'mandal' | 'district'>>
): AuditLogEntry {
  const detailsRecord = asRecord(row.details) ?? {};
  const description =
    typeof detailsRecord.description === 'string' && detailsRecord.description.trim()
      ? detailsRecord.description
      : formatActionLabelFallback(row.action);

  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(detailsRecord)) {
    if (k !== 'description') {
      metadata[k] = v;
    }
  }

  const profile = row.actor_id ? profilesById.get(row.actor_id) : undefined;
  const actorType: 'USER' | 'SYSTEM' =
    row.actor_type === 'SYSTEM' || !row.actor_id ? 'SYSTEM' : 'USER';

  const actorRole =
    row.actor_role ||
    (actorType === 'SYSTEM' ? 'SYSTEM' : profile?.role || 'UNKNOWN');

  const validCategories: AuditCategory[] = [
    'COMPLAINT',
    'WORKER',
    'VOLUNTEER',
    'CITIZEN',
    'ADMINISTRATIVE',
    'SECURITY',
  ];
  const category: AuditCategory =
    row.category && validCategories.includes(row.category)
      ? row.category
      : inferCategoryFromAction(row.action, row.entity_type);

  const validResults: AuditResult[] = ['SUCCESS', 'DENIED', 'FAILED'];
  const result: AuditResult =
    row.result && validResults.includes(row.result) ? row.result : 'SUCCESS';

  const villageId =
    row.village_id ??
    (typeof metadata.village_id === 'string' ? metadata.village_id : null);
  const village = villageId ? villagesById.get(villageId) : undefined;

  return {
    id: row.id,
    actorId: row.actor_id,
    actorName:
      actorType === 'SYSTEM'
        ? 'System'
        : profile?.full_name || null,
    actorRole,
    actorType,
    action: row.action,
    category,
    entityType: row.entity_type,
    entityId: row.entity_id,
    villageId,
    villageName: village?.village_name ?? null,
    description,
    result,
    beforeData: asRecord(row.before_data),
    afterData: asRecord(row.after_data),
    metadata,
    eventKey: row.event_key ?? null,
    createdAt: row.created_at,
  };
}

function isMissingColumnError(message: string | undefined): boolean {
  if (!message) return false;
  return /column .* does not exist/i.test(message) || /42703/.test(message);
}

export const auditLogService = {
  async fetchFilterOptions(): Promise<{
    data: AuditFilterOptions;
    error: string | null;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: { villages: [], actors: [], entityTypes: [] },
        error: SUPABASE_NOT_CONFIGURED_ERROR,
      };
    }

    const [villagesRes, profilesRes] = await Promise.all([
      supabase
        .from('villages')
        .select('id, village_name, mandal, district')
        .order('village_name', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, role')
        .order('full_name', { ascending: true }),
    ]);

    if (villagesRes.error || profilesRes.error) {
      return {
        data: { villages: [], actors: [], entityTypes: [] },
        error: villagesRes.error?.message || profilesRes.error?.message || 'Failed to load filters.',
      };
    }

    return {
      data: {
        villages: villagesRes.data ?? [],
        actors: profilesRes.data ?? [],
        entityTypes: [
          'complaint',
          'worker_assignment',
          'volunteer_assistance',
          'profile',
          'water_schedule',
          'village',
        ],
      },
      error: null,
    };
  },

  async fetchSummaryCounts(): Promise<{
    data: AuditSummaryCounts;
    error: string | null;
    migrationPending: boolean;
  }> {
    const empty: AuditSummaryCounts = {
      total: 0,
      today: 0,
      complaintChanges: 0,
      assignmentChanges: 0,
      accountChanges: 0,
      securityEvents: 0,
    };

    if (!isSupabaseConfigured || !supabase) {
      return { data: empty, error: SUPABASE_NOT_CONFIGURED_ERROR, migrationPending: false };
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayIso = startOfToday.toISOString();

    const [totalRes, todayRes, complaintRes, assignRes, accountRes, securityRes] =
      await Promise.all([
        supabase.from('audit_logs').select('id', { count: 'exact', head: true }),
        supabase
          .from('audit_logs')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', todayIso),
        supabase
          .from('audit_logs')
          .select('id', { count: 'exact', head: true })
          .eq('entity_type', 'complaint'),
        supabase
          .from('audit_logs')
          .select('id', { count: 'exact', head: true })
          .eq('entity_type', 'worker_assignment'),
        supabase
          .from('audit_logs')
          .select('id', { count: 'exact', head: true })
          .eq('entity_type', 'profile'),
        supabase
          .from('audit_logs')
          .select('id', { count: 'exact', head: true })
          .eq('category', 'SECURITY'),
      ]);

    const firstError =
      totalRes.error ||
      todayRes.error ||
      complaintRes.error ||
      assignRes.error ||
      accountRes.error;

    if (firstError) {
      return {
        data: empty,
        error: firstError.message,
        migrationPending: isMissingColumnError(firstError.message),
      };
    }

    const securityMissingCol = isMissingColumnError(securityRes.error?.message);

    return {
      data: {
        total: totalRes.count ?? 0,
        today: todayRes.count ?? 0,
        complaintChanges: complaintRes.count ?? 0,
        assignmentChanges: assignRes.count ?? 0,
        accountChanges: accountRes.count ?? 0,
        securityEvents: securityMissingCol ? 0 : (securityRes.count ?? 0),
      },
      error: securityMissingCol ? null : (securityRes.error?.message ?? null),
      migrationPending: securityMissingCol,
    };
  },

  async fetchLogs(
    filters: AuditLogFilters,
    filterOptions: AuditFilterOptions
  ): Promise<{
    rows: AuditLogEntry[];
    totalCount: number;
    error: string | null;
    migrationPending: boolean;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        rows: [],
        totalCount: 0,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        migrationPending: false,
      };
    }

    const page = Math.max(1, filters.page ?? 1);
    const pageSize = filters.pageSize ?? AUDIT_PAGE_SIZE;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (filters.dateFrom) {
      query = query.gte('created_at', `${filters.dateFrom}T00:00:00.000Z`);
    }
    if (filters.dateTo) {
      query = query.lte('created_at', `${filters.dateTo}T23:59:59.999Z`);
    }
    if (filters.actorId) {
      query = query.eq('actor_id', filters.actorId);
    }
    if (filters.role) {
      query = query.eq('actor_role', filters.role);
    }
    if (filters.category && filters.category !== 'ALL') {
      query = query.eq('category', filters.category);
    }
    if (filters.entityType) {
      query = query.eq('entity_type', filters.entityType);
    }
    if (filters.villageId) {
      query = query.eq('village_id', filters.villageId);
    }
    if (filters.searchEntityId && filters.searchEntityId.trim()) {
      const needle = filters.searchEntityId.trim();
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          needle
        );
      if (isUuid) {
        query = query.eq('entity_id', needle);
      } else {
        query = query.ilike('action', `%${needle}%`);
      }
    }

    const res = await query;
    if (res.error) {
      const missingCol = isMissingColumnError(res.error.message);
      return {
        rows: [],
        totalCount: 0,
        error: missingCol
          ? 'Please run the Step 6.11 database migration (20261225_audit_logs_system.sql) to enable this filter.'
          : res.error.message,
        migrationPending: missingCol,
      };
    }

    const profilesById = new Map(filterOptions.actors.map((a) => [a.id, a]));
    const villagesById = new Map(filterOptions.villages.map((v) => [v.id, v]));

    const rows = ((res.data ?? []) as AuditLogRow[]).map((row) =>
      normalizeRow(row, profilesById, villagesById)
    );

    return {
      rows,
      totalCount: res.count ?? rows.length,
      error: null,
      migrationPending: false,
    };
  },
};

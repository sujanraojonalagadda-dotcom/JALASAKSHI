import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  ComplaintPriority,
  ComplaintStatus,
  DistrictRow,
  GramPanchayatRow,
  InfrastructureStatus,
  InfrastructureType,
  Json,
  MandalRow,
  ReportingMethod,
  ServiceResult,
  StateRow,
  VillageRow,
  WardRow,
  WaterInfrastructureRow,
} from '../types/database';

export interface GisComplaintItem {
  id: string;
  complaint_number: string;
  village_id: string;
  complaint_category: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  latitude: number | null;
  longitude: number | null;
  landmark: string | null;
  submitted_at: string;
  reporting_method: ReportingMethod;
  assigned_worker_name: string | null;
}

export interface GisDataSnapshot {
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  wards: WardRow[];
  complaints: GisComplaintItem[];
  infrastructure: WaterInfrastructureRow[];
  infrastructureMigrationPending: boolean;
  wardGeometryMigrationPending: boolean;
  fetchedAt: string;
}

export interface SaveInfrastructureInput {
  id?: string;
  infrastructure_name: string;
  infrastructure_type: InfrastructureType;
  village_id: string;
  ward_id: string | null;
  latitude: number | null;
  longitude: number | null;
  geometry_geojson: Json | null;
  description: string | null;
  operational_status: InfrastructureStatus;
}

export function isValidCoordPair(
  lat: number | null | undefined,
  lng: number | null | undefined
): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function isMissingRelationError(code?: string | null, message?: string | null): boolean {
  const m = (message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    m.includes('does not exist') ||
    m.includes('could not find the table')
  );
}

function isMissingColumnError(code?: string | null, message?: string | null): boolean {
  const m = (message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    m.includes('column') && m.includes('does not exist')
  );
}

function isValidGeoJsonObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  const t = obj.type;
  if (typeof t !== 'string') return false;
  const validTypes = new Set([
    'Point',
    'MultiPoint',
    'LineString',
    'MultiLineString',
    'Polygon',
    'MultiPolygon',
    'GeometryCollection',
    'Feature',
    'FeatureCollection',
  ]);
  return validTypes.has(t);
}

export function parseGeoJsonInput(raw: string): {
  value: Json | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { value: null, error: null };
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!isValidGeoJsonObject(parsed)) {
      return {
        value: null,
        error: 'GeoJSON must be a valid GeoJSON object (e.g. LineString, Polygon, Point, or Feature).',
      };
    }
    return { value: parsed as Json, error: null };
  } catch {
    return { value: null, error: 'Invalid JSON syntax in GeoJSON field.' };
  }
}

export async function fetchGisDataSnapshot(): Promise<ServiceResult<GisDataSnapshot>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  try {
    const [statesRes, districtsRes, mandalsRes, gpsRes, complaintsRes, assignmentsRes] =
      await Promise.all([
        supabase.from('states').select('*').order('state_name', { ascending: true }),
        supabase.from('districts').select('*').order('district_name', { ascending: true }),
        supabase.from('mandals').select('*').order('mandal_name', { ascending: true }),
        supabase
          .from('gram_panchayats')
          .select('*')
          .order('panchayat_name', { ascending: true }),
        // Intentionally select non-sensitive operational fields only (no citizen contact info).
        supabase
          .from('complaints')
          .select(
            'id, complaint_number, village_id, complaint_category, description, priority, status, latitude, longitude, landmark, submitted_at, reporting_method'
          )
          .order('submitted_at', { ascending: false })
          .limit(1000),
        supabase
          .from('worker_assignments')
          .select('complaint_id, worker_id, assignment_status, assigned_at')
          .neq('assignment_status', 'CANCELLED')
          .neq('assignment_status', 'DECLINED')
          .order('assigned_at', { ascending: false })
          .limit(1500),
      ]);

    // Villages with optional GIS columns fallback
    let villages: VillageRow[] = [];
    const villagesRes = await supabase
      .from('villages')
      .select(
        'id, village_name, mandal, district, state, pincode, mandal_id, gram_panchayat_id, status, habitation_type, latitude, longitude, created_at, updated_at'
      )
      .order('village_name', { ascending: true });

    if (villagesRes.error && isMissingColumnError(villagesRes.error.code, villagesRes.error.message)) {
      const fallback = await supabase
        .from('villages')
        .select(
          'id, village_name, mandal, district, state, pincode, mandal_id, gram_panchayat_id, status, habitation_type, created_at, updated_at'
        )
        .order('village_name', { ascending: true });
      if (fallback.error) {
        return { data: null, error: fallback.error.message, configured: true };
      }
      villages = (fallback.data ?? []) as VillageRow[];
    } else if (villagesRes.error) {
      return { data: null, error: villagesRes.error.message, configured: true };
    } else {
      villages = (villagesRes.data ?? []) as VillageRow[];
    }

    // Wards with optional GeoJSON columns fallback
    let wards: WardRow[] = [];
    let wardGeometryMigrationPending = false;
    const wardsRes = await supabase
      .from('wards')
      .select(
        'id, village_id, ward_number, ward_name, status, latitude, longitude, boundary_geojson, created_at, updated_at'
      )
      .order('ward_number', { ascending: true });

    if (wardsRes.error && isMissingColumnError(wardsRes.error.code, wardsRes.error.message)) {
      wardGeometryMigrationPending = true;
      const fallback = await supabase
        .from('wards')
        .select('id, village_id, ward_number, ward_name, status, created_at, updated_at')
        .order('ward_number', { ascending: true });
      if (!fallback.error) {
        wards = (fallback.data ?? []) as WardRow[];
      }
    } else if (!wardsRes.error) {
      wards = (wardsRes.data ?? []) as WardRow[];
    }

    // Infrastructure table (optional until Step 6.14 migration is executed)
    let infrastructure: WaterInfrastructureRow[] = [];
    let infrastructureMigrationPending = false;
    const infraRes = await supabase
      .from('water_infrastructure')
      .select('*')
      .order('infrastructure_name', { ascending: true });

    if (infraRes.error) {
      if (isMissingRelationError(infraRes.error.code, infraRes.error.message)) {
        infrastructureMigrationPending = true;
      } else {
        return { data: null, error: infraRes.error.message, configured: true };
      }
    } else {
      infrastructure = (infraRes.data ?? []) as WaterInfrastructureRow[];
    }

    if (complaintsRes.error) {
      return { data: null, error: complaintsRes.error.message, configured: true };
    }

    // Resolve latest assigned worker display name per complaint
    const workerByComplaint = new Map<string, string>();
    const assignmentRows = assignmentsRes.data ?? [];
    const workerIds = Array.from(
      new Set(assignmentRows.map((a) => a.worker_id).filter(Boolean))
    );

    if (workerIds.length > 0) {
      const workersRes = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', workerIds);
      const nameMap = new Map<string, string>();
      for (const w of workersRes.data ?? []) {
        nameMap.set(w.id, w.full_name);
      }
      for (const a of assignmentRows) {
        if (!workerByComplaint.has(a.complaint_id)) {
          const name = nameMap.get(a.worker_id);
          if (name) workerByComplaint.set(a.complaint_id, name);
        }
      }
    }

    const complaints: GisComplaintItem[] = (complaintsRes.data ?? []).map((c) => ({
      id: c.id,
      complaint_number: c.complaint_number,
      village_id: c.village_id,
      complaint_category: c.complaint_category,
      description: c.description,
      priority: c.priority,
      status: c.status,
      latitude: c.latitude,
      longitude: c.longitude,
      landmark: c.landmark,
      submitted_at: c.submitted_at,
      reporting_method: c.reporting_method,
      assigned_worker_name: workerByComplaint.get(c.id) ?? null,
    }));

    return {
      data: {
        states: (statesRes.data ?? []) as StateRow[],
        districts: (districtsRes.data ?? []) as DistrictRow[],
        mandals: (mandalsRes.data ?? []) as MandalRow[],
        gramPanchayats: (gpsRes.data ?? []) as GramPanchayatRow[],
        villages,
        wards,
        complaints,
        infrastructure,
        infrastructureMigrationPending,
        wardGeometryMigrationPending,
        fetchedAt: new Date().toISOString(),
      },
      error: null,
      configured: true,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load GIS map data.',
      configured: true,
    };
  }
}

export async function saveWaterInfrastructure(
  input: SaveInfrastructureInput
): Promise<ServiceResult<WaterInfrastructureRow>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  const name = input.infrastructure_name.trim();
  if (!name) {
    return { data: null, error: 'Infrastructure name is required.', configured: true };
  }
  if (!input.village_id) {
    return { data: null, error: 'Please select a village.', configured: true };
  }

  const hasLat = input.latitude !== null;
  const hasLng = input.longitude !== null;
  if (hasLat !== hasLng) {
    return {
      data: null,
      error: 'Provide both latitude and longitude together, or leave both empty.',
      configured: true,
    };
  }
  if (hasLat && hasLng && !isValidCoordPair(input.latitude, input.longitude)) {
    return {
      data: null,
      error: 'Latitude must be between -90 and 90, and longitude between -180 and 180.',
      configured: true,
    };
  }
  if (!hasLat && !input.geometry_geojson) {
    return {
      data: null,
      error: 'Provide valid coordinates (latitude/longitude) or a GeoJSON geometry object.',
      configured: true,
    };
  }

  const payload = {
    infrastructure_name: name,
    infrastructure_type: input.infrastructure_type,
    village_id: input.village_id,
    ward_id: input.ward_id || null,
    latitude: hasLat ? input.latitude : null,
    longitude: hasLng ? input.longitude : null,
    geometry_geojson: input.geometry_geojson,
    description: input.description?.trim() || null,
    operational_status: input.operational_status,
  };

  try {
    const query = input.id
      ? supabase
          .from('water_infrastructure')
          .update(payload)
          .eq('id', input.id)
          .select('*')
          .single()
      : supabase.from('water_infrastructure').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error) {
      return {
        data: null,
        error:
          error.code === '23505'
            ? 'An asset with the same name and type already exists in this village.'
            : error.message,
        errorCode: error.code,
        configured: true,
      };
    }

    return {
      data: data as WaterInfrastructureRow,
      error: null,
      configured: true,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to save water infrastructure.',
      configured: true,
    };
  }
}

export async function deleteWaterInfrastructure(
  id: string
): Promise<ServiceResult<boolean>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_ERROR, configured: false };
  }

  try {
    const { error } = await supabase
      .from('water_infrastructure')
      .delete()
      .eq('id', id);
    if (error) {
      return { data: null, error: error.message, configured: true };
    }
    return { data: true, error: null, configured: true };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to delete water infrastructure.',
      configured: true,
    };
  }
}

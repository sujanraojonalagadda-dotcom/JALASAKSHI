import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  DistrictRow,
  GramPanchayatRow,
  MandalRow,
  StateRow,
  VillageRow,
  WardRow,
} from '../types/database';

export type GeoLevel =
  | 'state'
  | 'district'
  | 'mandal'
  | 'gram_panchayat'
  | 'village'
  | 'ward';

export type GeoStatus = 'ACTIVE' | 'INACTIVE';

export interface GeographyData {
  states: StateRow[];
  districts: DistrictRow[];
  mandals: MandalRow[];
  gramPanchayats: GramPanchayatRow[];
  villages: VillageRow[];
  wards: WardRow[];
}

export interface GeographyCounts {
  states: number;
  districts: number;
  mandals: number;
  gramPanchayats: number;
  villages: number;
  wards: number;
}

export interface GeographyMutationInput {
  level: GeoLevel;
  id?: string | null;
  parentId?: string | null;
  gramPanchayatId?: string | null;
  name: string;
  code?: string;
  pincode?: string;
  wardNumber?: string;
  habitationType?: 'VILLAGE' | 'HABITATION' | 'LOCAL_AREA';
  status: GeoStatus;
  stateText?: string;
  districtText?: string;
  mandalText?: string;
}

function isMissingGeoTableError(message: string | undefined): boolean {
  if (!message) return false;
  return /relation .* does not exist/i.test(message) || /42P01/.test(message);
}

export const geographyService = {
  async fetchAll(): Promise<{
    data: GeographyData;
    error: string | null;
    migrationPending: boolean;
  }> {
    const empty: GeographyData = {
      states: [],
      districts: [],
      mandals: [],
      gramPanchayats: [],
      villages: [],
      wards: [],
    };

    if (!isSupabaseConfigured || !supabase) {
      return {
        data: empty,
        error: SUPABASE_NOT_CONFIGURED_ERROR,
        migrationPending: false,
      };
    }

    const [statesRes, districtsRes, mandalsRes, gpRes, villagesRes, wardsRes] =
      await Promise.all([
        supabase.from('states').select('*').order('state_name', { ascending: true }),
        supabase.from('districts').select('*').order('district_name', { ascending: true }),
        supabase.from('mandals').select('*').order('mandal_name', { ascending: true }),
        supabase
          .from('gram_panchayats')
          .select('*')
          .order('panchayat_name', { ascending: true }),
        supabase.from('villages').select('*').order('village_name', { ascending: true }),
        supabase.from('wards').select('*').order('ward_number', { ascending: true }),
      ]);

    const missingTable =
      isMissingGeoTableError(statesRes.error?.message) ||
      isMissingGeoTableError(districtsRes.error?.message) ||
      isMissingGeoTableError(mandalsRes.error?.message) ||
      isMissingGeoTableError(gpRes.error?.message) ||
      isMissingGeoTableError(wardsRes.error?.message);

    if (missingTable) {
      return {
        data: {
          ...empty,
          villages: villagesRes.data ?? [],
        },
        error: null,
        migrationPending: true,
      };
    }

    const firstErr =
      statesRes.error ||
      districtsRes.error ||
      mandalsRes.error ||
      gpRes.error ||
      villagesRes.error ||
      wardsRes.error;

    if (firstErr) {
      return {
        data: empty,
        error: firstErr.message,
        migrationPending: false,
      };
    }

    return {
      data: {
        states: statesRes.data ?? [],
        districts: districtsRes.data ?? [],
        mandals: mandalsRes.data ?? [],
        gramPanchayats: gpRes.data ?? [],
        villages: villagesRes.data ?? [],
        wards: wardsRes.data ?? [],
      },
      error: null,
      migrationPending: false,
    };
  },

  async saveRecord(input: GeographyMutationInput): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: SUPABASE_NOT_CONFIGURED_ERROR };
    }

    const name = input.name.trim();
    const code = input.code?.trim() || null;

    if (input.level === 'state') {
      if (!name) return { error: 'State name is required.' };
      const res = input.id
        ? await supabase
            .from('states')
            .update({ state_name: name, state_code: code, status: input.status })
            .eq('id', input.id)
        : await supabase
            .from('states')
            .insert({ state_name: name, state_code: code, status: input.status });
      return { error: res.error?.message ?? null };
    }

    if (input.level === 'district') {
      if (!input.parentId) return { error: 'Please select a parent state.' };
      if (!name) return { error: 'District name is required.' };
      const res = input.id
        ? await supabase
            .from('districts')
            .update({
              state_id: input.parentId,
              district_name: name,
              district_code: code,
              status: input.status,
            })
            .eq('id', input.id)
        : await supabase.from('districts').insert({
            state_id: input.parentId,
            district_name: name,
            district_code: code,
            status: input.status,
          });
      return { error: res.error?.message ?? null };
    }

    if (input.level === 'mandal') {
      if (!input.parentId) return { error: 'Please select a parent district.' };
      if (!name) return { error: 'Mandal name is required.' };
      const res = input.id
        ? await supabase
            .from('mandals')
            .update({
              district_id: input.parentId,
              mandal_name: name,
              mandal_code: code,
              status: input.status,
            })
            .eq('id', input.id)
        : await supabase.from('mandals').insert({
            district_id: input.parentId,
            mandal_name: name,
            mandal_code: code,
            status: input.status,
          });
      return { error: res.error?.message ?? null };
    }

    if (input.level === 'gram_panchayat') {
      if (!input.parentId) return { error: 'Please select a parent mandal.' };
      if (!name) return { error: 'Gram Panchayat name is required.' };
      const res = input.id
        ? await supabase
            .from('gram_panchayats')
            .update({
              mandal_id: input.parentId,
              panchayat_name: name,
              panchayat_code: code,
              status: input.status,
            })
            .eq('id', input.id)
        : await supabase.from('gram_panchayats').insert({
            mandal_id: input.parentId,
            panchayat_name: name,
            panchayat_code: code,
            status: input.status,
          });
      return { error: res.error?.message ?? null };
    }

    if (input.level === 'village') {
      if (!input.parentId) return { error: 'Please select a parent mandal.' };
      if (!name) return { error: 'Village / habitation name is required.' };
      const pin = input.pincode?.trim() ?? '';
      if (!/^[0-9]{6}$/.test(pin)) {
        return { error: 'Enter a valid 6-digit PIN code.' };
      }
      if (!input.stateText || !input.districtText || !input.mandalText) {
        return { error: 'Parent State, District, and Mandal names are required.' };
      }
      const res = input.id
        ? await supabase
            .from('villages')
            .update({
              village_name: name,
              pincode: pin,
              mandal_id: input.parentId,
              gram_panchayat_id: input.gramPanchayatId || null,
              mandal: input.mandalText,
              district: input.districtText,
              state: input.stateText,
              habitation_type: input.habitationType ?? 'VILLAGE',
              status: input.status,
            })
            .eq('id', input.id)
        : await supabase.from('villages').insert({
            village_name: name,
            pincode: pin,
            mandal_id: input.parentId,
            gram_panchayat_id: input.gramPanchayatId || null,
            mandal: input.mandalText,
            district: input.districtText,
            state: input.stateText,
            habitation_type: input.habitationType ?? 'VILLAGE',
            status: input.status,
          });
      return { error: res.error?.message ?? null };
    }

    // ward
    if (!input.parentId) return { error: 'Please select a parent village.' };
    const wardNumber = input.wardNumber?.trim() ?? '';
    if (!wardNumber) return { error: 'Ward number is required.' };
    const res = input.id
      ? await supabase
          .from('wards')
          .update({
            village_id: input.parentId,
            ward_number: wardNumber,
            ward_name: name || null,
            status: input.status,
          })
          .eq('id', input.id)
      : await supabase.from('wards').insert({
          village_id: input.parentId,
          ward_number: wardNumber,
          ward_name: name || null,
          status: input.status,
        });
    return { error: res.error?.message ?? null };
  },

  async toggleStatus(
    level: GeoLevel,
    id: string,
    nextStatus: GeoStatus
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: SUPABASE_NOT_CONFIGURED_ERROR };
    }

    const tableMap: Record<
      GeoLevel,
      'states' | 'districts' | 'mandals' | 'gram_panchayats' | 'villages' | 'wards'
    > = {
      state: 'states',
      district: 'districts',
      mandal: 'mandals',
      gram_panchayat: 'gram_panchayats',
      village: 'villages',
      ward: 'wards',
    };

    const res = await supabase
      .from(tableMap[level])
      .update({ status: nextStatus })
      .eq('id', id);

    return { error: res.error?.message ?? null };
  },
};

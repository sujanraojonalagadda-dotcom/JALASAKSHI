import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_NOT_CONFIGURED_ERROR,
} from '../lib/supabase';
import type {
  DbUserRole,
  ProfileRow,
  ServiceResult,
  VillageRow,
} from '../types/database';

export interface ProfileEditableFields {
  full_name?: string;
  mobile_number?: string | null;
  email?: string | null;
  village_id?: string | null;
}

const NOT_CONFIGURED = <T,>(): ServiceResult<T> => ({
  data: null,
  error: SUPABASE_NOT_CONFIGURED_ERROR,
  configured: false,
});

export const profileService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async getCurrentProfile(userId: string): Promise<ServiceResult<ProfileRow>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  /**
   * Non-privileged profile update. Role and account_status are intentionally
   * omitted here and blocked at the database layer via RLS + trigger.
   */
  async updateOwnProfile(
    userId: string,
    updates: ProfileEditableFields
  ): Promise<ServiceResult<ProfileRow>> {
    if (!supabase) return NOT_CONFIGURED();

    const safeUpdates: ProfileEditableFields = {};
    if (updates.full_name !== undefined) safeUpdates.full_name = updates.full_name;
    if (updates.mobile_number !== undefined) {
      safeUpdates.mobile_number = updates.mobile_number;
    }
    if (updates.email !== undefined) safeUpdates.email = updates.email;
    if (updates.village_id !== undefined) safeUpdates.village_id = updates.village_id;

    const { data, error } = await supabase
      .from('profiles')
      .update(safeUpdates)
      .eq('id', userId)
      .select('*')
      .single();

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  /**
   * Admin-only directory query. RLS restricts non-admins to their own row.
   */
  async listProfilesByRole(
    role?: DbUserRole
  ): Promise<ServiceResult<ProfileRow[]>> {
    if (!supabase) return NOT_CONFIGURED();

    let query = supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (role) {
      query = query.eq('role', role);
    }

    const { data, error } = await query;
    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },

  async listVillages(): Promise<ServiceResult<VillageRow[]>> {
    if (!supabase) return NOT_CONFIGURED();

    const { data, error } = await supabase
      .from('villages')
      .select('*')
      .order('village_name', { ascending: true });

    return {
      data: data ?? null,
      error: error?.message ?? null,
      configured: true,
    };
  },
};

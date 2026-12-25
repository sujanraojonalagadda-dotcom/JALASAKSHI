import {
  getSupabaseConfigState,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import type { ProfileRow, ServiceResult, VillageRow } from '../types/database';

export type ConnectionStatus =
  | 'connected'
  | 'connection_failed'
  | 'configuration_missing';

export interface ConnectionCheckResult {
  status: ConnectionStatus;
  checkedAt: string;
  /** Safe user-facing summary containing zero credentials or host details. */
  summary: string;
}

const INVALID_AUTH_ERROR_PATTERNS = [
  'invalid api key',
  'jwt',
  'apikey',
  'unauthorized',
  'failed to fetch',
  'networkerror',
  'load failed',
];

function isConnectionFailureMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return INVALID_AUTH_ERROR_PATTERNS.some((pattern) => lower.includes(pattern));
}

export const supabaseService = {
  getConfigState: getSupabaseConfigState,

  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  /**
   * Performs a safe, read-only connection verification against Supabase.
   * Never logs or returns environment variable values, keys, or project URLs.
   */
  async verifyConnection(): Promise<ConnectionCheckResult> {
    const checkedAt = new Date().toISOString();

    if (!isSupabaseConfigured || !supabase) {
      return {
        status: 'configuration_missing',
        checkedAt,
        summary: 'Required Supabase environment variables are not configured.',
      };
    }

    try {
      // 1. Verify Auth endpoint reachability
      const { error: sessionError } = await supabase.auth.getSession();
      if (sessionError && isConnectionFailureMessage(sessionError.message)) {
        return {
          status: 'connection_failed',
          checkedAt,
          summary: 'Unable to reach Supabase authentication service.',
        };
      }

      // 2. Verify PostgREST / database reachability under RLS (read-only head query)
      const { error: dbError } = await supabase
        .from('villages')
        .select('id', { count: 'exact', head: true });

      if (dbError) {
        // Permission-denied (42501) still confirms the database responded under RLS;
        // invalid keys, network failures, or missing schema surface as failures.
        if (dbError.code === '42501') {
          return {
            status: 'connected',
            checkedAt,
            summary: 'Connected to Supabase (Row Level Security active).',
          };
        }

        return {
          status: 'connection_failed',
          checkedAt,
          summary: 'Database connection check did not succeed.',
        };
      }

      return {
        status: 'connected',
        checkedAt,
        summary: 'Connected to Supabase.',
      };
    } catch {
      return {
        status: 'connection_failed',
        checkedAt,
        summary: 'Could not establish a connection to Supabase.',
      };
    }
  },

  /**
   * Fetches the authenticated user's profile strictly under RLS rules.
   * Users may only read their own profile (admins may read directory profiles).
   */
  async fetchProfileByUserId(
    userId: string
  ): Promise<ServiceResult<ProfileRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: 'Configuration Missing',
        configured: false,
      };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        return {
          data: null,
          error: error.message,
          errorCode: error.code ?? null,
          configured: true,
        };
      }

      return {
        data: data ?? null,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to retrieve user profile.',
        errorCode: null,
        configured: true,
      };
    }
  },

  /**
   * Fetches village metadata under RLS for display in the authenticated shell.
   */
  async fetchVillageById(
    villageId: string
  ): Promise<ServiceResult<VillageRow>> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: 'Configuration Missing',
        errorCode: null,
        configured: false,
      };
    }

    try {
      const { data, error } = await supabase
        .from('villages')
        .select('*')
        .eq('id', villageId)
        .maybeSingle();

      if (error) {
        return {
          data: null,
          error: error.message,
          errorCode: error.code ?? null,
          configured: true,
        };
      }

      return {
        data: data ?? null,
        error: null,
        errorCode: null,
        configured: true,
      };
    } catch {
      return {
        data: null,
        error: 'Unable to retrieve village information.',
        errorCode: null,
        configured: true,
      };
    }
  },
};

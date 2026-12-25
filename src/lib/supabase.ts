import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

/**
 * Browser-safe Supabase configuration.
 * Only VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are allowed in frontend code.
 * NEVER read, reference, or prefix SUPABASE_SERVICE_ROLE_KEY with VITE_.
 * NEVER log credential values to the console.
 */
const rawUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined) ?? '';
const rawAnonKey =
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';

const supabaseUrl = rawUrl.trim();
const supabaseAnonKey = rawAnonKey.trim();

function isPlaceholderValue(value: string): boolean {
  if (!value) return true;
  const upper = value.toUpperCase();
  return (
    upper.includes('YOUR_PROJECT_REF') ||
    upper.includes('YOUR_SUPABASE_ANON_KEY') ||
    upper.includes('MY_SUPABASE') ||
    upper === 'PLACEHOLDER'
  );
}

function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export type SupabaseConfigState = 'configured' | 'missing';

export const isSupabaseConfigured: boolean =
  !isPlaceholderValue(supabaseUrl) &&
  !isPlaceholderValue(supabaseAnonKey) &&
  isValidHttpsUrl(supabaseUrl);

export function getSupabaseConfigState(): SupabaseConfigState {
  return isSupabaseConfigured ? 'configured' : 'missing';
}

/**
 * Typed official Supabase JavaScript client.
 * Stays null when real environment variables are absent so the app never
 * pretends to be connected or invents credentials.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Provide VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

/**
 * Creates a temporary isolated Supabase client that does not persist or
 * overwrite the currently signed-in administrator's browser session.
 * Used safely for admin-initiated Auth signup flows without exposing any
 * service_role key in the frontend.
 */
export function createEphemeralAuthClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) return null;
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export const SUPABASE_NOT_CONFIGURED_ERROR =
  'Supabase configuration is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable live database access.';

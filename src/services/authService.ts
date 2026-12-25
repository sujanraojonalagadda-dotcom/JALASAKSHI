import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AuthCredentials,
  AuthResult,
  UserRole,
  UserSession,
} from '../types/auth';
import type { ProfileRow } from '../types/database';
import { supabaseService } from './supabaseService';

/**
 * Unified authentication service interface backed strictly by Supabase Auth.
 * Role selection on the login page is only a filter; actual role and account
 * status are always fetched from public.profiles under RLS.
 */
export interface AuthService {
  readonly mode: 'supabase';
  readonly isConfigured: boolean;
  signIn(credentials: AuthCredentials): Promise<AuthResult>;
  signOut(): Promise<void>;
  getSession(): UserSession | null;
  restoreSession(): Promise<UserSession | null>;
  onAuthStateChange(callback: (session: UserSession | null) => void): () => void;
}

const MOBILE_PATTERN = /^[6-9]\d{9}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  return trimmed.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
}

export function isValidIdentifier(raw: string): boolean {
  const normalized = normalizeIdentifier(raw);
  return MOBILE_PATTERN.test(normalized) || EMAIL_PATTERN.test(normalized);
}

function isEmailIdentifier(normalized: string): boolean {
  return EMAIL_PATTERN.test(normalized);
}

function isNetworkError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network request failed') ||
    lower.includes('fetch failed')
  );
}

async function buildSessionFromProfile(
  profile: ProfileRow,
  fallbackEmail: string
): Promise<UserSession> {
  let panchayatLabel = '';
  let villageName: string | null = null;
  let mandal: string | null = null;
  let district: string | null = null;

  if (profile.village_id) {
    const villageResult = await supabaseService.fetchVillageById(
      profile.village_id
    );
    if (villageResult.data) {
      const v = villageResult.data;
      villageName = v.village_name;
      mandal = v.mandal;
      district = v.district;
      panchayatLabel = `${v.village_name} Gram Panchayat, ${v.state}`;
    }
  }

  return {
    id: profile.id,
    displayName: profile.full_name,
    role: profile.role,
    identifier: profile.email ?? profile.mobile_number ?? fallbackEmail,
    mobile: profile.mobile_number ?? '',
    panchayat: panchayatLabel,
    villageId: profile.village_id,
    villageName,
    mandal,
    district,
    authenticatedAt: new Date().toISOString(),
    authMode: 'supabase',
  };
}

/**
 * Strict Supabase Auth implementation.
 * - Never creates fake users or demo sessions.
 * - Never bypasses Row Level Security.
 * - Never logs credentials, tokens, or secret keys.
 */
class SupabaseAuthAdapter implements AuthService {
  readonly mode = 'supabase' as const;
  private currentSession: UserSession | null = null;

  get isConfigured(): boolean {
    return isSupabaseConfigured && supabase !== null;
  }

  async signIn(credentials: AuthCredentials): Promise<AuthResult> {
    if (!this.isConfigured || !supabase) {
      return { ok: false, errorCode: 'AUTH_DISABLED' };
    }

    const rawIdentifier = credentials.identifier.trim();
    const rawPassword = credentials.password;

    if (!rawIdentifier || !rawPassword) {
      return { ok: false, errorCode: 'MISSING_FIELDS' };
    }

    if (!isValidIdentifier(rawIdentifier)) {
      return { ok: false, errorCode: 'INVALID_IDENTIFIER' };
    }

    const normalized = normalizeIdentifier(rawIdentifier);
    const authPayload = isEmailIdentifier(normalized)
      ? { email: normalized, password: rawPassword }
      : { phone: `+91${normalized}`, password: rawPassword };

    try {
      const { data, error } = await supabase.auth.signInWithPassword(authPayload);

      if (error) {
        if (isNetworkError(error.message)) {
          return { ok: false, errorCode: 'NETWORK_ERROR' };
        }
        if (
          error.code === 'email_not_confirmed' ||
          error.message.toLowerCase().includes('email not confirmed')
        ) {
          return { ok: false, errorCode: 'EMAIL_NOT_CONFIRMED' };
        }
        return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
      }

      if (!data.user) {
        return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
      }

      // Retrieve user profile from public.profiles strictly under RLS
      const profileResult = await supabaseService.fetchProfileByUserId(
        data.user.id
      );

      if (profileResult.error) {
        await supabase.auth.signOut();
        this.currentSession = null;
        if (isNetworkError(profileResult.error)) {
          return { ok: false, errorCode: 'NETWORK_ERROR' };
        }
        if (
          profileResult.errorCode === '42501' ||
          profileResult.error.toLowerCase().includes('permission denied')
        ) {
          return { ok: false, errorCode: 'PERMISSION_DENIED' };
        }
        return { ok: false, errorCode: 'PROFILE_NOT_FOUND' };
      }

      if (!profileResult.data) {
        await supabase.auth.signOut();
        this.currentSession = null;
        return { ok: false, errorCode: 'PROFILE_NOT_FOUND' };
      }

      const profile = profileResult.data;

      // Enforce ACTIVE account status before allowing access
      if (profile.account_status !== 'ACTIVE') {
        await supabase.auth.signOut();
        this.currentSession = null;
        return { ok: false, errorCode: 'ACCOUNT_INACTIVE' };
      }

      // Verify selected login role matches actual database role
      if (credentials.expectedRole && profile.role !== credentials.expectedRole) {
        await supabase.auth.signOut();
        this.currentSession = null;
        return {
          ok: false,
          errorCode: 'ROLE_MISMATCH',
          actualRole: profile.role,
        };
      }

      const session = await buildSessionFromProfile(
        profile,
        data.user.email ?? normalized
      );
      this.currentSession = session;
      return { ok: true, session };
    } catch (err) {
      if (err instanceof Error && isNetworkError(err.message)) {
        return { ok: false, errorCode: 'NETWORK_ERROR' };
      }
      return { ok: false, errorCode: 'UNKNOWN_ERROR' };
    }
  }

  async signOut(): Promise<void> {
    if (supabase) {
      await supabase.auth.signOut();
    }
    this.currentSession = null;
  }

  getSession(): UserSession | null {
    return this.currentSession;
  }

  async restoreSession(): Promise<UserSession | null> {
    if (!this.isConfigured || !supabase) {
      this.currentSession = null;
      return null;
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user) {
        this.currentSession = null;
        return null;
      }

      const profileResult = await supabaseService.fetchProfileByUserId(
        data.session.user.id
      );

      if (
        profileResult.error ||
        !profileResult.data ||
        profileResult.data.account_status !== 'ACTIVE'
      ) {
        await supabase.auth.signOut();
        this.currentSession = null;
        return null;
      }

      const restored = await buildSessionFromProfile(
        profileResult.data,
        data.session.user.email ?? ''
      );
      this.currentSession = restored;
      return restored;
    } catch {
      this.currentSession = null;
      return null;
    }
  }

  onAuthStateChange(callback: (session: UserSession | null) => void): () => void {
    if (!supabase) {
      return () => undefined;
    }

    const { data } = supabase.auth.onAuthStateChange((event, authSession) => {
      if (event === 'SIGNED_OUT' || !authSession?.user) {
        this.currentSession = null;
        callback(null);
        return;
      }

      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void this.restoreSession().then((refreshed) => {
          callback(refreshed);
        });
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }
}

export function createAuthService(): AuthService {
  return new SupabaseAuthAdapter();
}

export function hasRoleAccess(userRole: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}

export const authService = createAuthService();

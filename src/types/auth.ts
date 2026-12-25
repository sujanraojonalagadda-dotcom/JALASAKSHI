import type { NavId } from './app';

export type UserRole =
  | 'ADMINISTRATOR'
  | 'FIELD_WORKER'
  | 'VILLAGE_VOLUNTEER'
  | 'CITIZEN';

export type DashboardPath =
  | '/admin/dashboard'
  | '/worker/dashboard'
  | '/volunteer/dashboard'
  | '/citizen/dashboard';

export interface UserSession {
  id: string;
  displayName: string;
  role: UserRole;
  identifier: string;
  mobile: string;
  panchayat: string;
  villageId: string | null;
  villageName: string | null;
  mandal: string | null;
  district: string | null;
  ward?: string;
  authenticatedAt: string;
  authMode: 'supabase';
}

export interface AuthCredentials {
  identifier: string;
  password: string;
  expectedRole?: UserRole;
}

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'ROLE_MISMATCH'
  | 'PROFILE_NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'ACCOUNT_INACTIVE'
  | 'NETWORK_ERROR'
  | 'MISSING_FIELDS'
  | 'INVALID_IDENTIFIER'
  | 'AUTH_DISABLED'
  | 'UNKNOWN_ERROR';

export interface AuthResult {
  ok: boolean;
  session?: UserSession;
  errorCode?: AuthErrorCode;
  actualRole?: UserRole;
}

export const ROLE_DEFAULT_ROUTES: Record<UserRole, DashboardPath> = {
  ADMINISTRATOR: '/admin/dashboard',
  FIELD_WORKER: '/worker/dashboard',
  VILLAGE_VOLUNTEER: '/volunteer/dashboard',
  CITIZEN: '/citizen/dashboard',
};

export const ROLE_ALLOWED_NAV: Record<UserRole, NavId[]> = {
  ADMINISTRATOR: [
    'overview',
    'complaints',
    'verification',
    'map-view',
    'workers',
    'volunteers',
    'water-schedule',
    'analytics',
    'reports',
    'notifications',
    'audit-logs',
    'ivr',
    'geography',
    'users',
    'settings',
  ],
  FIELD_WORKER: ['overview', 'complaints', 'verification', 'water-schedule'],
  VILLAGE_VOLUNTEER: ['overview', 'complaints', 'volunteers', 'water-schedule'],
  CITIZEN: ['overview', 'complaints', 'water-schedule', 'notifications'],
};

export const ROLE_PERMISSIONS_SUMMARY: Record<UserRole, string[]> = {
  ADMINISTRATOR: [
    'Full access to all Gram Panchayat management modules',
    'Complaint verification, staff assignment, and reports',
    'System configuration, notifications, and audit logs',
  ],
  FIELD_WORKER: [
    'View assigned water complaints only',
    'Site inspection and repair progress updates',
    'Personal task history and supply timing reference',
  ],
  VILLAGE_VOLUNTEER: [
    'Assisted complaint registration for citizens',
    'Track submitted ward-level complaints',
    'Village water awareness activities',
  ],
  CITIZEN: [
    'View personal submitted water complaints',
    'Check complaint status tracking updates',
    'View village water supply schedule and hygiene guidance',
  ],
};

export function getRoleFromPath(pathname: string): UserRole | null {
  if (pathname.startsWith('/admin')) return 'ADMINISTRATOR';
  if (pathname.startsWith('/worker')) return 'FIELD_WORKER';
  if (pathname.startsWith('/volunteer')) return 'VILLAGE_VOLUNTEER';
  if (pathname.startsWith('/citizen')) return 'CITIZEN';
  return null;
}

export function isDashboardPath(pathname: string): boolean {
  return getRoleFromPath(pathname) !== null;
}

const VALID_USER_ROLES: readonly UserRole[] = [
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
] as const;

export function isUserRole(value: string | null): value is UserRole {
  return value !== null && (VALID_USER_ROLES as readonly string[]).includes(value);
}

export function parseRoleFromSearch(search: string): UserRole | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('role');
    return isUserRole(raw) ? raw : null;
  } catch {
    return null;
  }
}

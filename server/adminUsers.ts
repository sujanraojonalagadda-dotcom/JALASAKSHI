import type { Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedAdminRequest } from './ivrSecurity.ts';

type UserRole =
  | 'ADMINISTRATOR'
  | 'FIELD_WORKER'
  | 'VILLAGE_VOLUNTEER'
  | 'CITIZEN';

const VALID_ROLES = new Set<UserRole>([
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^[6-9]\d{9}$/;

function getServerSupabaseAdmin(): {
  client: SupabaseClient | null;
  url: string;
} {
  const url =
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    return { client: null, url };
  }
  const client = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { client, url };
}

function normalizeMobile(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
  if (!cleaned) return null;
  return cleaned;
}

export function handleProvisioningStatus(
  _req: AuthenticatedAdminRequest,
  res: Response
): void {
  const { client } = getServerSupabaseAdmin();
  res.json({
    serverProvisioningConfigured: client !== null,
    mode: client ? 'server-admin-invite' : 'unconfigured',
  });
}

export async function handleAdminProvisionUser(
  req: AuthenticatedAdminRequest,
  res: Response
): Promise<void> {
  const adminUserId = req.adminUserId;
  if (!adminUserId) {
    res.status(401).json({ error: 'Administrator session is required.' });
    return;
  }

  const { client: adminClient } = getServerSupabaseAdmin();
  if (!adminClient) {
    res.status(503).json({
      error:
        'Server-side account provisioning is not configured yet. Set SUPABASE_SERVICE_ROLE_KEY on the server or deploy supabase/functions/admin-provision-user.',
      code: 'PROVISIONING_UNCONFIGURED',
    });
    return;
  }

  // Re-fetch authoritative caller profile from database (never trust frontend scope).
  const { data: caller, error: callerErr } = await adminClient
    .from('profiles')
    .select('id, role, account_status, village_id')
    .eq('id', adminUserId)
    .maybeSingle();

  if (
    callerErr ||
    !caller ||
    caller.role !== 'ADMINISTRATOR' ||
    caller.account_status !== 'ACTIVE'
  ) {
    res.status(403).json({ error: 'Active administrator privileges required.' });
    return;
  }

  const isGlobalAdmin = caller.village_id === null;
  const callerVillageId = caller.village_id as string | null;

  const fullName =
    typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const emailRaw =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const mobile = normalizeMobile(req.body?.mobileNumber);
  const role =
    typeof req.body?.role === 'string' ? (req.body.role as UserRole) : null;
  const requestedVillageId =
    typeof req.body?.villageId === 'string' && req.body.villageId.trim()
      ? req.body.villageId.trim()
      : null;
  const wardId =
    typeof req.body?.wardId === 'string' && req.body.wardId.trim()
      ? req.body.wardId.trim()
      : null;
  const adminRemarks =
    typeof req.body?.adminRemarks === 'string'
      ? req.body.adminRemarks.trim().slice(0, 500)
      : null;
  const makeGlobalAdmin = Boolean(req.body?.globalScope);

  if (!fullName || fullName.length < 2 || fullName.length > 120) {
    res.status(400).json({ error: 'Valid full name (2–120 characters) is required.' });
    return;
  }
  if (!role || !VALID_ROLES.has(role)) {
    res.status(400).json({ error: 'Invalid user role.' });
    return;
  }
  if (!emailRaw || !EMAIL_RE.test(emailRaw)) {
    res.status(400).json({
      error: 'A valid email address is required for secure invitation provisioning.',
    });
    return;
  }
  if (mobile && !MOBILE_RE.test(mobile)) {
    res.status(400).json({
      error: 'Mobile number must be a valid 10-digit Indian mobile number.',
    });
    return;
  }

  // Strict server-side authorization checks
  if (!isGlobalAdmin) {
    if (role === 'ADMINISTRATOR') {
      res.status(403).json({
        error: 'Only a global administrator can create administrator accounts.',
      });
      return;
    }
    if (makeGlobalAdmin) {
      res.status(403).json({
        error: 'Village-scoped administrators cannot grant global access.',
      });
      return;
    }
    if (!callerVillageId || (requestedVillageId && requestedVillageId !== callerVillageId)) {
      res.status(403).json({
        error: 'You can only register users inside your authorised village.',
      });
      return;
    }
  }

  const finalVillageId =
    role === 'ADMINISTRATOR' && makeGlobalAdmin
      ? null
      : isGlobalAdmin
        ? requestedVillageId
        : callerVillageId;

  if (role !== 'ADMINISTRATOR' && !finalVillageId) {
    res.status(400).json({
      error: 'A village assignment is required for this role.',
    });
    return;
  }

  // Validate village & ward integrity against DB
  if (finalVillageId) {
    const { data: vRow } = await adminClient
      .from('villages')
      .select('id')
      .eq('id', finalVillageId)
      .maybeSingle();
    if (!vRow) {
      res.status(400).json({ error: 'Selected village does not exist.' });
      return;
    }
  }

  if (wardId) {
    const { data: wRow } = await adminClient
      .from('wards')
      .select('id, village_id')
      .eq('id', wardId)
      .maybeSingle();
    if (!wRow || (finalVillageId && wRow.village_id !== finalVillageId)) {
      res.status(400).json({
        error: 'Selected ward does not belong to the assigned village.',
      });
      return;
    }
  }

  const appUrl = (
    process.env.APP_URL ||
    `${req.header('x-forwarded-proto') || req.protocol}://${req.get('host') || 'localhost:3000'}`
  ).replace(/\/$/, '');

  // Invite via Supabase Auth Admin API (no plaintext password, preserves caller session)
  const { data: inviteData, error: inviteErr } =
    await adminClient.auth.admin.inviteUserByEmail(emailRaw, {
      redirectTo: `${appUrl}/login`,
      data: { full_name: fullName, role },
    });

  if (inviteErr || !inviteData?.user?.id) {
    res.status(400).json({
      error: inviteErr?.message || 'Unable to send secure invitation via Supabase Auth.',
    });
    return;
  }

  const newUserId = inviteData.user.id;

  const { data: profileData, error: profileErr } = await adminClient
    .from('profiles')
    .upsert(
      {
        id: newUserId,
        full_name: fullName,
        email: emailRaw,
        mobile_number: mobile,
        role,
        village_id: finalVillageId,
        ward_id: wardId,
        account_status: 'PENDING',
        admin_remarks: adminRemarks,
      },
      { onConflict: 'id' }
    )
    .select('id, full_name, email, mobile_number, role, village_id, account_status, created_at')
    .single();

  if (profileErr) {
    // Roll back Auth user so we never leave an orphaned identity without a profile.
    await adminClient.auth.admin.deleteUser(newUserId).catch(() => undefined);
    res.status(500).json({
      error: `Invitation cancelled because profile creation failed: ${profileErr.message}`,
    });
    return;
  }

  res.status(201).json({
    ok: true,
    user: profileData,
    invitationSent: true,
  });
}

export async function handleAdminGetLastLogin(
  req: AuthenticatedAdminRequest,
  res: Response
): Promise<void> {
  const adminUserId = req.adminUserId;
  const targetId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  if (!adminUserId || !targetId) {
    res.status(400).json({ error: 'Invalid request.' });
    return;
  }

  const { client: adminClient } = getServerSupabaseAdmin();
  if (!adminClient) {
    res.json({ available: false, lastSignInAt: null });
    return;
  }

  const [{ data: caller }, { data: target }] = await Promise.all([
    adminClient
      .from('profiles')
      .select('role, account_status, village_id')
      .eq('id', adminUserId)
      .maybeSingle(),
    adminClient
      .from('profiles')
      .select('id, village_id')
      .eq('id', targetId)
      .maybeSingle(),
  ]);

  if (!caller || caller.role !== 'ADMINISTRATOR' || caller.account_status !== 'ACTIVE') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (caller.village_id !== null && target.village_id !== caller.village_id) {
    res.status(403).json({ error: 'Access outside your authorised village is forbidden.' });
    return;
  }

  const { data: authUser, error } = await adminClient.auth.admin.getUserById(targetId);
  if (error || !authUser?.user) {
    res.json({ available: false, lastSignInAt: null });
    return;
  }

  res.json({
    available: true,
    lastSignInAt: authUser.user.last_sign_in_at ?? null,
    emailConfirmedAt: authUser.user.email_confirmed_at ?? null,
  });
}

export async function handleAdminSendPasswordReset(
  req: AuthenticatedAdminRequest,
  res: Response
): Promise<void> {
  const adminUserId = req.adminUserId;
  const targetId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  if (!adminUserId || !targetId) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }

  const { client: adminClient, url } = getServerSupabaseAdmin();
  const anonKey =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  if (!adminClient || !url || !anonKey) {
    res.status(503).json({
      error: 'Server-side password recovery is not configured yet.',
    });
    return;
  }

  const [{ data: caller }, { data: target }] = await Promise.all([
    adminClient
      .from('profiles')
      .select('role, account_status, village_id')
      .eq('id', adminUserId)
      .maybeSingle(),
    adminClient
      .from('profiles')
      .select('id, email, village_id, role')
      .eq('id', targetId)
      .maybeSingle(),
  ]);

  if (!caller || caller.role !== 'ADMINISTRATOR' || caller.account_status !== 'ACTIVE') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  if (!target || !target.email) {
    res.status(404).json({ error: 'Target user has no registered email address.' });
    return;
  }
  if (
    caller.village_id !== null &&
    (target.role === 'ADMINISTRATOR' || target.village_id !== caller.village_id)
  ) {
    res.status(403).json({ error: 'Not authorised to reset password for this user.' });
    return;
  }

  const publicClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const appUrl = (
    process.env.APP_URL ||
    `${req.header('x-forwarded-proto') || req.protocol}://${req.get('host') || 'localhost:3000'}`
  ).replace(/\/$/, '');

  const { error } = await publicClient.auth.resetPasswordForEmail(target.email, {
    redirectTo: `${appUrl}/login`,
  });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ ok: true, message: 'Password recovery email sent via Supabase Auth.' });
}

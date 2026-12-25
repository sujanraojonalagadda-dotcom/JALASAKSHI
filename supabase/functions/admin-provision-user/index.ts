// =============================================================================
// JALASAKHI — Supabase Edge Function: admin-provision-user
// Deploy with:
//   supabase functions deploy admin-provision-user
// Required secrets (auto-available in Supabase Edge Functions):
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
// Optional secret:
//   APP_URL (redirect URL for invitation email)
// =============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const VALID_ROLES = new Set([
  'ADMINISTRATOR',
  'FIELD_WORKER',
  'VILLAGE_VOLUNTEER',
  'CITIZEN',
]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^[6-9]\d{9}$/;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');

  if (!supabaseUrl || !anonKey || !serviceKey) {
    return jsonResponse({ error: 'Server environment is incomplete.' }, 503);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }
  const token = authHeader.slice(7).trim();

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    return jsonResponse({ error: 'Invalid or expired session.' }, 401);
  }

  const { data: caller } = await adminClient
    .from('profiles')
    .select('id, role, account_status, village_id')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (!caller || caller.role !== 'ADMINISTRATOR' || caller.account_status !== 'ACTIVE') {
    return jsonResponse({ error: 'Active administrator privileges required.' }, 403);
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const mobile =
    typeof body.mobileNumber === 'string'
      ? body.mobileNumber.trim().replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '') || null
      : null;
  const role = typeof body.role === 'string' ? body.role : '';
  const requestedVillageId =
    typeof body.villageId === 'string' && body.villageId.trim() ? body.villageId.trim() : null;
  const wardId =
    typeof body.wardId === 'string' && body.wardId.trim() ? body.wardId.trim() : null;
  const adminRemarks =
    typeof body.adminRemarks === 'string' ? body.adminRemarks.trim().slice(0, 500) : null;
  const globalScope = Boolean(body.globalScope);

  if (!fullName || fullName.length < 2) {
    return jsonResponse({ error: 'Valid full name is required.' }, 400);
  }
  if (!VALID_ROLES.has(role)) {
    return jsonResponse({ error: 'Invalid user role.' }, 400);
  }
  if (!EMAIL_RE.test(email)) {
    return jsonResponse({ error: 'Valid email address is required.' }, 400);
  }
  if (mobile && !MOBILE_RE.test(mobile)) {
    return jsonResponse({ error: 'Invalid 10-digit mobile number.' }, 400);
  }

  const isGlobalAdmin = caller.village_id === null;
  if (!isGlobalAdmin) {
    if (role === 'ADMINISTRATOR' || globalScope) {
      return jsonResponse({ error: 'Only a global administrator can create administrators.' }, 403);
    }
    if (!caller.village_id || (requestedVillageId && requestedVillageId !== caller.village_id)) {
      return jsonResponse({ error: 'Cannot register users outside your authorised village.' }, 403);
    }
  }

  const finalVillageId =
    role === 'ADMINISTRATOR' && globalScope
      ? null
      : isGlobalAdmin
        ? requestedVillageId
        : caller.village_id;

  if (role !== 'ADMINISTRATOR' && !finalVillageId) {
    return jsonResponse({ error: 'A village assignment is required for this role.' }, 400);
  }

  const { data: inviteData, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(
    email,
    {
      redirectTo: appUrl ? `${appUrl}/login` : undefined,
      data: { full_name: fullName, role },
    }
  );
  if (inviteErr || !inviteData?.user?.id) {
    return jsonResponse({ error: inviteErr?.message || 'Unable to invite user.' }, 400);
  }

  const newUserId = inviteData.user.id;
  const { data: profile, error: profErr } = await adminClient
    .from('profiles')
    .upsert(
      {
        id: newUserId,
        full_name: fullName,
        email,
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

  if (profErr) {
    await adminClient.auth.admin.deleteUser(newUserId).catch(() => undefined);
    return jsonResponse({ error: profErr.message }, 500);
  }

  return jsonResponse({ ok: true, user: profile, invitationSent: true }, 201);
});

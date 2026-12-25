-- =============================================================================
-- JALASAKHI — STEP 6.15: User & Role Management Hardening Migration
--
-- Non-destructive, additive-only migration.
-- Preserves all existing Auth users, profile UUIDs, complaints, assignments,
-- geography hierarchy, notifications, and immutable audit logs.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Optional additive columns on public.profiles
alter table public.profiles
  add column if not exists ward_id uuid references public.wards(id) on delete set null,
  add column if not exists admin_remarks text,
  add column if not exists last_status_reason text;

create index if not exists idx_profiles_role_status on public.profiles(role, account_status);
create index if not exists idx_profiles_village_id on public.profiles(village_id);
create index if not exists idx_profiles_ward_id on public.profiles(ward_id);

-- 2. Strict scope & privilege-escalation guard on public.profiles (BEFORE UPDATE)
-- Enforces server/DB authority regardless of frontend input:
--   - Non-admins cannot alter role, account_status, village_id, ward_id, remarks, or reason.
--   - Village-scoped admins cannot modify administrators, grant ADMINISTRATOR role,
--     or assign/move users outside their own authorised village_id.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Trusted backend / service_role / trigger context (auth.uid() is null)
  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'Profile ID cannot be modified.';
  end if;

  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Users are not permitted to change their own role.';
    end if;
    if new.account_status is distinct from old.account_status then
      raise exception 'Users are not permitted to change their own account status.';
    end if;
    if new.village_id is distinct from old.village_id then
      raise exception 'Users are not permitted to change their own village assignment.';
    end if;
    if new.ward_id is distinct from old.ward_id then
      raise exception 'Users are not permitted to change their own ward assignment.';
    end if;
    if new.admin_remarks is distinct from old.admin_remarks
       or new.last_status_reason is distinct from old.last_status_reason then
      raise exception 'Users are not permitted to modify administrative remarks.';
    end if;
    return new;
  end if;

  -- Village-scoped administrator restrictions
  if not public.is_global_admin() then
    if old.role = 'ADMINISTRATOR' then
      raise exception 'Village-scoped administrators cannot modify administrator accounts.';
    end if;
    if new.role = 'ADMINISTRATOR' then
      raise exception 'Only a global administrator can grant the ADMINISTRATOR role.';
    end if;
    if old.village_id is distinct from public.admin_village_id()
       or new.village_id is distinct from public.admin_village_id() then
      raise exception 'Village-scoped administrators can only manage users within their authorised village.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_escalation on public.profiles;
create trigger trg_profiles_prevent_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 3. Prevent permanent deletion of users with historical records
create or replace function public.prevent_profile_dependent_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.complaints where citizen_id = old.id)
     or exists (select 1 from public.worker_assignments where worker_id = old.id or assigned_by = old.id)
     or exists (select 1 from public.volunteer_assistance where volunteer_id = old.id)
     or exists (select 1 from public.notifications where recipient_id = old.id)
     or exists (select 1 from public.audit_logs where actor_id = old.id or entity_id = old.id) then
    raise exception 'Cannot permanently delete a user account with linked complaints, assignments, notifications, or audit history. Deactivate it instead.';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_profiles_prevent_dependent_delete on public.profiles;
create trigger trg_profiles_prevent_dependent_delete
  before delete on public.profiles
  for each row execute function public.prevent_profile_dependent_delete();

-- 4. Tighten RLS policies on public.profiles for strict multi-village isolation
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
drop policy if exists "profiles_select_scoped" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_update_admin" on public.profiles;
drop policy if exists "profiles_update_scoped_admin" on public.profiles;

create policy "profiles_select_scoped"
  on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or public.is_global_admin()
    or (
      public.is_admin()
      and village_id is not null
      and village_id = public.admin_village_id()
    )
  );

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_update_scoped_admin"
  on public.profiles for update to authenticated
  using (
    public.is_admin()
    and (
      public.is_global_admin()
      or (
        role <> 'ADMINISTRATOR'
        and village_id is not null
        and village_id = public.admin_village_id()
      )
    )
  )
  with check (
    public.is_admin()
    and (
      public.is_global_admin()
      or (
        role <> 'ADMINISTRATOR'
        and village_id is not null
        and village_id = public.admin_village_id()
      )
    )
  );

-- 5. Upgrade audit trigger on public.profiles (reuses Step 6.11 record_audit_event)
create or replace function public.trg_fn_audit_profiles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_category text;
  v_desc text;
  v_before jsonb;
  v_after jsonb;
  v_meta jsonb := '{}'::jsonb;
begin
  if tg_op = 'INSERT' then
    v_action := case new.role
      when 'FIELD_WORKER' then 'WORKER_REGISTERED'
      when 'VILLAGE_VOLUNTEER' then 'VOLUNTEER_REGISTERED'
      when 'CITIZEN' then 'CITIZEN_REGISTERED'
      else 'ACCOUNT_CREATED'
    end;
    v_category := case new.role
      when 'FIELD_WORKER' then 'WORKER'
      when 'VILLAGE_VOLUNTEER' then 'VOLUNTEER'
      when 'CITIZEN' then 'CITIZEN'
      else 'ADMINISTRATIVE'
    end;
    v_after := jsonb_build_object(
      'role', new.role,
      'account_status', new.account_status,
      'village_id', new.village_id,
      'ward_id', new.ward_id
    );
    perform public.record_audit_event(
      v_action,
      v_category,
      'profile',
      new.id,
      new.village_id,
      'Account registered with role ' || new.role::text || '.',
      null,
      v_after,
      jsonb_build_object('role', new.role),
      'SUCCESS',
      'profile_created:' || new.id::text
    );
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_before := jsonb_build_object(
      'role', old.role,
      'account_status', old.account_status,
      'village_id', old.village_id,
      'ward_id', old.ward_id
    );
    perform public.record_audit_event(
      'ACCOUNT_DELETED',
      'ADMINISTRATIVE',
      'profile',
      old.id,
      old.village_id,
      'User account profile deleted (' || old.role::text || ').',
      v_before,
      null,
      '{}'::jsonb,
      'SUCCESS',
      'profile_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  -- UPDATE: audit privilege, status, and geographical assignment changes
  if new.role is not distinct from old.role
     and new.account_status is not distinct from old.account_status
     and new.village_id is not distinct from old.village_id
     and new.ward_id is not distinct from old.ward_id then
    return new;
  end if;

  v_before := jsonb_build_object(
    'role', old.role,
    'account_status', old.account_status,
    'village_id', old.village_id,
    'ward_id', old.ward_id
  );
  v_after := jsonb_build_object(
    'role', new.role,
    'account_status', new.account_status,
    'village_id', new.village_id,
    'ward_id', new.ward_id
  );

  if new.last_status_reason is not null and trim(new.last_status_reason) <> '' then
    v_meta := jsonb_build_object('reason', left(trim(new.last_status_reason), 500));
  end if;

  if new.role is distinct from old.role then
    v_action := 'ACCOUNT_ROLE_CHANGED';
    v_category := 'SECURITY';
    v_desc := 'Account role changed from ' || old.role::text || ' to ' || new.role::text || '.';
  elsif new.account_status is distinct from old.account_status then
    if old.account_status = 'PENDING' and new.account_status = 'ACTIVE' then
      v_action := 'ACCOUNT_APPROVED';
      v_category := 'ADMINISTRATIVE';
      v_desc := 'Pending account approved and activated.';
    elsif new.account_status = 'SUSPENDED' then
      v_action := 'ACCOUNT_SUSPENDED';
      v_category := 'SECURITY';
      v_desc := 'Account suspended.';
    elsif new.account_status = 'INACTIVE' then
      v_action := 'ACCOUNT_DEACTIVATED';
      v_category := 'ADMINISTRATIVE';
      v_desc := 'Account deactivated.';
    elsif old.account_status in ('SUSPENDED', 'INACTIVE') and new.account_status = 'ACTIVE' then
      v_action := 'ACCOUNT_REACTIVATED';
      v_category := 'ADMINISTRATIVE';
      v_desc := 'Account reactivated from ' || old.account_status::text || '.';
    else
      v_action := 'ACCOUNT_STATUS_CHANGED';
      v_category := 'ADMINISTRATIVE';
      v_desc := 'Account status changed from ' || old.account_status::text || ' to ' || new.account_status::text || '.';
    end if;
  else
    v_action := 'USER_GEOGRAPHY_CHANGED';
    v_category := 'ADMINISTRATIVE';
    v_desc := 'Assigned village or ward updated for user account.';
  end if;

  perform public.record_audit_event(
    v_action,
    v_category,
    'profile',
    new.id,
    coalesce(new.village_id, old.village_id),
    v_desc,
    v_before,
    v_after,
    v_meta,
    'SUCCESS',
    null
  );

  return new;
end;
$$;

drop trigger if exists trg_profiles_audit on public.profiles;
create trigger trg_profiles_audit
  after insert or update or delete on public.profiles
  for each row execute function public.trg_fn_audit_profiles();

-- 6. Upgrade notification trigger on public.profiles (all 4 roles, reuses Step 6.10 emit_notification_safe)
create or replace function public.trg_fn_notify_profile_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_village_name text;
  v_minute text := to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI');
begin
  if new.village_id is not null then
    select village_name into v_village_name
    from public.villages
    where id = new.village_id;
  end if;
  v_village_name := coalesce(v_village_name, 'your assigned village');

  if tg_op = 'INSERT' then
    if new.role in ('FIELD_WORKER', 'VILLAGE_VOLUNTEER') then
      perform public.emit_notification_safe(
        new.id,
        null,
        'Account Registered: ' || replace(new.role::text, '_', ' '),
        'Your ' || lower(replace(new.role::text, '_', ' ')) || ' account has been registered for ' || v_village_name || '.',
        'SYSTEM_ALERT'::public.notification_type,
        'profile_reg:' || new.id::text
      );
      if new.village_id is not null then
        perform public.notify_village_admins(
          new.village_id,
          null,
          'New ' || replace(new.role::text, '_', ' ') || ' Registered',
          new.full_name || ' was registered for ' || v_village_name || '.',
          'SYSTEM_ALERT'::public.notification_type,
          'profile_reg_adm:' || new.id::text,
          auth.uid()
        );
      end if;
    end if;
    return new;
  end if;

  if new.account_status is distinct from old.account_status then
    if old.account_status = 'PENDING' and new.account_status = 'ACTIVE' then
      perform public.emit_notification_safe(
        new.id,
        null,
        'Account Approved',
        'Your JALASAKHI account has been approved and activated.',
        'SYSTEM_ALERT'::public.notification_type,
        'profile_approved:' || new.id::text || ':' || v_minute
      );
    elsif new.account_status = 'SUSPENDED' then
      perform public.emit_notification_safe(
        new.id,
        null,
        'Account Suspended',
        'Your account has been suspended.' ||
          case when new.last_status_reason is not null and trim(new.last_status_reason) <> ''
            then ' Reason: ' || left(trim(new.last_status_reason), 240)
            else ''
          end,
        'SYSTEM_ALERT'::public.notification_type,
        'profile_suspended:' || new.id::text || ':' || v_minute
      );
    else
      perform public.emit_notification_safe(
        new.id,
        null,
        'Account Status Updated: ' || new.account_status::text,
        'Your account status has been updated to ' || new.account_status::text || '.',
        'SYSTEM_ALERT'::public.notification_type,
        'profile_status:' || new.id::text || ':' || new.account_status::text || ':' || v_minute
      );
    end if;
  end if;

  if new.role is distinct from old.role then
    perform public.emit_notification_safe(
      new.id,
      null,
      'Account Role Updated',
      'Your role has been updated to ' || replace(new.role::text, '_', ' ') || '.',
      'SYSTEM_ALERT'::public.notification_type,
      'profile_role:' || new.id::text || ':' || new.role::text || ':' || v_minute
    );
  end if;

  if new.village_id is distinct from old.village_id or new.ward_id is distinct from old.ward_id then
    perform public.emit_notification_safe(
      new.id,
      null,
      'Geographical Assignment Updated',
      'Your assigned area has been updated to ' || v_village_name || '.',
      'SYSTEM_ALERT'::public.notification_type,
      'profile_geo:' || new.id::text || ':' || coalesce(new.village_id::text, 'none') || ':' || v_minute
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_notify_status on public.profiles;
drop trigger if exists trg_profiles_notify_events on public.profiles;
create trigger trg_profiles_notify_events
  after insert or update on public.profiles
  for each row execute function public.trg_fn_notify_profile_events();

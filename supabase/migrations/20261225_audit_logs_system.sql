-- =============================================================================
-- JALASAKHI — STEP 6.11: Audit Logs & System Activity Monitoring Migration
--
-- Non-destructive, additive-only migration on public.audit_logs.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- Preserves all existing tables, triggers, and RLS protections.
-- =============================================================================

-- 1. Additive columns on public.audit_logs
alter table public.audit_logs
  add column if not exists village_id uuid references public.villages(id) on delete set null,
  add column if not exists actor_role text,
  add column if not exists actor_type text not null default 'USER',
  add column if not exists category text not null default 'ADMINISTRATIVE',
  add column if not exists result text not null default 'SUCCESS',
  add column if not exists before_data jsonb,
  add column if not exists after_data jsonb,
  add column if not exists event_key text;

-- Add check constraints idempotently
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_audit_logs_actor_type'
      and conrelid = 'public.audit_logs'::regclass
  ) then
    alter table public.audit_logs
      add constraint chk_audit_logs_actor_type
      check (actor_type in ('USER', 'SYSTEM'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_audit_logs_result'
      and conrelid = 'public.audit_logs'::regclass
  ) then
    alter table public.audit_logs
      add constraint chk_audit_logs_result
      check (result in ('SUCCESS', 'DENIED', 'FAILED'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_audit_logs_category'
      and conrelid = 'public.audit_logs'::regclass
  ) then
    alter table public.audit_logs
      add constraint chk_audit_logs_category
      check (category in ('COMPLAINT', 'WORKER', 'VOLUNTEER', 'CITIZEN', 'ADMINISTRATIVE', 'SECURITY'));
  end if;
end $$;

-- 2. Indexes for fast filtering, sorting, multi-village scoping & deduplication
create index if not exists idx_audit_logs_created_at
  on public.audit_logs (created_at desc);

create index if not exists idx_audit_logs_village_created
  on public.audit_logs (village_id, created_at desc);

create index if not exists idx_audit_logs_category_created
  on public.audit_logs (category, created_at desc);

create index if not exists idx_audit_logs_action_created
  on public.audit_logs (action, created_at desc);

create unique index if not exists idx_audit_logs_event_key
  on public.audit_logs (event_key)
  where event_key is not null;

-- 3. Multi-village admin helper functions (SECURITY DEFINER, fixed search_path)
create or replace function public.is_global_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'ADMINISTRATOR'
      and p.account_status = 'ACTIVE'
      and p.village_id is null
  );
$$;

create or replace function public.admin_village_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.village_id
  from public.profiles p
  where p.id = auth.uid()
    and p.role = 'ADMINISTRATOR'
    and p.account_status = 'ACTIVE'
  limit 1;
$$;

grant execute on function public.is_global_admin() to authenticated;
grant execute on function public.admin_village_id() to authenticated;

-- 4. Append-only immutability trigger (blocks ALL updates & deletes, even by admins)
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  raise exception 'Audit logs are append-only and cannot be modified or deleted.';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- 5. Strict RLS policies & table grants (admin-only scoped read; no client insert/update/delete)
drop policy if exists "audit_logs_select_admin" on public.audit_logs;
drop policy if exists "audit_logs_insert_admin" on public.audit_logs;
drop policy if exists "audit_logs_select_scoped_admin" on public.audit_logs;

create policy "audit_logs_select_scoped_admin"
  on public.audit_logs for select
  to authenticated
  using (
    public.is_admin()
    and (
      public.is_global_admin()
      or (
        village_id is not null
        and village_id = public.admin_village_id()
      )
    )
  );

-- Revoke direct write privileges from client roles (writes occur via SECURITY DEFINER triggers)
revoke insert, update, delete, truncate on public.audit_logs from public, anon, authenticated;
grant select on public.audit_logs to authenticated;

-- 6. Secret-redaction helper (prevents passwords, tokens, API keys, credentials entering logs)
create or replace function public.redact_audit_json(p_data jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_key text;
  v_val jsonb;
  v_out jsonb := '{}'::jsonb;
begin
  if p_data is null then
    return null;
  end if;

  if jsonb_typeof(p_data) <> 'object' then
    return p_data;
  end if;

  for v_key, v_val in select * from jsonb_each(p_data) loop
    if lower(v_key) ~ '(password|passwd|secret|token|api_?key|authorization|cookie|credential|service_role|private_key|otp|pin|hash)' then
      v_out := v_out || jsonb_build_object(v_key, '[REDACTED]');
    elsif jsonb_typeof(v_val) = 'object' then
      v_out := v_out || jsonb_build_object(v_key, public.redact_audit_json(v_val));
    else
      v_out := v_out || jsonb_build_object(v_key, v_val);
    end if;
  end loop;

  return v_out;
end;
$$;

revoke all on function public.redact_audit_json(jsonb) from public, anon, authenticated;

-- 7. Internal append helper (NOT callable by clients; derives actor strictly from auth.uid())
create or replace function public.record_audit_event(
  p_action text,
  p_category text,
  p_entity_type text,
  p_entity_id uuid,
  p_village_id uuid,
  p_description text,
  p_before_data jsonb default null,
  p_after_data jsonb default null,
  p_metadata jsonb default '{}'::jsonb,
  p_result text default 'SUCCESS',
  p_event_key text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_actor_role text;
  v_actor_type text;
  v_safe_before jsonb;
  v_safe_after jsonb;
  v_safe_details jsonb;
  v_final_key text;
begin
  v_uid := auth.uid();

  if v_uid is null then
    v_actor_type := 'SYSTEM';
    v_actor_role := 'SYSTEM';
  else
    v_actor_type := 'USER';
    select p.role::text
      into v_actor_role
    from public.profiles p
    where p.id = v_uid
    limit 1;
    v_actor_role := coalesce(v_actor_role, 'UNKNOWN');
  end if;

  v_safe_before := public.redact_audit_json(p_before_data);
  v_safe_after := public.redact_audit_json(p_after_data);
  v_safe_details := jsonb_build_object('description', left(coalesce(p_description, ''), 500))
    || coalesce(public.redact_audit_json(p_metadata), '{}'::jsonb);

  v_final_key := p_event_key;
  if v_final_key is null then
    v_final_key :=
      p_action || ':' || p_entity_type || ':' || coalesce(p_entity_id::text, 'none')
      || ':tx:' || txid_current()::text
      || ':' || md5(coalesce(v_safe_before::text, '') || '|' || coalesce(v_safe_after::text, ''));
  end if;

  insert into public.audit_logs (
    actor_id,
    actor_role,
    actor_type,
    action,
    category,
    entity_type,
    entity_id,
    village_id,
    result,
    before_data,
    after_data,
    details,
    event_key
  ) values (
    v_uid,
    v_actor_role,
    v_actor_type,
    p_action,
    case
      when p_category in ('COMPLAINT', 'WORKER', 'VOLUNTEER', 'CITIZEN', 'ADMINISTRATIVE', 'SECURITY')
        then p_category
      else 'ADMINISTRATIVE'
    end,
    p_entity_type,
    p_entity_id,
    p_village_id,
    case when p_result in ('SUCCESS', 'DENIED', 'FAILED') then p_result else 'SUCCESS' end,
    v_safe_before,
    v_safe_after,
    v_safe_details,
    v_final_key
  )
  on conflict (event_key) where event_key is not null do nothing;
end;
$$;

revoke all on function public.record_audit_event(
  text, text, text, uuid, uuid, text, jsonb, jsonb, jsonb, text, text
) from public, anon, authenticated;

-- 8. Audit trigger: public.complaints
create or replace function public.trg_fn_audit_complaints()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_action text;
  v_category text;
  v_desc text;
  v_before jsonb;
  v_after jsonb;
begin
  if tg_op = 'INSERT' then
    select p.role::text into v_role from public.profiles p where p.id = auth.uid() limit 1;
    v_category := case
      when v_role = 'CITIZEN' then 'CITIZEN'
      when v_role = 'VILLAGE_VOLUNTEER' then 'VOLUNTEER'
      else 'COMPLAINT'
    end;
    v_after := jsonb_build_object(
      'complaint_number', new.complaint_number,
      'complaint_category', new.complaint_category,
      'status', new.status,
      'priority', new.priority,
      'reporting_method', new.reporting_method,
      'village_id', new.village_id
    );
    perform public.record_audit_event(
      'COMPLAINT_CREATED',
      v_category,
      'complaint',
      new.id,
      new.village_id,
      'Complaint ' || new.complaint_number || ' created (' || new.complaint_category || ').',
      null,
      v_after,
      jsonb_build_object('complaint_number', new.complaint_number, 'reporting_method', new.reporting_method),
      'SUCCESS',
      'complaint_created:' || new.id::text
    );
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_before := jsonb_build_object(
      'complaint_number', old.complaint_number,
      'complaint_category', old.complaint_category,
      'status', old.status,
      'priority', old.priority,
      'village_id', old.village_id
    );
    perform public.record_audit_event(
      'COMPLAINT_DELETED',
      'ADMINISTRATIVE',
      'complaint',
      old.id,
      old.village_id,
      'Complaint ' || old.complaint_number || ' deleted.',
      v_before,
      null,
      jsonb_build_object('complaint_number', old.complaint_number),
      'SUCCESS',
      'complaint_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  -- UPDATE: audit meaningful state changes only
  if new.status is not distinct from old.status
     and new.priority is not distinct from old.priority
     and new.village_id is not distinct from old.village_id
     and new.complaint_category is not distinct from old.complaint_category
     and new.duplicate_of_complaint_id is not distinct from old.duplicate_of_complaint_id then
    return new;
  end if;

  v_before := jsonb_build_object(
    'status', old.status,
    'priority', old.priority,
    'complaint_category', old.complaint_category,
    'village_id', old.village_id,
    'duplicate_of_complaint_id', old.duplicate_of_complaint_id
  );
  v_after := jsonb_build_object(
    'status', new.status,
    'priority', new.priority,
    'complaint_category', new.complaint_category,
    'village_id', new.village_id,
    'duplicate_of_complaint_id', new.duplicate_of_complaint_id
  );

  if new.status is distinct from old.status then
    v_action := case new.status
      when 'Verified' then 'COMPLAINT_VERIFIED'
      when 'Rejected' then 'COMPLAINT_REJECTED'
      when 'Clarification Required' then 'CLARIFICATION_REQUESTED'
      when 'Duplicate Linked' then 'COMPLAINT_DUPLICATE_LINKED'
      when 'Completion Submitted' then 'COMPLETION_SUBMITTED'
      when 'Resolved' then 'COMPLAINT_RESOLVED'
      else 'COMPLAINT_PROGRESS_UPDATED'
    end;
    v_desc := 'Complaint ' || new.complaint_number || ' status changed from ' || old.status::text || ' to ' || new.status::text || '.';
  elsif new.priority is distinct from old.priority then
    v_action := 'COMPLAINT_PRIORITY_CHANGED';
    v_desc := 'Complaint ' || new.complaint_number || ' priority changed from ' || old.priority::text || ' to ' || new.priority::text || '.';
  else
    v_action := 'COMPLAINT_UPDATED';
    v_desc := 'Complaint ' || new.complaint_number || ' details updated.';
  end if;

  perform public.record_audit_event(
    v_action,
    'COMPLAINT',
    'complaint',
    new.id,
    new.village_id,
    v_desc,
    v_before,
    v_after,
    jsonb_build_object('complaint_number', new.complaint_number),
    'SUCCESS',
    null
  );

  return new;
end;
$$;

drop trigger if exists trg_complaints_audit on public.complaints;
create trigger trg_complaints_audit
  after insert or update or delete on public.complaints
  for each row execute function public.trg_fn_audit_complaints();

-- 9. Audit trigger: public.worker_assignments
create or replace function public.trg_fn_audit_worker_assignments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number text;
  v_village_id uuid;
  v_before jsonb;
  v_after jsonb;
begin
  select c.complaint_number, c.village_id
    into v_number, v_village_id
  from public.complaints c
  where c.id = coalesce(new.complaint_id, old.complaint_id);

  v_number := coalesce(v_number, 'Complaint');

  if tg_op = 'INSERT' then
    v_after := jsonb_build_object(
      'complaint_id', new.complaint_id,
      'worker_id', new.worker_id,
      'assignment_status', new.assignment_status
    );
    perform public.record_audit_event(
      'COMPLAINT_ASSIGNED',
      'COMPLAINT',
      'worker_assignment',
      new.id,
      v_village_id,
      'Complaint ' || v_number || ' assigned to field worker.',
      null,
      v_after,
      jsonb_build_object('complaint_id', new.complaint_id, 'complaint_number', v_number),
      'SUCCESS',
      'assignment_created:' || new.id::text
    );
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_before := jsonb_build_object(
      'complaint_id', old.complaint_id,
      'worker_id', old.worker_id,
      'assignment_status', old.assignment_status
    );
    perform public.record_audit_event(
      'ASSIGNMENT_DELETED',
      'ADMINISTRATIVE',
      'worker_assignment',
      old.id,
      v_village_id,
      'Assignment record for ' || v_number || ' deleted.',
      v_before,
      null,
      jsonb_build_object('complaint_id', old.complaint_id, 'complaint_number', v_number),
      'SUCCESS',
      'assignment_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  v_before := jsonb_build_object(
    'worker_id', old.worker_id,
    'assignment_status', old.assignment_status
  );
  v_after := jsonb_build_object(
    'worker_id', new.worker_id,
    'assignment_status', new.assignment_status
  );

  if new.worker_id is distinct from old.worker_id then
    perform public.record_audit_event(
      'COMPLAINT_REASSIGNED',
      'COMPLAINT',
      'worker_assignment',
      new.id,
      v_village_id,
      'Complaint ' || v_number || ' reassigned to another field worker.',
      v_before,
      v_after,
      jsonb_build_object('complaint_id', new.complaint_id, 'complaint_number', v_number),
      'SUCCESS',
      null
    );
  end if;

  if new.assignment_status is distinct from old.assignment_status then
    if new.assignment_status = 'ACCEPTED' then
      perform public.record_audit_event(
        'WORKER_ASSIGNMENT_ACCEPTED',
        'WORKER',
        'worker_assignment',
        new.id,
        v_village_id,
        'Field worker accepted assignment for ' || v_number || '.',
        v_before,
        v_after,
        jsonb_build_object('complaint_id', new.complaint_id, 'complaint_number', v_number),
        'SUCCESS',
        null
      );
    elsif new.assignment_status = 'DECLINED' then
      perform public.record_audit_event(
        'WORKER_ASSIGNMENT_DECLINED',
        'WORKER',
        'worker_assignment',
        new.id,
        v_village_id,
        'Field worker declined assignment for ' || v_number || '.',
        v_before,
        v_after,
        jsonb_build_object(
          'complaint_id', new.complaint_id,
          'complaint_number', v_number,
          'has_decline_reason', (new.decline_reason is not null and length(trim(new.decline_reason)) > 0)
        ),
        'SUCCESS',
        null
      );
    elsif new.assignment_status = 'COMPLETED_SUBMITTED' then
      perform public.record_audit_event(
        'COMPLETION_SUBMITTED',
        'COMPLAINT',
        'worker_assignment',
        new.id,
        v_village_id,
        'Field worker submitted completion for ' || v_number || '.',
        v_before,
        v_after,
        jsonb_build_object('complaint_id', new.complaint_id, 'complaint_number', v_number),
        'SUCCESS',
        null
      );
    elsif new.assignment_status = 'CANCELLED' then
      perform public.record_audit_event(
        'ASSIGNMENT_CANCELLED',
        'COMPLAINT',
        'worker_assignment',
        new.id,
        v_village_id,
        'Assignment cancelled for ' || v_number || '.',
        v_before,
        v_after,
        jsonb_build_object('complaint_id', new.complaint_id, 'complaint_number', v_number),
        'SUCCESS',
        null
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_worker_assignments_audit on public.worker_assignments;
create trigger trg_worker_assignments_audit
  after insert or update or delete on public.worker_assignments
  for each row execute function public.trg_fn_audit_worker_assignments();

-- 10. Audit trigger: public.volunteer_assistance
create or replace function public.trg_fn_audit_volunteer_assistance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number text;
  v_village_id uuid;
begin
  select c.complaint_number, c.village_id
    into v_number, v_village_id
  from public.complaints c
  where c.id = new.complaint_id;

  perform public.record_audit_event(
    'ASSISTED_COMPLAINT_SUBMITTED',
    'VOLUNTEER',
    'volunteer_assistance',
    new.id,
    v_village_id,
    'Village volunteer submitted assisted complaint ' || coalesce(v_number, '') || '.',
    null,
    jsonb_build_object(
      'complaint_id', new.complaint_id,
      'volunteer_id', new.volunteer_id,
      'assistance_type', new.assistance_type,
      'has_citizen_mobile', (new.citizen_mobile is not null and length(trim(new.citizen_mobile)) > 0)
    ),
    jsonb_build_object('complaint_id', new.complaint_id, 'complaint_number', v_number),
    'SUCCESS',
    'volunteer_assistance:' || new.id::text
  );

  return new;
end;
$$;

drop trigger if exists trg_volunteer_assistance_audit on public.volunteer_assistance;
create trigger trg_volunteer_assistance_audit
  after insert on public.volunteer_assistance
  for each row execute function public.trg_fn_audit_volunteer_assistance();

-- 11. Audit trigger: public.profiles (registrations, role/status/village changes)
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
      'village_id', new.village_id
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
      'village_id', old.village_id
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

  -- UPDATE: audit privilege, status, and village assignment changes only
  if new.role is not distinct from old.role
     and new.account_status is not distinct from old.account_status
     and new.village_id is not distinct from old.village_id then
    return new;
  end if;

  v_before := jsonb_build_object(
    'role', old.role,
    'account_status', old.account_status,
    'village_id', old.village_id
  );
  v_after := jsonb_build_object(
    'role', new.role,
    'account_status', new.account_status,
    'village_id', new.village_id
  );

  if new.account_status is distinct from old.account_status and new.role = 'FIELD_WORKER' then
    if new.account_status = 'ACTIVE' then
      v_action := 'WORKER_ACTIVATED';
      v_category := 'WORKER';
      v_desc := 'Field worker account activated.';
    else
      v_action := 'WORKER_DEACTIVATED';
      v_category := 'WORKER';
      v_desc := 'Field worker account status changed to ' || new.account_status::text || '.';
    end if;
  elsif new.role is distinct from old.role then
    v_action := 'ACCOUNT_ROLE_CHANGED';
    v_category := 'ADMINISTRATIVE';
    v_desc := 'Account role changed from ' || old.role::text || ' to ' || new.role::text || '.';
  elsif new.account_status is distinct from old.account_status then
    v_action := 'ACCOUNT_STATUS_CHANGED';
    v_category := 'ADMINISTRATIVE';
    v_desc := 'Account status changed from ' || old.account_status::text || ' to ' || new.account_status::text || '.';
  else
    v_action := 'USER_VILLAGE_CHANGED';
    v_category := 'ADMINISTRATIVE';
    v_desc := 'Assigned village updated for user account.';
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
    '{}'::jsonb,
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

-- 12. Audit trigger: public.water_supply_schedules
create or replace function public.trg_fn_audit_water_schedules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_before jsonb;
  v_after jsonb;
begin
  if tg_op = 'INSERT' then
    v_after := jsonb_build_object(
      'supply_area', new.supply_area,
      'supply_day', new.supply_day,
      'start_time', new.start_time,
      'end_time', new.end_time,
      'village_id', new.village_id
    );
    perform public.record_audit_event(
      'WATER_SCHEDULE_CREATED',
      'ADMINISTRATIVE',
      'water_schedule',
      new.id,
      new.village_id,
      'Water supply schedule created for ' || new.supply_area || ' (' || new.supply_day || ').',
      null,
      v_after,
      '{}'::jsonb,
      'SUCCESS',
      'schedule_created:' || new.id::text
    );
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_before := jsonb_build_object(
      'supply_area', old.supply_area,
      'supply_day', old.supply_day,
      'start_time', old.start_time,
      'end_time', old.end_time,
      'village_id', old.village_id
    );
    perform public.record_audit_event(
      'WATER_SCHEDULE_DELETED',
      'ADMINISTRATIVE',
      'water_schedule',
      old.id,
      old.village_id,
      'Water supply schedule deleted for ' || old.supply_area || ' (' || old.supply_day || ').',
      v_before,
      null,
      '{}'::jsonb,
      'SUCCESS',
      'schedule_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  v_before := jsonb_build_object(
    'supply_area', old.supply_area,
    'supply_day', old.supply_day,
    'start_time', old.start_time,
    'end_time', old.end_time,
    'village_id', old.village_id
  );
  v_after := jsonb_build_object(
    'supply_area', new.supply_area,
    'supply_day', new.supply_day,
    'start_time', new.start_time,
    'end_time', new.end_time,
    'village_id', new.village_id
  );
  perform public.record_audit_event(
    'WATER_SCHEDULE_UPDATED',
    'ADMINISTRATIVE',
    'water_schedule',
    new.id,
    new.village_id,
    'Water supply schedule updated for ' || new.supply_area || ' (' || new.supply_day || ').',
    v_before,
    v_after,
    '{}'::jsonb,
    'SUCCESS',
    null
  );

  return new;
end;
$$;

drop trigger if exists trg_water_schedules_audit on public.water_supply_schedules;
create trigger trg_water_schedules_audit
  after insert or update or delete on public.water_supply_schedules
  for each row execute function public.trg_fn_audit_water_schedules();

-- 13. Audit trigger: public.villages
create or replace function public.trg_fn_audit_villages()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.record_audit_event(
      'VILLAGE_CREATED',
      'ADMINISTRATIVE',
      'village',
      new.id,
      new.id,
      'Village ' || new.village_name || ' created.',
      null,
      jsonb_build_object('village_name', new.village_name, 'mandal', new.mandal, 'district', new.district),
      '{}'::jsonb,
      'SUCCESS',
      'village_created:' || new.id::text
    );
    return new;
  end if;

  if tg_op = 'DELETE' then
    perform public.record_audit_event(
      'VILLAGE_DELETED',
      'ADMINISTRATIVE',
      'village',
      old.id,
      old.id,
      'Village ' || old.village_name || ' deleted.',
      jsonb_build_object('village_name', old.village_name, 'mandal', old.mandal, 'district', old.district),
      null,
      '{}'::jsonb,
      'SUCCESS',
      'village_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  perform public.record_audit_event(
    'VILLAGE_CONFIG_UPDATED',
    'ADMINISTRATIVE',
    'village',
    new.id,
    new.id,
    'Village configuration updated for ' || new.village_name || '.',
    jsonb_build_object('village_name', old.village_name, 'mandal', old.mandal, 'district', old.district),
    jsonb_build_object('village_name', new.village_name, 'mandal', new.mandal, 'district', new.district),
    '{}'::jsonb,
    'SUCCESS',
    null
  );

  return new;
end;
$$;

drop trigger if exists trg_villages_audit on public.villages;
create trigger trg_villages_audit
  after insert or update or delete on public.villages
  for each row execute function public.trg_fn_audit_villages();

-- =============================================================================
-- JALASAKHI — STEP 6.16: Volunteer Coordination & Management Migration
--
-- Non-destructive, additive-only migration.
-- Reuses existing public.profiles, public.villages, public.wards,
-- public.volunteer_assistance, public.complaints, public.notifications,
-- and public.audit_logs.
-- Inserts ZERO fake volunteers, wards, households, or outreach activities.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Optional additive volunteer fields on public.profiles
alter table public.profiles
  add column if not exists address text,
  add column if not exists profile_photo_url text,
  add column if not exists availability_status text not null default 'AVAILABLE',
  add column if not exists availability_reason text,
  add column if not exists availability_updated_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_profiles_availability_status'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint chk_profiles_availability_status
      check (availability_status in ('AVAILABLE', 'BUSY', 'UNAVAILABLE', 'ON_LEAVE'));
  end if;
end $$;

create index if not exists idx_profiles_volunteer_availability
  on public.profiles(availability_status)
  where role = 'VILLAGE_VOLUNTEER';

-- 2. Ward-level multi-ward assignments for volunteers
create table if not exists public.volunteer_ward_assignments (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  village_id uuid not null references public.villages(id) on delete restrict,
  ward_id uuid not null references public.wards(id) on delete restrict,
  assigned_by uuid references public.profiles(id) on delete set null,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_vol_ward_unique
  on public.volunteer_ward_assignments (volunteer_id, ward_id);
create index if not exists idx_vol_ward_village on public.volunteer_ward_assignments(village_id);
create index if not exists idx_vol_ward_ward on public.volunteer_ward_assignments(ward_id);

drop trigger if exists trg_vol_ward_assignments_updated_at on public.volunteer_ward_assignments;
create trigger trg_vol_ward_assignments_updated_at
  before update on public.volunteer_ward_assignments
  for each row execute function public.set_updated_at();

create or replace function public.validate_volunteer_ward_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role;
  v_vol_village uuid;
  v_ward_village uuid;
begin
  select role, village_id into v_role, v_vol_village
  from public.profiles where id = new.volunteer_id;

  if v_role is distinct from 'VILLAGE_VOLUNTEER'::public.user_role then
    raise exception 'Ward assignments apply only to VILLAGE_VOLUNTEER accounts.';
  end if;

  select village_id into v_ward_village
  from public.wards where id = new.ward_id;

  if v_ward_village is null or v_ward_village is distinct from new.village_id then
    raise exception 'Selected ward does not belong to the specified village.';
  end if;

  if v_vol_village is not null and v_vol_village is distinct from new.village_id then
    raise exception 'Volunteer village must match the ward assignment village.';
  end if;

  if auth.uid() is not null then
    new.assigned_by := auth.uid();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_vol_ward_assignments_validate on public.volunteer_ward_assignments;
create trigger trg_vol_ward_assignments_validate
  before insert or update on public.volunteer_ward_assignments
  for each row execute function public.validate_volunteer_ward_assignment();

alter table public.volunteer_ward_assignments enable row level security;

drop policy if exists "vol_ward_select_scoped" on public.volunteer_ward_assignments;
drop policy if exists "vol_ward_admin_manage" on public.volunteer_ward_assignments;

create policy "vol_ward_select_scoped"
  on public.volunteer_ward_assignments for select to authenticated
  using (
    volunteer_id = auth.uid()
    or public.is_global_admin()
    or (public.is_admin() and village_id = public.admin_village_id())
  );

create policy "vol_ward_admin_manage"
  on public.volunteer_ward_assignments for all to authenticated
  using (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  )
  with check (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  );

grant select, insert, update, delete on public.volunteer_ward_assignments to authenticated;

-- 3. Immutable Volunteer Availability History table
create table if not exists public.volunteer_availability_history (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  village_id uuid references public.villages(id) on delete set null,
  previous_status text,
  new_status text not null check (new_status in ('AVAILABLE', 'BUSY', 'UNAVAILABLE', 'ON_LEAVE')),
  reason text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_vol_avail_hist_vol
  on public.volunteer_availability_history(volunteer_id, created_at desc);

create or replace function public.prevent_availability_history_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  raise exception 'Availability history is append-only and cannot be modified or deleted.';
end;
$$;

drop trigger if exists trg_vol_avail_history_immutable on public.volunteer_availability_history;
create trigger trg_vol_avail_history_immutable
  before update or delete on public.volunteer_availability_history
  for each row execute function public.prevent_availability_history_mutation();

alter table public.volunteer_availability_history enable row level security;

drop policy if exists "vol_avail_hist_select_scoped" on public.volunteer_availability_history;
create policy "vol_avail_hist_select_scoped"
  on public.volunteer_availability_history for select to authenticated
  using (
    volunteer_id = auth.uid()
    or public.is_global_admin()
    or (public.is_admin() and village_id = public.admin_village_id())
  );

revoke insert, update, delete, truncate on public.volunteer_availability_history from public, anon, authenticated;
grant select on public.volunteer_availability_history to authenticated;

-- 4. Household Outreach Activities table (zero fabricated rows)
create table if not exists public.volunteer_outreach_activities (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete restrict,
  village_id uuid not null references public.villages(id) on delete restrict,
  ward_id uuid references public.wards(id) on delete set null,
  activity_title text not null,
  activity_date date not null default current_date,
  households_contacted integer not null default 0 check (households_contacted >= 0),
  follow_up_required boolean not null default false,
  follow_up_notes text,
  status text not null default 'PLANNED' check (status in ('PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
  remarks text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vol_outreach_village on public.volunteer_outreach_activities(village_id, activity_date desc);
create index if not exists idx_vol_outreach_volunteer on public.volunteer_outreach_activities(volunteer_id, activity_date desc);
create index if not exists idx_vol_outreach_status on public.volunteer_outreach_activities(status);

drop trigger if exists trg_vol_outreach_updated_at on public.volunteer_outreach_activities;
create trigger trg_vol_outreach_updated_at
  before update on public.volunteer_outreach_activities
  for each row execute function public.set_updated_at();

alter table public.volunteer_outreach_activities enable row level security;

drop policy if exists "vol_outreach_select_scoped" on public.volunteer_outreach_activities;
drop policy if exists "vol_outreach_admin_manage" on public.volunteer_outreach_activities;

create policy "vol_outreach_select_scoped"
  on public.volunteer_outreach_activities for select to authenticated
  using (
    volunteer_id = auth.uid()
    or public.is_global_admin()
    or (public.is_admin() and village_id = public.admin_village_id())
  );

create policy "vol_outreach_admin_manage"
  on public.volunteer_outreach_activities for all to authenticated
  using (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  )
  with check (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  );

grant select, insert, update, delete on public.volunteer_outreach_activities to authenticated;

-- 5. Audit & history trigger for availability changes on public.profiles
create or replace function public.trg_fn_track_volunteer_availability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.availability_status is distinct from old.availability_status
     and new.role = 'VILLAGE_VOLUNTEER'::public.user_role then
    insert into public.volunteer_availability_history (
      volunteer_id,
      village_id,
      previous_status,
      new_status,
      reason,
      changed_by
    ) values (
      new.id,
      new.village_id,
      old.availability_status,
      new.availability_status,
      new.availability_reason,
      auth.uid()
    );

    perform public.record_audit_event(
      'VOLUNTEER_AVAILABILITY_CHANGED',
      'VOLUNTEER',
      'profile',
      new.id,
      new.village_id,
      'Volunteer availability changed from ' || coalesce(old.availability_status, 'UNKNOWN') || ' to ' || new.availability_status || '.',
      jsonb_build_object('availability_status', old.availability_status),
      jsonb_build_object('availability_status', new.availability_status),
      case when new.availability_reason is not null and trim(new.availability_reason) <> ''
        then jsonb_build_object('reason', left(trim(new.availability_reason), 300))
        else '{}'::jsonb
      end,
      'SUCCESS',
      null
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_track_vol_availability on public.profiles;
create trigger trg_profiles_track_vol_availability
  after update of availability_status on public.profiles
  for each row execute function public.trg_fn_track_volunteer_availability();

-- 6. Audit & notification triggers for ward assignments
create or replace function public.trg_fn_audit_notify_vol_ward()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ward_label text;
  v_minute text := to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI');
begin
  if tg_op = 'DELETE' then
    select coalesce(ward_name, ward_number) into v_ward_label from public.wards where id = old.ward_id;
    perform public.record_audit_event(
      'VOLUNTEER_WARD_REMOVED',
      'VOLUNTEER',
      'volunteer_ward_assignment',
      old.id,
      old.village_id,
      'Removed volunteer ward assignment: ' || coalesce(v_ward_label, ''),
      to_jsonb(old),
      null,
      '{}'::jsonb,
      'SUCCESS',
      null
    );
    return old;
  end if;

  select coalesce(ward_name, ward_number) into v_ward_label from public.wards where id = new.ward_id;

  perform public.record_audit_event(
    case when tg_op = 'INSERT' then 'VOLUNTEER_WARD_ASSIGNED' else 'VOLUNTEER_WARD_UPDATED' end,
    'VOLUNTEER',
    'volunteer_ward_assignment',
    new.id,
    new.village_id,
    'Updated volunteer ward assignment: ' || coalesce(v_ward_label, ''),
    case when tg_op = 'UPDATE' then to_jsonb(old) else null end,
    to_jsonb(new),
    '{}'::jsonb,
    'SUCCESS',
    null
  );

  if tg_op = 'INSERT' and new.status = 'ACTIVE' then
    perform public.emit_notification_safe(
      new.volunteer_id,
      null,
      'Ward Assignment Updated',
      'You have been assigned to ' || coalesce(v_ward_label, 'a ward') || ' for citizen outreach support.',
      'ASSIGNMENT_CREATED'::public.notification_type,
      'vol_ward_assign:' || new.id::text || ':' || v_minute
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_vol_ward_audit_notify on public.volunteer_ward_assignments;
create trigger trg_vol_ward_audit_notify
  after insert or update or delete on public.volunteer_ward_assignments
  for each row execute function public.trg_fn_audit_notify_vol_ward();

-- 7. Audit trigger for outreach activities
create or replace function public.trg_fn_audit_vol_outreach()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.record_audit_event(
    case when tg_op = 'INSERT' then 'OUTREACH_ACTIVITY_CREATED'
         when tg_op = 'DELETE' then 'OUTREACH_ACTIVITY_DELETED'
         else 'OUTREACH_ACTIVITY_UPDATED' end,
    'VOLUNTEER',
    'volunteer_outreach_activity',
    coalesce(new.id, old.id),
    coalesce(new.village_id, old.village_id),
    'Outreach activity ' || lower(tg_op) || ': ' || coalesce(new.activity_title, old.activity_title),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end,
    '{}'::jsonb,
    'SUCCESS',
    null
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_vol_outreach_audit on public.volunteer_outreach_activities;
create trigger trg_vol_outreach_audit
  after insert or update or delete on public.volunteer_outreach_activities
  for each row execute function public.trg_fn_audit_vol_outreach();

-- 8. Secure RPC for scoped administrator announcements to volunteers
create or replace function public.send_volunteer_announcement(
  p_recipient_ids uuid[],
  p_village_id uuid,
  p_title text,
  p_message text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := auth.uid();
  v_is_global boolean;
  v_admin_village uuid;
  v_title text := left(trim(coalesce(p_title, '')), 180);
  v_msg text := left(trim(coalesce(p_message, '')), 1000);
  v_rec record;
  v_sent integer := 0;
  v_minute text := to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI');
begin
  if v_caller_id is null or not public.is_admin() then
    raise exception 'Only active administrators may send volunteer announcements.';
  end if;

  if v_title = '' or v_msg = '' then
    raise exception 'Announcement title and message are required.';
  end if;

  v_is_global := public.is_global_admin();
  v_admin_village := public.admin_village_id();

  if not v_is_global and p_village_id is not null and p_village_id is distinct from v_admin_village then
    raise exception 'Village-scoped administrators cannot send announcements outside their village.';
  end if;

  for v_rec in
    select p.id, p.village_id
    from public.profiles p
    where p.role = 'VILLAGE_VOLUNTEER'::public.user_role
      and p.account_status = 'ACTIVE'
      and (
        (p_recipient_ids is not null and array_length(p_recipient_ids, 1) > 0 and p.id = any(p_recipient_ids))
        or (
          (p_recipient_ids is null or array_length(p_recipient_ids, 1) is null)
          and p_village_id is not null
          and p.village_id = p_village_id
        )
      )
      and (v_is_global or p.village_id = v_admin_village)
  loop
    perform public.emit_notification_safe(
      v_rec.id,
      null,
      v_title,
      v_msg,
      'SYSTEM_ALERT'::public.notification_type,
      'vol_announce:' || v_rec.id::text || ':' || md5(v_title || v_msg) || ':' || v_minute
    );
    v_sent := v_sent + 1;
  end loop;

  if v_sent > 0 then
    perform public.record_audit_event(
      'VOLUNTEER_ANNOUNCEMENT_SENT',
      'VOLUNTEER',
      'notification',
      null,
      coalesce(p_village_id, v_admin_village),
      'Sent announcement "' || v_title || '" to ' || v_sent::text || ' volunteer(s).',
      null,
      jsonb_build_object('recipient_count', v_sent, 'title', v_title),
      '{}'::jsonb,
      'SUCCESS',
      null
    );
  end if;

  return v_sent;
end;
$$;

revoke all on function public.send_volunteer_announcement(uuid[], uuid, text, text) from public, anon;
grant execute on function public.send_volunteer_announcement(uuid[], uuid, text, text) to authenticated;

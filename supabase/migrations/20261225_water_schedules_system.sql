-- =============================================================================
-- JALASAKHI — STEP 6.12: Water Supply Schedule Management Migration
--
-- Non-destructive, additive-only migration on public.water_supply_schedules.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- Preserves all existing records, notifications (6.10), and audit logs (6.11).
-- =============================================================================

-- 1. Additive columns on public.water_supply_schedules
alter table public.water_supply_schedules
  add column if not exists gram_panchayat text,
  add column if not exists habitation_ward text,
  add column if not exists water_source text,
  add column if not exists frequency text not null default 'SELECTED_WEEKDAYS',
  add column if not exists effective_start_date date not null default current_date,
  add column if not exists effective_end_date date,
  add column if not exists specific_dates date[],
  add column if not exists instructions text,
  add column if not exists status text not null default 'ACTIVE',
  add column if not exists created_by uuid references public.profiles(id) on delete set null,
  add column if not exists published_at timestamptz,
  add column if not exists version_number integer not null default 1,
  add column if not exists change_reason text;

-- Backfill published_at for existing pre-migration rows (assumed published & active)
update public.water_supply_schedules
set published_at = coalesce(published_at, created_at)
where status = 'ACTIVE' and published_at is null;

-- Add check constraints idempotently
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_water_schedules_status'
      and conrelid = 'public.water_supply_schedules'::regclass
  ) then
    alter table public.water_supply_schedules
      add constraint chk_water_schedules_status
      check (status in ('DRAFT', 'ACTIVE', 'SUSPENDED', 'CANCELLED'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_water_schedules_frequency'
      and conrelid = 'public.water_supply_schedules'::regclass
  ) then
    alter table public.water_supply_schedules
      add constraint chk_water_schedules_frequency
      check (frequency in ('DAILY', 'SELECTED_WEEKDAYS', 'SPECIFIC_DATES', 'TEMPORARY'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_water_schedules_effective_dates'
      and conrelid = 'public.water_supply_schedules'::regclass
  ) then
    alter table public.water_supply_schedules
      add constraint chk_water_schedules_effective_dates
      check (effective_end_date is null or effective_end_date >= effective_start_date);
  end if;
end $$;

create index if not exists idx_water_schedules_village_status
  on public.water_supply_schedules (village_id, status, effective_start_date desc);

-- 2. Append-only version history table
create table if not exists public.water_supply_schedule_versions (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.water_supply_schedules(id) on delete cascade,
  version_number integer not null,
  village_id uuid not null references public.villages(id) on delete cascade,
  snapshot jsonb not null,
  change_type text not null,
  change_reason text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint chk_schedule_versions_change_type
    check (change_type in ('CREATED', 'UPDATED', 'ACTIVATED', 'SUSPENDED', 'CANCELLED', 'RESTORED'))
);

create unique index if not exists idx_schedule_versions_unique
  on public.water_supply_schedule_versions (schedule_id, version_number);

create index if not exists idx_schedule_versions_village
  on public.water_supply_schedule_versions (village_id, created_at desc);

alter table public.water_supply_schedule_versions enable row level security;

-- Immutability guard on schedule version history
create or replace function public.prevent_schedule_version_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  raise exception 'Water supply schedule history is append-only and cannot be modified or deleted.';
end;
$$;

drop trigger if exists trg_schedule_versions_immutable on public.water_supply_schedule_versions;
create trigger trg_schedule_versions_immutable
  before update or delete on public.water_supply_schedule_versions
  for each row execute function public.prevent_schedule_version_mutation();

-- Strict RLS on schedule versions (authorized admins only; no client writes)
drop policy if exists "schedule_versions_select_scoped_admin" on public.water_supply_schedule_versions;
create policy "schedule_versions_select_scoped_admin"
  on public.water_supply_schedule_versions for select
  to authenticated
  using (
    public.is_admin()
    and (
      public.is_global_admin()
      or village_id = public.admin_village_id()
    )
  );

revoke insert, update, delete, truncate on public.water_supply_schedule_versions from public, anon, authenticated;
grant select on public.water_supply_schedule_versions to authenticated;

-- 3. Tighten RLS on public.water_supply_schedules
-- Citizens, workers, volunteers see ONLY published schedules for their own village.
-- Village-scoped admins manage ONLY their own village; global admins manage all.
drop policy if exists "water_schedules_select_authenticated" on public.water_supply_schedules;
drop policy if exists "water_schedules_admin_manage" on public.water_supply_schedules;
drop policy if exists "water_schedules_select_scoped" on public.water_supply_schedules;
drop policy if exists "water_schedules_admin_insert" on public.water_supply_schedules;
drop policy if exists "water_schedules_admin_update" on public.water_supply_schedules;
drop policy if exists "water_schedules_admin_delete" on public.water_supply_schedules;

create policy "water_schedules_select_scoped"
  on public.water_supply_schedules for select
  to authenticated
  using (
    (
      public.is_admin()
      and (
        public.is_global_admin()
        or village_id = public.admin_village_id()
      )
    )
    or (
      status in ('ACTIVE', 'SUSPENDED', 'CANCELLED')
      and exists (
        select 1
        from public.profiles p
        where p.id = auth.uid()
          and p.account_status = 'ACTIVE'
          and p.village_id = water_supply_schedules.village_id
      )
    )
  );

create policy "water_schedules_admin_insert"
  on public.water_supply_schedules for insert
  to authenticated
  with check (
    public.is_admin()
    and (
      public.is_global_admin()
      or village_id = public.admin_village_id()
    )
  );

create policy "water_schedules_admin_update"
  on public.water_supply_schedules for update
  to authenticated
  using (
    public.is_admin()
    and (
      public.is_global_admin()
      or village_id = public.admin_village_id()
    )
  )
  with check (
    public.is_admin()
    and (
      public.is_global_admin()
      or village_id = public.admin_village_id()
    )
  );

-- Published schedules cannot be permanently deleted; only DRAFT rows can be deleted
create policy "water_schedules_admin_delete"
  on public.water_supply_schedules for delete
  to authenticated
  using (
    public.is_admin()
    and status = 'DRAFT'
    and published_at is null
    and (
      public.is_global_admin()
      or village_id = public.admin_village_id()
    )
  );

grant select, insert, update, delete on public.water_supply_schedules to authenticated;

-- 4. Metadata & integrity trigger on public.water_supply_schedules
create or replace function public.trg_fn_water_schedules_metadata()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.created_by := auth.uid();
      new.updated_by := auth.uid();
    end if;
    new.version_number := 1;
    if new.status = 'ACTIVE' and new.published_at is null then
      new.published_at := now();
    end if;
    return new;
  end if;

  -- UPDATE: preserve created_by, prevent unauthorized village change by non-global admin
  new.created_by := old.created_by;
  if auth.uid() is not null then
    new.updated_by := auth.uid();
    if new.village_id is distinct from old.village_id and not public.is_global_admin() then
      raise exception 'Village association cannot be changed by a village-scoped administrator.';
    end if;
  end if;

  if new.status = 'ACTIVE' and old.published_at is null then
    new.published_at := now();
  else
    new.published_at := old.published_at;
  end if;

  -- Increment version number only on meaningful schedule edits
  if new.village_id is distinct from old.village_id
     or new.gram_panchayat is distinct from old.gram_panchayat
     or new.habitation_ward is distinct from old.habitation_ward
     or new.supply_area is distinct from old.supply_area
     or new.water_source is distinct from old.water_source
     or new.supply_day is distinct from old.supply_day
     or new.start_time is distinct from old.start_time
     or new.end_time is distinct from old.end_time
     or new.frequency is distinct from old.frequency
     or new.effective_start_date is distinct from old.effective_start_date
     or new.effective_end_date is distinct from old.effective_end_date
     or new.specific_dates is distinct from old.specific_dates
     or new.instructions is distinct from old.instructions
     or new.status is distinct from old.status then
    new.version_number := coalesce(old.version_number, 1) + 1;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_water_schedules_metadata on public.water_supply_schedules;
create trigger trg_water_schedules_metadata
  before insert or update on public.water_supply_schedules
  for each row execute function public.trg_fn_water_schedules_metadata();

-- Prevent deleting published schedules even outside normal client paths
create or replace function public.trg_fn_prevent_published_schedule_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.published_at is not null or old.status <> 'DRAFT' then
    raise exception 'Published water supply schedules cannot be permanently deleted. Suspend or cancel the schedule instead.';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_water_schedules_prevent_published_delete on public.water_supply_schedules;
create trigger trg_water_schedules_prevent_published_delete
  before delete on public.water_supply_schedules
  for each row execute function public.trg_fn_prevent_published_schedule_delete();

-- 5. Automatically record immutable schedule version snapshots
create or replace function public.trg_fn_record_schedule_version()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_change_type text;
  v_snapshot jsonb;
begin
  if tg_op = 'UPDATE' and new.version_number = old.version_number then
    return new;
  end if;

  if tg_op = 'INSERT' then
    v_change_type := case when new.status = 'ACTIVE' then 'ACTIVATED' else 'CREATED' end;
  elsif new.status is distinct from old.status then
    v_change_type := case
      when new.status = 'SUSPENDED' then 'SUSPENDED'
      when new.status = 'CANCELLED' then 'CANCELLED'
      when new.status = 'ACTIVE' and old.status in ('SUSPENDED', 'CANCELLED') then 'RESTORED'
      when new.status = 'ACTIVE' then 'ACTIVATED'
      else 'UPDATED'
    end;
  else
    v_change_type := 'UPDATED';
  end if;

  v_snapshot := jsonb_build_object(
    'village_id', new.village_id,
    'gram_panchayat', new.gram_panchayat,
    'habitation_ward', new.habitation_ward,
    'supply_area', new.supply_area,
    'water_source', new.water_source,
    'supply_day', new.supply_day,
    'start_time', left(new.start_time::text, 5),
    'end_time', left(new.end_time::text, 5),
    'frequency', new.frequency,
    'effective_start_date', new.effective_start_date,
    'effective_end_date', new.effective_end_date,
    'specific_dates', new.specific_dates,
    'instructions', new.instructions,
    'status', new.status,
    'published_at', new.published_at
  );

  insert into public.water_supply_schedule_versions (
    schedule_id,
    version_number,
    village_id,
    snapshot,
    change_type,
    change_reason,
    changed_by
  ) values (
    new.id,
    new.version_number,
    new.village_id,
    v_snapshot,
    v_change_type,
    new.change_reason,
    auth.uid()
  )
  on conflict (schedule_id, version_number) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_water_schedules_record_version on public.water_supply_schedules;
create trigger trg_water_schedules_record_version
  after insert or update on public.water_supply_schedules
  for each row execute function public.trg_fn_record_schedule_version();

-- 6. Upgrade Step 6.10 notification trigger for status-aware, deduplicated citizen alerts
-- Never notifies for DRAFT schedules or unrelated villages.
create or replace function public.trg_fn_notify_schedule_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen_id uuid;
  v_village_name text;
  v_title text;
  v_msg text;
  v_time_range text;
  v_effective text;
  v_dedupe text;
begin
  -- Never notify citizens about unsaved/unpublished DRAFT schedules
  if new.status = 'DRAFT' then
    return new;
  end if;

  if tg_op = 'UPDATE' and new.version_number = old.version_number then
    return new;
  end if;

  select village_name into v_village_name
  from public.villages
  where id = new.village_id;

  v_village_name := coalesce(v_village_name, 'Your village');
  v_time_range := left(new.start_time::text, 5) || ' - ' || left(new.end_time::text, 5);
  v_effective := 'Effective ' || new.effective_start_date::text;

  if tg_op = 'INSERT' or (old.status = 'DRAFT' and new.status = 'ACTIVE') then
    v_title := 'New Water Supply Schedule';
    v_msg := v_village_name || ' (' || new.supply_area || '): ' || new.supply_day || ' ' || v_time_range || '. ' || v_effective || '.';
  elsif new.status = 'SUSPENDED' and old.status is distinct from new.status then
    v_title := 'Water Supply Schedule Suspended';
    v_msg := v_village_name || ' (' || new.supply_area || ', ' || new.supply_day || ' ' || v_time_range || ') is temporarily suspended. ' || v_effective || '.';
  elsif new.status = 'CANCELLED' and old.status is distinct from new.status then
    v_title := 'Water Supply Schedule Cancelled';
    v_msg := v_village_name || ' (' || new.supply_area || ', ' || new.supply_day || ' ' || v_time_range || ') has been cancelled. ' || v_effective || '.';
  elsif new.status = 'ACTIVE' and old.status in ('SUSPENDED', 'CANCELLED') then
    v_title := 'Water Supply Schedule Restored';
    v_msg := v_village_name || ' (' || new.supply_area || '): ' || new.supply_day || ' ' || v_time_range || ' is active again. ' || v_effective || '.';
  else
    v_title := 'Water Supply Schedule Updated';
    v_msg := v_village_name || ' (' || new.supply_area || '): ' || new.supply_day || ' ' || v_time_range || '. ' || v_effective || '.';
  end if;

  if new.instructions is not null and length(trim(new.instructions)) > 0 then
    v_msg := v_msg || ' Note: ' || left(trim(new.instructions), 160);
  end if;

  v_dedupe := 'schedule:' || new.id::text || ':v' || new.version_number::text || ':' || new.status;

  for v_citizen_id in
    select p.id
    from public.profiles p
    where p.role = 'CITIZEN'
      and p.account_status = 'ACTIVE'
      and p.village_id = new.village_id
  loop
    perform public.emit_notification_safe(
      v_citizen_id,
      null,
      v_title,
      v_msg,
      'SCHEDULE_UPDATE'::public.notification_type,
      v_dedupe
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_water_schedules_notify on public.water_supply_schedules;
create trigger trg_water_schedules_notify
  after insert or update on public.water_supply_schedules
  for each row execute function public.trg_fn_notify_schedule_update();

-- 7. Upgrade Step 6.11 audit trigger with schedule lifecycle actions & snapshots
create or replace function public.trg_fn_audit_water_schedules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_desc text;
  v_before jsonb;
  v_after jsonb;
begin
  if tg_op = 'INSERT' then
    v_action := case when new.status = 'ACTIVE' then 'WATER_SCHEDULE_PUBLISHED' else 'WATER_SCHEDULE_CREATED' end;
    v_after := jsonb_build_object(
      'supply_area', new.supply_area,
      'habitation_ward', new.habitation_ward,
      'water_source', new.water_source,
      'supply_day', new.supply_day,
      'start_time', left(new.start_time::text, 5),
      'end_time', left(new.end_time::text, 5),
      'frequency', new.frequency,
      'effective_start_date', new.effective_start_date,
      'effective_end_date', new.effective_end_date,
      'status', new.status,
      'version_number', new.version_number
    );
    perform public.record_audit_event(
      v_action,
      'ADMINISTRATIVE',
      'water_schedule',
      new.id,
      new.village_id,
      'Water supply schedule created for ' || new.supply_area || ' (' || new.supply_day || ', ' || new.status || ').',
      null,
      v_after,
      jsonb_build_object('version_number', new.version_number),
      'SUCCESS',
      'schedule_created:' || new.id::text
    );
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_before := jsonb_build_object(
      'supply_area', old.supply_area,
      'supply_day', old.supply_day,
      'start_time', left(old.start_time::text, 5),
      'end_time', left(old.end_time::text, 5),
      'status', old.status,
      'version_number', old.version_number
    );
    perform public.record_audit_event(
      'WATER_SCHEDULE_DELETED',
      'ADMINISTRATIVE',
      'water_schedule',
      old.id,
      old.village_id,
      'Draft water supply schedule deleted for ' || old.supply_area || '.',
      v_before,
      null,
      '{}'::jsonb,
      'SUCCESS',
      'schedule_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  if new.version_number = old.version_number then
    return new;
  end if;

  v_before := jsonb_build_object(
    'supply_area', old.supply_area,
    'habitation_ward', old.habitation_ward,
    'water_source', old.water_source,
    'supply_day', old.supply_day,
    'start_time', left(old.start_time::text, 5),
    'end_time', left(old.end_time::text, 5),
    'frequency', old.frequency,
    'effective_start_date', old.effective_start_date,
    'effective_end_date', old.effective_end_date,
    'status', old.status,
    'version_number', old.version_number
  );
  v_after := jsonb_build_object(
    'supply_area', new.supply_area,
    'habitation_ward', new.habitation_ward,
    'water_source', new.water_source,
    'supply_day', new.supply_day,
    'start_time', left(new.start_time::text, 5),
    'end_time', left(new.end_time::text, 5),
    'frequency', new.frequency,
    'effective_start_date', new.effective_start_date,
    'effective_end_date', new.effective_end_date,
    'status', new.status,
    'version_number', new.version_number
  );

  if new.status is distinct from old.status then
    v_action := case
      when new.status = 'SUSPENDED' then 'WATER_SCHEDULE_SUSPENDED'
      when new.status = 'CANCELLED' then 'WATER_SCHEDULE_CANCELLED'
      when new.status = 'ACTIVE' and old.status in ('SUSPENDED', 'CANCELLED') then 'WATER_SCHEDULE_RESTORED'
      when new.status = 'ACTIVE' then 'WATER_SCHEDULE_PUBLISHED'
      else 'WATER_SCHEDULE_UPDATED'
    end;
    v_desc := 'Water supply schedule for ' || new.supply_area || ' status changed from ' || old.status || ' to ' || new.status || '.';
  else
    v_action := 'WATER_SCHEDULE_UPDATED';
    v_desc := 'Water supply schedule updated for ' || new.supply_area || ' (' || new.supply_day || ').';
  end if;

  perform public.record_audit_event(
    v_action,
    'ADMINISTRATIVE',
    'water_schedule',
    new.id,
    new.village_id,
    v_desc,
    v_before,
    v_after,
    jsonb_build_object('version_number', new.version_number, 'change_reason', new.change_reason),
    'SUCCESS',
    'schedule_v:' || new.id::text || ':' || new.version_number::text
  );

  return new;
end;
$$;

drop trigger if exists trg_water_schedules_audit on public.water_supply_schedules;
create trigger trg_water_schedules_audit
  after insert or update or delete on public.water_supply_schedules
  for each row execute function public.trg_fn_audit_water_schedules();

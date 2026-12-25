-- =============================================================================
-- JALASAKHI — STEP 6.13: Village & Panchayat Geographical Hierarchy Migration
--
-- Non-destructive, additive-only migration.
-- Preserves existing public.villages UUIDs (including Praturu
-- 61b4cf37-5e35-43a5-92ed-5227b2fe74e2), profiles, complaints, assignments,
-- water supply schedules, notifications, and audit logs.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Geographical Hierarchy Master Tables
create table if not exists public.states (
  id uuid primary key default gen_random_uuid(),
  state_name text not null,
  state_code text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_states_name_unique
  on public.states (lower(trim(state_name)));
create unique index if not exists idx_states_code_unique
  on public.states (lower(trim(state_code)))
  where state_code is not null and trim(state_code) <> '';

create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  state_id uuid not null references public.states(id) on delete restrict,
  district_name text not null,
  district_code text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_districts_parent_name_unique
  on public.districts (state_id, lower(trim(district_name)));
create unique index if not exists idx_districts_parent_code_unique
  on public.districts (state_id, lower(trim(district_code)))
  where district_code is not null and trim(district_code) <> '';
create index if not exists idx_districts_state_id on public.districts(state_id);

create table if not exists public.mandals (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete restrict,
  mandal_name text not null,
  mandal_code text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_mandals_parent_name_unique
  on public.mandals (district_id, lower(trim(mandal_name)));
create unique index if not exists idx_mandals_parent_code_unique
  on public.mandals (district_id, lower(trim(mandal_code)))
  where mandal_code is not null and trim(mandal_code) <> '';
create index if not exists idx_mandals_district_id on public.mandals(district_id);

create table if not exists public.gram_panchayats (
  id uuid primary key default gen_random_uuid(),
  mandal_id uuid not null references public.mandals(id) on delete restrict,
  panchayat_name text not null,
  panchayat_code text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_gram_panchayats_parent_name_unique
  on public.gram_panchayats (mandal_id, lower(trim(panchayat_name)));
create unique index if not exists idx_gram_panchayats_parent_code_unique
  on public.gram_panchayats (mandal_id, lower(trim(panchayat_code)))
  where panchayat_code is not null and trim(panchayat_code) <> '';
create index if not exists idx_gram_panchayats_mandal_id on public.gram_panchayats(mandal_id);

-- 2. Extend existing public.villages non-destructively (keeps every existing UUID)
alter table public.villages
  add column if not exists mandal_id uuid references public.mandals(id) on delete restrict,
  add column if not exists gram_panchayat_id uuid references public.gram_panchayats(id) on delete restrict,
  add column if not exists status text not null default 'ACTIVE',
  add column if not exists habitation_type text not null default 'VILLAGE';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_villages_status'
      and conrelid = 'public.villages'::regclass
  ) then
    alter table public.villages
      add constraint chk_villages_status check (status in ('ACTIVE', 'INACTIVE'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_villages_habitation_type'
      and conrelid = 'public.villages'::regclass
  ) then
    alter table public.villages
      add constraint chk_villages_habitation_type
      check (habitation_type in ('VILLAGE', 'HABITATION', 'LOCAL_AREA'));
  end if;
end $$;

create index if not exists idx_villages_mandal_id on public.villages(mandal_id);
create index if not exists idx_villages_gp_id on public.villages(gram_panchayat_id);

-- 3. Wards table
create table if not exists public.wards (
  id uuid primary key default gen_random_uuid(),
  village_id uuid not null references public.villages(id) on delete restrict,
  ward_number text not null,
  ward_name text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_wards_village_number_unique
  on public.wards (village_id, lower(trim(ward_number)));
create index if not exists idx_wards_village_id on public.wards(village_id);

-- updated_at triggers on new geography tables
drop trigger if exists trg_states_updated_at on public.states;
create trigger trg_states_updated_at before update on public.states
  for each row execute function public.set_updated_at();

drop trigger if exists trg_districts_updated_at on public.districts;
create trigger trg_districts_updated_at before update on public.districts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_mandals_updated_at on public.mandals;
create trigger trg_mandals_updated_at before update on public.mandals
  for each row execute function public.set_updated_at();

drop trigger if exists trg_gram_panchayats_updated_at on public.gram_panchayats;
create trigger trg_gram_panchayats_updated_at before update on public.gram_panchayats
  for each row execute function public.set_updated_at();

drop trigger if exists trg_wards_updated_at on public.wards;
create trigger trg_wards_updated_at before update on public.wards
  for each row execute function public.set_updated_at();

-- 4. Safe idempotent backfill of existing verified villages ONLY
-- Creates State -> District -> Mandal from existing public.villages rows.
-- Leaves gram_panchayat_id NULL (pending official confirmation; never invented).
do $$
declare
  v_row record;
  v_state_id uuid;
  v_district_id uuid;
  v_mandal_id uuid;
begin
  -- Verified Praturu hierarchy master entries (does not invent Gram Panchayat or Wards)
  for v_row in
    select id, state, district, mandal
    from public.villages
  loop
    select id into v_state_id
    from public.states
    where lower(trim(state_name)) = lower(trim(v_row.state))
    limit 1;

    if v_state_id is null then
      insert into public.states (state_name, state_code, status)
      values (
        trim(v_row.state),
        case when lower(trim(v_row.state)) = 'andhra pradesh' then 'AP' else null end,
        'ACTIVE'
      )
      returning id into v_state_id;
    end if;

    select id into v_district_id
    from public.districts
    where state_id = v_state_id
      and lower(trim(district_name)) = lower(trim(v_row.district))
    limit 1;

    if v_district_id is null then
      insert into public.districts (state_id, district_name, status)
      values (v_state_id, trim(v_row.district), 'ACTIVE')
      returning id into v_district_id;
    end if;

    select id into v_mandal_id
    from public.mandals
    where district_id = v_district_id
      and lower(trim(mandal_name)) = lower(trim(v_row.mandal))
    limit 1;

    if v_mandal_id is null then
      insert into public.mandals (district_id, mandal_name, status)
      values (v_district_id, trim(v_row.mandal), 'ACTIVE')
      returning id into v_mandal_id;
    end if;

    update public.villages
    set mandal_id = v_mandal_id
    where id = v_row.id
      and mandal_id is distinct from v_mandal_id;
  end loop;
end $$;

-- 5. Tighten profile privilege guard: block non-admins from changing their own village_id
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if not public.is_admin() then
    if new.id is distinct from old.id then
      raise exception 'Profile ID cannot be modified.';
    end if;
    if new.role is distinct from old.role then
      raise exception 'Users are not permitted to change their own role.';
    end if;
    if new.account_status is distinct from old.account_status then
      raise exception 'Users are not permitted to change their own account status.';
    end if;
    if new.village_id is distinct from old.village_id then
      raise exception 'Users are not permitted to change their own village assignment.';
    end if;
  end if;

  return new;
end;
$$;

-- 6. Prevent deleting villages that have dependent records (prefer deactivation)
create or replace function public.prevent_village_dependent_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.complaints where village_id = old.id)
     or exists (select 1 from public.profiles where village_id = old.id)
     or exists (select 1 from public.water_supply_schedules where village_id = old.id)
     or exists (select 1 from public.wards where village_id = old.id) then
    raise exception 'Cannot delete a village that has linked complaints, users, schedules, or wards. Deactivate it instead.';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_villages_prevent_dependent_delete on public.villages;
create trigger trg_villages_prevent_dependent_delete
  before delete on public.villages
  for each row execute function public.prevent_village_dependent_delete();

-- 7. Row Level Security on all new geography tables + tightened villages policy
alter table public.states enable row level security;
alter table public.districts enable row level security;
alter table public.mandals enable row level security;
alter table public.gram_panchayats enable row level security;
alter table public.wards enable row level security;

-- states
drop policy if exists "states_select_authenticated" on public.states;
drop policy if exists "states_global_admin_manage" on public.states;
create policy "states_select_authenticated"
  on public.states for select to authenticated
  using (status = 'ACTIVE' or public.is_admin());
create policy "states_global_admin_manage"
  on public.states for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());

-- districts
drop policy if exists "districts_select_authenticated" on public.districts;
drop policy if exists "districts_global_admin_manage" on public.districts;
create policy "districts_select_authenticated"
  on public.districts for select to authenticated
  using (status = 'ACTIVE' or public.is_admin());
create policy "districts_global_admin_manage"
  on public.districts for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());

-- mandals
drop policy if exists "mandals_select_authenticated" on public.mandals;
drop policy if exists "mandals_global_admin_manage" on public.mandals;
create policy "mandals_select_authenticated"
  on public.mandals for select to authenticated
  using (status = 'ACTIVE' or public.is_admin());
create policy "mandals_global_admin_manage"
  on public.mandals for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());

-- gram_panchayats
drop policy if exists "gram_panchayats_select_authenticated" on public.gram_panchayats;
drop policy if exists "gram_panchayats_global_admin_manage" on public.gram_panchayats;
create policy "gram_panchayats_select_authenticated"
  on public.gram_panchayats for select to authenticated
  using (status = 'ACTIVE' or public.is_admin());
create policy "gram_panchayats_global_admin_manage"
  on public.gram_panchayats for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());

-- villages (preserve read access for authenticated lookups; scope writes strictly)
drop policy if exists "villages_admin_manage" on public.villages;
drop policy if exists "villages_global_admin_insert" on public.villages;
drop policy if exists "villages_scoped_admin_update" on public.villages;
drop policy if exists "villages_global_admin_delete" on public.villages;

create policy "villages_global_admin_insert"
  on public.villages for insert to authenticated
  with check (public.is_global_admin());

create policy "villages_scoped_admin_update"
  on public.villages for update to authenticated
  using (
    public.is_admin()
    and (public.is_global_admin() or id = public.admin_village_id())
  )
  with check (
    public.is_admin()
    and (public.is_global_admin() or id = public.admin_village_id())
  );

create policy "villages_global_admin_delete"
  on public.villages for delete to authenticated
  using (public.is_global_admin());

-- wards (village-scoped admin manages own village; global admin manages all)
drop policy if exists "wards_select_authenticated" on public.wards;
drop policy if exists "wards_scoped_admin_manage" on public.wards;
create policy "wards_select_authenticated"
  on public.wards for select to authenticated
  using (status = 'ACTIVE' or public.is_admin());
create policy "wards_scoped_admin_manage"
  on public.wards for all to authenticated
  using (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  )
  with check (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  );

grant select, insert, update, delete on public.states to authenticated;
grant select, insert, update, delete on public.districts to authenticated;
grant select, insert, update, delete on public.mandals to authenticated;
grant select, insert, update, delete on public.gram_panchayats to authenticated;
grant select, insert, update, delete on public.wards to authenticated;

-- 8. Audit triggers for geographical changes (reuses Step 6.11 record_audit_event)
create or replace function public.trg_fn_audit_geography()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entity_type text;
  v_entity_id uuid;
  v_village_id uuid := null;
  v_action text;
  v_desc text;
  v_before jsonb;
  v_after jsonb;
begin
  v_entity_type := case tg_table_name
    when 'states' then 'state'
    when 'districts' then 'district'
    when 'mandals' then 'mandal'
    when 'gram_panchayats' then 'gram_panchayat'
    when 'wards' then 'ward'
    else tg_table_name
  end;

  v_entity_id := coalesce(new.id, old.id);

  if tg_table_name = 'wards' then
    v_village_id := coalesce(new.village_id, old.village_id);
  end if;

  if tg_op = 'INSERT' then
    v_action := 'GEOGRAPHY_CREATED';
    v_after := to_jsonb(new);
    v_desc := 'Created ' || replace(v_entity_type, '_', ' ') || ' record.';
  elsif tg_op = 'DELETE' then
    v_action := 'GEOGRAPHY_DELETED';
    v_before := to_jsonb(old);
    v_desc := 'Deleted ' || replace(v_entity_type, '_', ' ') || ' record.';
  else
    v_before := to_jsonb(old);
    v_after := to_jsonb(new);
    if (to_jsonb(new)->>'status') is distinct from (to_jsonb(old)->>'status') then
      v_action := case when (to_jsonb(new)->>'status') = 'INACTIVE'
        then 'GEOGRAPHY_DEACTIVATED'
        else 'GEOGRAPHY_ACTIVATED'
      end;
      v_desc := 'Changed ' || replace(v_entity_type, '_', ' ') || ' status to ' || coalesce(to_jsonb(new)->>'status', '') || '.';
    else
      v_action := 'GEOGRAPHY_UPDATED';
      v_desc := 'Updated ' || replace(v_entity_type, '_', ' ') || ' record.';
    end if;
  end if;

  perform public.record_audit_event(
    v_action,
    'ADMINISTRATIVE',
    v_entity_type,
    v_entity_id,
    v_village_id,
    v_desc,
    v_before,
    v_after,
    '{}'::jsonb,
    'SUCCESS',
    null
  );

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_states_audit on public.states;
create trigger trg_states_audit after insert or update or delete on public.states
  for each row execute function public.trg_fn_audit_geography();

drop trigger if exists trg_districts_audit on public.districts;
create trigger trg_districts_audit after insert or update or delete on public.districts
  for each row execute function public.trg_fn_audit_geography();

drop trigger if exists trg_mandals_audit on public.mandals;
create trigger trg_mandals_audit after insert or update or delete on public.mandals
  for each row execute function public.trg_fn_audit_geography();

drop trigger if exists trg_gram_panchayats_audit on public.gram_panchayats;
create trigger trg_gram_panchayats_audit after insert or update or delete on public.gram_panchayats
  for each row execute function public.trg_fn_audit_geography();

drop trigger if exists trg_wards_audit on public.wards;
create trigger trg_wards_audit after insert or update or delete on public.wards
  for each row execute function public.trg_fn_audit_geography();

-- Upgrade villages audit trigger to include mandal_id, gram_panchayat_id, status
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
      jsonb_build_object(
        'village_name', new.village_name,
        'mandal', new.mandal,
        'district', new.district,
        'mandal_id', new.mandal_id,
        'gram_panchayat_id', new.gram_panchayat_id,
        'habitation_type', new.habitation_type,
        'status', new.status
      ),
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
      jsonb_build_object(
        'village_name', old.village_name,
        'mandal', old.mandal,
        'district', old.district,
        'status', old.status
      ),
      null,
      '{}'::jsonb,
      'SUCCESS',
      'village_deleted:' || old.id::text || ':tx:' || txid_current()::text
    );
    return old;
  end if;

  perform public.record_audit_event(
    case when new.status is distinct from old.status
      then case when new.status = 'INACTIVE' then 'GEOGRAPHY_DEACTIVATED' else 'GEOGRAPHY_ACTIVATED' end
      else 'VILLAGE_CONFIG_UPDATED'
    end,
    'ADMINISTRATIVE',
    'village',
    new.id,
    new.id,
    'Village configuration updated for ' || new.village_name || '.',
    jsonb_build_object(
      'village_name', old.village_name,
      'mandal', old.mandal,
      'district', old.district,
      'mandal_id', old.mandal_id,
      'gram_panchayat_id', old.gram_panchayat_id,
      'habitation_type', old.habitation_type,
      'status', old.status
    ),
    jsonb_build_object(
      'village_name', new.village_name,
      'mandal', new.mandal,
      'district', new.district,
      'mandal_id', new.mandal_id,
      'gram_panchayat_id', new.gram_panchayat_id,
      'habitation_type', new.habitation_type,
      'status', new.status
    ),
    '{}'::jsonb,
    'SUCCESS',
    null
  );

  return new;
end;
$$;

-- =============================================================================
-- JALASAKHI — STEP 6.14: Interactive GIS Map Infrastructure & GeoJSON Support
--
-- Non-destructive, additive-only migration.
-- Adds:
--   1. public.water_infrastructure (real water assets across villages/wards)
--   2. Optional coordinate & GeoJSON boundary columns on public.wards
--   3. Optional center coordinate columns on public.villages
--   4. Strict RLS, audit triggers (reusing Step 6.11 record_audit_event),
--      and updated dependent-delete protection on public.villages.
--
-- Does NOT insert any fake tanks, pipelines, borewells, boundaries, or coordinates.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Optional center coordinates on public.villages (NULL until officially verified)
alter table public.villages
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_villages_lat_range'
      and conrelid = 'public.villages'::regclass
  ) then
    alter table public.villages
      add constraint chk_villages_lat_range
      check (latitude is null or (latitude >= -90 and latitude <= 90));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_villages_lng_range'
      and conrelid = 'public.villages'::regclass
  ) then
    alter table public.villages
      add constraint chk_villages_lng_range
      check (longitude is null or (longitude >= -180 and longitude <= 180));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_villages_coord_pair'
      and conrelid = 'public.villages'::regclass
  ) then
    alter table public.villages
      add constraint chk_villages_coord_pair
      check ((latitude is null) = (longitude is null));
  end if;
end $$;

-- 2. Optional center coordinates & GeoJSON boundary on public.wards
-- NULL until official boundary geometry is registered; never fabricated.
alter table public.wards
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists boundary_geojson jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_wards_lat_range'
      and conrelid = 'public.wards'::regclass
  ) then
    alter table public.wards
      add constraint chk_wards_lat_range
      check (latitude is null or (latitude >= -90 and latitude <= 90));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_wards_lng_range'
      and conrelid = 'public.wards'::regclass
  ) then
    alter table public.wards
      add constraint chk_wards_lng_range
      check (longitude is null or (longitude >= -180 and longitude <= 180));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_wards_coord_pair'
      and conrelid = 'public.wards'::regclass
  ) then
    alter table public.wards
      add constraint chk_wards_coord_pair
      check ((latitude is null) = (longitude is null));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_wards_boundary_geojson_object'
      and conrelid = 'public.wards'::regclass
  ) then
    alter table public.wards
      add constraint chk_wards_boundary_geojson_object
      check (boundary_geojson is null or jsonb_typeof(boundary_geojson) = 'object');
  end if;
end $$;

-- 3. Water Infrastructure table
create table if not exists public.water_infrastructure (
  id uuid primary key default gen_random_uuid(),
  infrastructure_name text not null,
  infrastructure_type text not null check (
    infrastructure_type in (
      'OVERHEAD_TANK',
      'HANDPUMP',
      'BOREWELL',
      'DISTRIBUTION_POINT',
      'TREATMENT_FACILITY',
      'PIPELINE'
    )
  ),
  village_id uuid not null references public.villages(id) on delete restrict,
  ward_id uuid references public.wards(id) on delete set null,
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  geometry_geojson jsonb check (geometry_geojson is null or jsonb_typeof(geometry_geojson) = 'object'),
  description text,
  operational_status text not null default 'UNKNOWN' check (
    operational_status in (
      'FUNCTIONAL',
      'NON_FUNCTIONAL',
      'UNDER_MAINTENANCE',
      'UNKNOWN'
    )
  ),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_infra_coord_pair check ((latitude is null) = (longitude is null)),
  constraint chk_infra_has_location check (
    (latitude is not null and longitude is not null) or geometry_geojson is not null
  )
);

create unique index if not exists idx_water_infra_unique_name
  on public.water_infrastructure (village_id, infrastructure_type, lower(trim(infrastructure_name)));
create index if not exists idx_water_infra_village_id
  on public.water_infrastructure(village_id);
create index if not exists idx_water_infra_ward_id
  on public.water_infrastructure(ward_id);
create index if not exists idx_water_infra_type
  on public.water_infrastructure(infrastructure_type);
create index if not exists idx_water_infra_status
  on public.water_infrastructure(operational_status);

drop trigger if exists trg_water_infrastructure_updated_at on public.water_infrastructure;
create trigger trg_water_infrastructure_updated_at
  before update on public.water_infrastructure
  for each row execute function public.set_updated_at();

-- Stamp created_by / updated_by automatically from auth.uid()
create or replace function public.trg_fn_water_infra_actor_meta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(new.created_by, auth.uid());
    new.updated_by := auth.uid();
  else
    new.created_by := old.created_by;
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_water_infrastructure_actor_meta on public.water_infrastructure;
create trigger trg_water_infrastructure_actor_meta
  before insert or update on public.water_infrastructure
  for each row execute function public.trg_fn_water_infra_actor_meta();

-- 4. Update dependent-delete guard on public.villages to protect infrastructure records too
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
     or exists (select 1 from public.wards where village_id = old.id)
     or exists (select 1 from public.water_infrastructure where village_id = old.id) then
    raise exception 'Cannot delete a village that has linked complaints, users, schedules, wards, or water infrastructure. Deactivate it instead.';
  end if;
  return old;
end;
$$;

-- 5. Row Level Security on public.water_infrastructure
alter table public.water_infrastructure enable row level security;

drop policy if exists "water_infra_select_scoped" on public.water_infrastructure;
drop policy if exists "water_infra_scoped_admin_insert" on public.water_infrastructure;
drop policy if exists "water_infra_scoped_admin_update" on public.water_infrastructure;
drop policy if exists "water_infra_scoped_admin_delete" on public.water_infrastructure;

create policy "water_infra_select_scoped"
  on public.water_infrastructure for select to authenticated
  using (
    public.is_global_admin()
    or (public.is_admin() and village_id = public.admin_village_id())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.account_status = 'ACTIVE'
        and p.village_id = water_infrastructure.village_id
    )
  );

create policy "water_infra_scoped_admin_insert"
  on public.water_infrastructure for insert to authenticated
  with check (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  );

create policy "water_infra_scoped_admin_update"
  on public.water_infrastructure for update to authenticated
  using (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  )
  with check (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  );

create policy "water_infra_scoped_admin_delete"
  on public.water_infrastructure for delete to authenticated
  using (
    public.is_admin()
    and (public.is_global_admin() or village_id = public.admin_village_id())
  );

grant select, insert, update, delete on public.water_infrastructure to authenticated;

-- 6. Audit trigger reusing Step 6.11 record_audit_event()
create or replace function public.trg_fn_audit_water_infrastructure()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_desc text;
begin
  if tg_op = 'INSERT' then
    v_action := 'INFRASTRUCTURE_CREATED';
    v_desc := 'Registered water infrastructure: ' || new.infrastructure_name || ' (' || new.infrastructure_type || ').';
    perform public.record_audit_event(
      v_action,
      'ADMINISTRATIVE',
      'water_infrastructure',
      new.id,
      new.village_id,
      v_desc,
      null,
      to_jsonb(new),
      '{}'::jsonb,
      'SUCCESS',
      null
    );
    return new;
  elsif tg_op = 'DELETE' then
    v_action := 'INFRASTRUCTURE_DELETED';
    v_desc := 'Deleted water infrastructure: ' || old.infrastructure_name || '.';
    perform public.record_audit_event(
      v_action,
      'ADMINISTRATIVE',
      'water_infrastructure',
      old.id,
      old.village_id,
      v_desc,
      to_jsonb(old),
      null,
      '{}'::jsonb,
      'SUCCESS',
      null
    );
    return old;
  else
    v_action := case
      when new.operational_status is distinct from old.operational_status then 'INFRASTRUCTURE_STATUS_CHANGED'
      else 'INFRASTRUCTURE_UPDATED'
    end;
    v_desc := 'Updated water infrastructure: ' || new.infrastructure_name || '.';
    perform public.record_audit_event(
      v_action,
      'ADMINISTRATIVE',
      'water_infrastructure',
      new.id,
      new.village_id,
      v_desc,
      to_jsonb(old),
      to_jsonb(new),
      '{}'::jsonb,
      'SUCCESS',
      null
    );
    return new;
  end if;
end;
$$;

drop trigger if exists trg_water_infrastructure_audit on public.water_infrastructure;
create trigger trg_water_infrastructure_audit
  after insert or update or delete on public.water_infrastructure
  for each row execute function public.trg_fn_audit_water_infrastructure();

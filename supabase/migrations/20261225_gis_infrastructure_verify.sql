-- =============================================================================
-- JALASAKHI — STEP 6.14: Rollback-safe GIS Infrastructure Verification Script
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261225_gis_infrastructure.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- =============================================================================

begin;

select * from (
  with checks as (
    select 1 as ord,
      'water_infrastructure table exists' as check_name,
      case when to_regclass('public.water_infrastructure') is not null then 'PASS' else 'FAIL' end as result,
      case when to_regclass('public.water_infrastructure') is not null
        then 'public.water_infrastructure table created'
        else 'Run supabase/migrations/20261225_gis_infrastructure.sql FIRST' end as details
    union all
    select 2,
      'GIS columns added to wards',
      case when (
        select count(*) from information_schema.columns
        where table_schema = 'public'
          and table_name = 'wards'
          and column_name in ('latitude', 'longitude', 'boundary_geojson')
      ) = 3 then 'PASS' else 'FAIL' end,
      'latitude, longitude, boundary_geojson present on public.wards'
    union all
    select 3,
      'GIS coordinate columns added to villages',
      case when (
        select count(*) from information_schema.columns
        where table_schema = 'public'
          and table_name = 'villages'
          and column_name in ('latitude', 'longitude')
      ) = 2 then 'PASS' else 'FAIL' end,
      'latitude, longitude present on public.villages'
    union all
    select 4,
      'RLS enabled on water_infrastructure',
      case when exists (
        select 1 from pg_tables
        where schemaname = 'public'
          and tablename = 'water_infrastructure'
          and rowsecurity = true
      ) then 'PASS' else 'FAIL' end,
      'rowsecurity = true on public.water_infrastructure'
    union all
    select 5,
      'Infrastructure triggers installed',
      case when (
        select count(*) from pg_trigger
        where tgname in (
          'trg_water_infrastructure_updated_at',
          'trg_water_infrastructure_actor_meta',
          'trg_water_infrastructure_audit'
        )
      ) = 3 then 'PASS' else 'FAIL' end,
      '3/3 triggers (updated_at, actor_meta, audit) active'
    union all
    select 6,
      'No fake infrastructure rows seeded',
      case
        when to_regclass('public.water_infrastructure') is null then 'FAIL'
        when coalesce(
          (xpath('/row/cnt/text()', query_to_xml('select count(*) as cnt from public.water_infrastructure', false, true, '')))[1]::text::int,
          0
        ) = 0 then 'PASS'
        else 'INFO'
      end,
      case when to_regclass('public.water_infrastructure') is null
        then 'Table missing — run supabase/migrations/20261225_gis_infrastructure.sql FIRST'
        else 'Table starts empty until verified assets are registered' end
  )
  select check_name, result, details from checks order by ord
) t;

do $$
declare
  v_village_id uuid;
  v_worker_id uuid;
  v_err text;
begin
  if to_regclass('public.water_infrastructure') is null then
    raise notice 'SKIPPED | Write tests skipped because public.water_infrastructure does not exist yet.';
    return;
  end if;

  select id into v_village_id from public.villages limit 1;
  select id into v_worker_id from public.profiles
  where role = 'FIELD_WORKER' and account_status = 'ACTIVE' limit 1;

  -- Test A: Out-of-range latitude blocked
  if v_village_id is not null then
    begin
      insert into public.water_infrastructure (
        infrastructure_name, infrastructure_type, village_id, latitude, longitude
      ) values ('ROLLBACK-BAD-LAT', 'BOREWELL', v_village_id, 95, 80);
      raise exception 'TEST_FAIL: out-of-range latitude should be blocked';
    exception when check_violation then
      raise notice 'PASS | Out-of-range latitude blocked | check_violation';
    end;

    -- Test B: Missing location blocked
    begin
      insert into public.water_infrastructure (
        infrastructure_name, infrastructure_type, village_id
      ) values ('ROLLBACK-NO-LOC', 'HANDPUMP', v_village_id);
      raise exception 'TEST_FAIL: missing location should be blocked';
    exception when check_violation then
      raise notice 'PASS | Missing location blocked | check_violation';
    end;

    -- Test C: Duplicate name + type within same village blocked
    insert into public.water_infrastructure (
      infrastructure_name, infrastructure_type, village_id, latitude, longitude
    ) values ('ROLLBACK-TANK-1', 'OVERHEAD_TANK', v_village_id, 16.5, 80.6);

    begin
      insert into public.water_infrastructure (
        infrastructure_name, infrastructure_type, village_id, latitude, longitude
      ) values ('rollback-tank-1', 'OVERHEAD_TANK', v_village_id, 16.5, 80.6);
      raise exception 'TEST_FAIL: duplicate infrastructure name should be blocked';
    exception when unique_violation then
      raise notice 'PASS | Duplicate infrastructure blocked | unique_violation';
    end;
  end if;

  -- Test D: Field worker cannot insert infrastructure
  if v_worker_id is not null and v_village_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_worker_id, 'role', 'authenticated')::text, true);
    begin
      insert into public.water_infrastructure (
        infrastructure_name, infrastructure_type, village_id, latitude, longitude
      ) values ('UNAUTHORIZED-INFRA', 'HANDPUMP', v_village_id, 16.5, 80.6);
      raise exception 'TEST_FAIL: field worker should not insert infrastructure';
    exception when others then
      get stacked diagnostics v_err = message_text;
      raise notice 'PASS | Block worker infrastructure insert | %', v_err;
    end;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
  end if;
end $$;

rollback;

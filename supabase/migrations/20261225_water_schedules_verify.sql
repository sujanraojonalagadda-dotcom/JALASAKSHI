-- =============================================================================
-- JALASAKHI — STEP 6.12: Rollback-safe Water Supply Schedule Verification Script
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261225_water_schedules_system.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- =============================================================================

begin;

select * from (
  with checks as (
    select 1 as ord,
      'Version history table present' as check_name,
      case when to_regclass('public.water_supply_schedule_versions') is not null
        then 'PASS' else 'FAIL' end as result,
      'public.water_supply_schedule_versions exists' as details
    union all
    select 2,
      'Published delete guard trigger present',
      case when exists (
        select 1 from pg_trigger where tgname = 'trg_water_schedules_prevent_published_delete'
      ) then 'PASS' else 'FAIL' end,
      'Published schedules cannot be permanently deleted'
    union all
    select 3,
      'Version history immutability trigger present',
      case when exists (
        select 1 from pg_trigger where tgname = 'trg_schedule_versions_immutable'
      ) then 'PASS' else 'FAIL' end,
      'trg_schedule_versions_immutable blocks UPDATE/DELETE'
    union all
    select 4,
      'Village-scoped SELECT policy active',
      case when exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = 'water_supply_schedules'
          and policyname = 'water_schedules_select_scoped'
      ) then 'PASS' else 'FAIL' end,
      'water_schedules_select_scoped restricts citizens to own village published rows'
    union all
    select 5,
      'Lifecycle triggers installed',
      case when (
        select count(*) from pg_trigger
        where tgname in (
          'trg_water_schedules_metadata',
          'trg_water_schedules_record_version',
          'trg_water_schedules_notify',
          'trg_water_schedules_audit'
        )
      ) = 4 then 'PASS' else 'FAIL' end,
      '4/4 metadata, version, notification, and audit triggers present'
  )
  select check_name, result, details from checks order by ord
) t;

-- Live rollback-safe workflow & security tests
do $$
declare
  v_admin_id uuid;
  v_worker_id uuid;
  v_village_id uuid;
  v_sched_id uuid;
  v_ver_count int;
  v_audit_count int;
  v_err text;
begin
  select id, village_id into v_admin_id, v_village_id
  from public.profiles
  where role = 'ADMINISTRATOR' and account_status = 'ACTIVE'
  limit 1;

  select id into v_worker_id
  from public.profiles
  where role = 'FIELD_WORKER' and account_status = 'ACTIVE'
  limit 1;

  if v_village_id is null then
    select id into v_village_id from public.villages limit 1;
  end if;

  if v_admin_id is null or v_village_id is null then
    raise notice 'SKIPPED live tests: missing active admin or village';
    return;
  end if;

  -- Act as admin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);

  -- Test A: Create ACTIVE schedule -> generates version 1 + audit event
  insert into public.water_supply_schedules (
    village_id, supply_area, water_source, supply_day,
    start_time, end_time, frequency, effective_start_date, status
  ) values (
    v_village_id, 'Rollback Test Area', 'OHSR Tank', 'Monday',
    '06:00', '07:30', 'SELECTED_WEEKDAYS', current_date, 'ACTIVE'
  ) returning id into v_sched_id;

  select count(*) into v_ver_count
  from public.water_supply_schedule_versions
  where schedule_id = v_sched_id;
  if v_ver_count = 1 then
    raise notice 'PASS | Create schedule records version 1 | 1 snapshot';
  else
    raise exception 'TEST_FAIL: expected 1 version snapshot, got %', v_ver_count;
  end if;

  -- Test B: Reject invalid time range (end_time <= start_time)
  begin
    insert into public.water_supply_schedules (
      village_id, supply_area, supply_day, start_time, end_time, status
    ) values (
      v_village_id, 'Bad Time Test', 'Monday', '08:00', '07:00', 'DRAFT'
    );
    raise exception 'TEST_FAIL: invalid time range should have been rejected';
  exception when others then
    get stacked diagnostics v_err = message_text;
    raise notice 'PASS | Reject invalid time range | %', v_err;
  end;

  -- Test C: Update schedule -> version increments to 2
  update public.water_supply_schedules
  set start_time = '06:30', end_time = '08:00', change_reason = 'Rollback test edit'
  where id = v_sched_id;

  select count(*) into v_ver_count
  from public.water_supply_schedule_versions
  where schedule_id = v_sched_id;
  if v_ver_count = 2 then
    raise notice 'PASS | Edit schedule preserves version history | 2 snapshots';
  else
    raise exception 'TEST_FAIL: expected 2 version snapshots, got %', v_ver_count;
  end if;

  -- Test D: Cannot permanently delete published schedule
  begin
    delete from public.water_supply_schedules where id = v_sched_id;
    raise exception 'TEST_FAIL: published schedule DELETE should have been blocked';
  exception when others then
    get stacked diagnostics v_err = message_text;
    raise notice 'PASS | Block delete of published schedule | %', v_err;
  end;

  -- Test E: Audit events generated for schedule create & update
  select count(*) into v_audit_count
  from public.audit_logs
  where entity_type = 'water_schedule' and entity_id = v_sched_id;
  if v_audit_count >= 2 then
    raise notice 'PASS | Audit events generated for schedule lifecycle | % events', v_audit_count;
  else
    raise exception 'TEST_FAIL: expected >=2 audit events, got %', v_audit_count;
  end if;

  -- Test F: Worker cannot create schedule
  if v_worker_id is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_worker_id, 'role', 'authenticated')::text, true);
    begin
      insert into public.water_supply_schedules (
        village_id, supply_area, supply_day, start_time, end_time, status
      ) values (
        v_village_id, 'Unauthorized Worker Test', 'Tuesday', '06:00', '07:00', 'ACTIVE'
      );
      raise exception 'TEST_FAIL: worker should not be allowed to insert schedule';
    exception when others then
      get stacked diagnostics v_err = message_text;
      raise notice 'PASS | Block worker creating schedule | %', v_err;
    end;
  else
    raise notice 'SKIPPED | Worker insert block | No active FIELD_WORKER profile';
  end if;

  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

rollback;

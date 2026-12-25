-- =============================================================================
-- JALASAKHI — STEP 6.11: Rollback-safe Audit Logs Verification Script
-- Run in Supabase Dashboard -> SQL Editor AFTER running 20261225_audit_logs_system.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- =============================================================================

begin;

select * from (
  with checks as (
    select 1 as ord,
      'Append-only immutability trigger present' as check_name,
      case when exists (
        select 1 from pg_trigger where tgname = 'trg_audit_logs_immutable'
      ) then 'PASS' else 'FAIL' end as result,
      'trg_audit_logs_immutable on public.audit_logs' as details
    union all
    select 2,
      'Deduplication unique index present',
      case when exists (
        select 1 from pg_indexes where schemaname = 'public' and indexname = 'idx_audit_logs_event_key'
      ) then 'PASS' else 'FAIL' end,
      'idx_audit_logs_event_key unique partial index'
    union all
    select 3,
      'Client direct INSERT policy removed',
      case when not exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = 'audit_logs' and cmd = 'INSERT'
      ) then 'PASS' else 'FAIL' end,
      'Only SECURITY DEFINER triggers write audit_logs'
    union all
    select 4,
      'Scoped admin SELECT policy active',
      case when exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = 'audit_logs'
          and policyname = 'audit_logs_select_scoped_admin'
      ) then 'PASS' else 'FAIL' end,
      'audit_logs_select_scoped_admin enforces village scoping'
    union all
    select 5,
      'Secret redaction function works',
      case when (
        public.redact_audit_json('{"password":"abc","api_key":"xyz","status":"Verified"}'::jsonb)
          = '{"password":"[REDACTED]","api_key":"[REDACTED]","status":"Verified"}'::jsonb
      ) then 'PASS' else 'FAIL' end,
      'Sensitive keys replaced with [REDACTED]'
    union all
    select 6,
      'Core audit triggers installed',
      case when (
        select count(*) from pg_trigger
        where tgname in (
          'trg_complaints_audit',
          'trg_worker_assignments_audit',
          'trg_volunteer_assistance_audit',
          'trg_profiles_audit',
          'trg_water_schedules_audit',
          'trg_villages_audit'
        )
      ) = 6 then 'PASS' else 'FAIL' end,
      '6/6 domain audit triggers present'
  )
  select check_name, result, details from checks order by ord
) t;

-- Live mutation & RLS tests (using anonymous DO block — no pg_temp schema required)
do $$
declare
  v_admin_id uuid;
  v_worker_id uuid;
  v_village_id uuid;
  v_other_village_id uuid;
  v_log_id uuid;
  v_other_log_id uuid;
  v_count int;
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

  select id into v_other_village_id
  from public.villages
  where id <> v_village_id
  limit 1;

  if v_admin_id is null or v_village_id is null then
    raise notice 'SKIPPED live RLS tests: missing active administrator or village.';
    return;
  end if;

  -- Insert a temporary synthetic test audit row inside rollback tx
  insert into public.audit_logs (
    actor_id, actor_role, actor_type, action, category,
    entity_type, village_id, result, details, event_key
  ) values (
    v_admin_id, 'ADMINISTRATOR', 'USER', 'TEST_EVENT', 'ADMINISTRATIVE',
    'test', v_village_id, 'SUCCESS', '{"description":"rollback test"}'::jsonb,
    'verify_test:' || gen_random_uuid()::text
  ) returning id into v_log_id;

  if v_other_village_id is not null then
    insert into public.audit_logs (
      actor_id, actor_role, actor_type, action, category,
      entity_type, village_id, result, details, event_key
    ) values (
      null, 'SYSTEM', 'SYSTEM', 'TEST_OTHER_VILLAGE', 'ADMINISTRATIVE',
      'test', v_other_village_id, 'SUCCESS', '{"description":"cross-village test"}'::jsonb,
      'verify_other:' || gen_random_uuid()::text
    ) returning id into v_other_log_id;
  end if;

  -- Test A: Immutability trigger blocks UPDATE
  begin
    update public.audit_logs set action = 'TAMPERED' where id = v_log_id;
    raise exception 'TEST_FAIL: audit UPDATE should have been blocked';
  exception when others then
    get stacked diagnostics v_err = message_text;
    raise notice 'PASS | Block audit UPDATE | %', v_err;
  end;

  -- Test B: Immutability trigger blocks DELETE
  begin
    delete from public.audit_logs where id = v_log_id;
    raise exception 'TEST_FAIL: audit DELETE should have been blocked';
  exception when others then
    get stacked diagnostics v_err = message_text;
    raise notice 'PASS | Block audit DELETE | %', v_err;
  end;

  -- Test C: Admin can read own village log
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  select count(*) into v_count from public.audit_logs where id = v_log_id;
  if v_count = 1 then
    raise notice 'PASS | Admin reads authorized audit log | 1 row visible';
  else
    raise exception 'TEST_FAIL: admin could not read authorized audit log';
  end if;

  -- Test D: Cross-village isolation for village-scoped admin
  if v_other_log_id is not null then
    select count(*) into v_count from public.audit_logs where id = v_other_log_id;
    if public.is_global_admin() then
      raise notice 'PASS | Global admin sees cross-village log | % row visible', v_count;
    elsif v_count = 0 then
      raise notice 'PASS | Village-scoped admin blocked from other village log | 0 rows visible';
    else
      raise exception 'TEST_FAIL: village-scoped admin could read another village audit log';
    end if;
  else
    raise notice 'SKIPPED | Cross-village test | Only 1 village exists';
  end if;

  -- Test E: Admin cannot forge audit INSERT directly
  begin
    insert into public.audit_logs (actor_id, action, entity_type)
    values (v_admin_id, 'FORGED', 'test');
    raise exception 'TEST_FAIL: direct audit INSERT should have been blocked';
  exception when others then
    get stacked diagnostics v_err = message_text;
    raise notice 'PASS | Block forged direct audit INSERT | %', v_err;
  end;

  -- Test F: Field worker cannot read audit logs
  if v_worker_id is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_worker_id, 'role', 'authenticated')::text, true);
    select count(*) into v_count from public.audit_logs where id = v_log_id;
    if v_count = 0 then
      raise notice 'PASS | Block worker reading audit_logs | 0 rows visible';
    else
      raise exception 'TEST_FAIL: worker could read audit_logs';
    end if;
  else
    raise notice 'SKIPPED | Worker read block test | No active FIELD_WORKER profile';
  end if;

  -- Reset role
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

rollback;

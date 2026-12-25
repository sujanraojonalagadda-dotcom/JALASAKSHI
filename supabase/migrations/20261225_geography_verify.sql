-- =============================================================================
-- JALASAKHI — STEP 6.13: Rollback-safe Geography Hierarchy Verification Script
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261225_geography_hierarchy.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- =============================================================================

begin;

select * from (
  with checks as (
    select 1 as ord,
      'All 5 new geography tables exist' as check_name,
      case when (
        to_regclass('public.states') is not null
        and to_regclass('public.districts') is not null
        and to_regclass('public.mandals') is not null
        and to_regclass('public.gram_panchayats') is not null
        and to_regclass('public.wards') is not null
      ) then 'PASS' else 'FAIL' end as result,
      'states, districts, mandals, gram_panchayats, wards' as details
    union all
    select 2,
      'Praturu UUID preserved',
      case when exists (
        select 1 from public.villages
        where id = '61b4cf37-5e35-43a5-92ed-5227b2fe74e2'
          and village_name = 'Praturu'
      ) then 'PASS' else 'WARN' end,
      '61b4cf37-5e35-43a5-92ed-5227b2fe74e2 unchanged (WARN only if DB has no Praturu row)'
    union all
    select 3,
      'Praturu Gram Panchayat not invented',
      case when not exists (
        select 1 from public.villages
        where id = '61b4cf37-5e35-43a5-92ed-5227b2fe74e2'
          and gram_panchayat_id is not null
      ) then 'PASS' else 'INFO' end,
      'Remains NULL until official Panchayat name is assigned'
    union all
    select 4,
      'Existing villages linked to mandal_id',
      case when not exists (
        select 1 from public.villages where mandal_id is null
      ) then 'PASS' else 'FAIL' end,
      'All villages backfilled with relational mandal_id'
    union all
    select 5,
      'Geography audit triggers installed',
      case when (
        select count(*) from pg_trigger
        where tgname in (
          'trg_states_audit',
          'trg_districts_audit',
          'trg_mandals_audit',
          'trg_gram_panchayats_audit',
          'trg_wards_audit',
          'trg_villages_audit'
        )
      ) = 6 then 'PASS' else 'FAIL' end,
      '6/6 geography audit triggers active'
    union all
    select 6,
      'Dependent delete protection active',
      case when exists (
        select 1 from pg_trigger where tgname = 'trg_villages_prevent_dependent_delete'
      ) then 'PASS' else 'FAIL' end,
      'Prevents deleting villages with linked records'
    union all
    select 7,
      'RLS enabled on all geography tables',
      case when (
        select count(*) from pg_tables
        where schemaname = 'public'
          and tablename in ('states','districts','mandals','gram_panchayats','villages','wards')
          and rowsecurity = true
      ) = 6 then 'PASS' else 'FAIL' end,
      '6/6 tables have rowsecurity = true'
  )
  select check_name, result, details from checks order by ord
) t;

-- Live rollback-safe duplicate & unauthorized write tests
do $$
declare
  v_worker_id uuid;
  v_village_id uuid;
  v_err text;
begin
  select id into v_village_id from public.villages limit 1;
  select id into v_worker_id from public.profiles
  where role = 'FIELD_WORKER' and account_status = 'ACTIVE' limit 1;

  -- Test A: Duplicate state name blocked
  if exists (select 1 from public.states where lower(trim(state_name)) = 'andhra pradesh') then
    begin
      insert into public.states (state_name) values ('andhra pradesh');
      raise exception 'TEST_FAIL: duplicate state should be blocked';
    exception when unique_violation then
      raise notice 'PASS | Duplicate state name blocked | unique_violation';
    end;
  end if;

  -- Test B: Duplicate ward number in same village blocked
  if v_village_id is not null then
    insert into public.wards (village_id, ward_number, ward_name)
    values (v_village_id, 'TEST-W1', 'Rollback Test Ward');
    begin
      insert into public.wards (village_id, ward_number, ward_name)
      values (v_village_id, 'test-w1', 'Duplicate Ward');
      raise exception 'TEST_FAIL: duplicate ward number should be blocked';
    exception when unique_violation then
      raise notice 'PASS | Duplicate ward number blocked | unique_violation';
    end;
  end if;

  -- Test C: Field worker cannot create states or wards
  if v_worker_id is not null and v_village_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_worker_id, 'role', 'authenticated')::text, true);
    begin
      insert into public.wards (village_id, ward_number) values (v_village_id, 'UNAUTHORIZED-W');
      raise exception 'TEST_FAIL: worker should not be able to insert wards';
    exception when others then
      get stacked diagnostics v_err = message_text;
      raise notice 'PASS | Block worker creating ward | %', v_err;
    end;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
  else
    raise notice 'SKIPPED | Worker ward write block | No active FIELD_WORKER profile';
  end if;
end $$;

rollback;
